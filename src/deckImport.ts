/* استيراد ملف لعرض: .docx (نص منظّم) أو .pdf (نص مستخرج) → مخطط نصي في مربع اللصق،
   والمستخدم هو اللي يراجعه ويعدّله قبل ما يبني العرض. */
/* اللي اتقري واللي ما اتقريش: الجداول اللي اتلقطت بترجع كبيانات، والباقي بيتعدّ عشان
   الطالب يعرف إن فيه حاجة في الملف مش داخلة العرض. */
export type ImportTables = { rows: string[][]; from: 'docx' | 'pdf' }[];
export type ImportSkipped = { images: number; math: number; flattened: number; pages: number };
export type ImportOk = {
    ok: true;
    outline: string;
    headings: number;
    points: number;
    truncated: boolean;
    tables: ImportTables;
    skipped: ImportSkipped;
};
export type ImportFail = { ok: false; reason: 'scanned' | 'empty' | 'unsupported' | 'failed' };
export type ImportResult = ImportOk | ImportFail;

/* حد أقصى معقول: عدد الشرائح نفسه محدود في الأداة، فبنوقف عند حد نقاط واضح. */
export const IMPORT_MAX_LINES = 120;
const MAX_LINE_CHARS = 200;

const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_LINE_CHARS);

function finish(lines: { text: string; head: boolean }[], tables: ImportTables = [], skipped?: Partial<ImportSkipped>): ImportResult {
    const kept = lines.filter((l) => l.text);
    if (!kept.length) return { ok: false, reason: 'empty' };
    const truncated = kept.length > IMPORT_MAX_LINES;
    const use = kept.slice(0, IMPORT_MAX_LINES);
    const out: string[] = [];
    let headings = 0;
    let points = 0;
    for (const l of use) {
        if (l.head) {
            out.push(`# ${l.text}`);
            headings++;
        } else {
            if (!headings) {
                out.push('# ');
                headings++;
            }
            out.push(`- ${l.text}`);
            points++;
        }
    }
    return {
        ok: true, outline: out.join('\n'), headings, points, truncated, tables,
        skipped: { images: 0, math: 0, flattened: 0, pages: 0, ...(skipped || {}) },
    };
}


/* قارئ ZIP صغير: محتاجينش غير ملف واحد من الـdocx، فبنقرا الفهرس المركزي ونفكّ ضغط المدخل. */
async function readZipEntry(buf: ArrayBuffer, name: string): Promise<string | null> {
    try {
        const dv = new DataView(buf);
        const u8 = new Uint8Array(buf);
        let eocd = -1;
        for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
            if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) return null;
        const count = dv.getUint16(eocd + 10, true);
        let off = dv.getUint32(eocd + 16, true);
        const dec = new TextDecoder();
        for (let k = 0; k < count; k++) {
            if (dv.getUint32(off, true) !== 0x02014b50) return null;
            const method = dv.getUint16(off + 10, true);
            const compSize = dv.getUint32(off + 20, true);
            const nameLen = dv.getUint16(off + 28, true);
            const extraLen = dv.getUint16(off + 30, true);
            const commentLen = dv.getUint16(off + 32, true);
            const localOff = dv.getUint32(off + 42, true);
            const entryName = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
            if (entryName === name) {
                const lNameLen = dv.getUint16(localOff + 26, true);
                const lExtraLen = dv.getUint16(localOff + 28, true);
                const start = localOff + 30 + lNameLen + lExtraLen;
                const data = u8.subarray(start, start + compSize);
                if (method === 0) return dec.decode(data);
                const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
                return await new Response(stream).text();
            }
            off += 46 + nameLen + extraLen + commentLen;
        }
        return null;
    } catch {
        return null;
    }
}

/* ---------- Word ---------- */
export async function importDocx(file: File): Promise<ImportResult> {
    try {
        const xml = await readZipEntry(await file.arrayBuffer(), 'word/document.xml');
        if (!xml) return { ok: false, reason: 'unsupported' };
        const parsed = new DOMParser().parseFromString(xml, 'application/xml');
        const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
        const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
        const lines: { text: string; head: boolean }[] = [];
        const tables: ImportTables = [];
        const paraText = (p: Element) => clean(Array.from(p.getElementsByTagNameNS(W, 't')).map((t) => t.textContent || '').join(''));
        const paraIsHead = (p: Element) => {
            const styleEl = p.getElementsByTagNameNS(W, 'pStyle')[0];
            const style = styleEl ? (styleEl.getAttributeNS(W, 'val') || styleEl.getAttribute('w:val') || '') : '';
            const isList = p.getElementsByTagNameNS(W, 'numPr').length > 0;
            return /^(title|heading\s*[1-6]|heading[1-6])$/i.test(style.trim()) && !isList;
        };
        /* بنمشي على عناصر المستند بترتيبها: فقرة، جدول، فقرة… عشان الجدول يتحط في
           مكانه الصح، والنص اللي جوه الجدول ما يتكررش كنقط. */
        const body = parsed.getElementsByTagNameNS(W, 'body')[0] || parsed.documentElement;
        const walk = (node: Element) => {
            for (const child of Array.from(node.children)) {
                const ln = child.localName;
                if (ln === 'p') {
                    const text = paraText(child);
                    if (text) lines.push({ text, head: paraIsHead(child) });
                } else if (ln === 'tbl') {
                    const rows: string[][] = [];
                    for (const tr of Array.from(child.getElementsByTagNameNS(W, 'tr'))) {
                        const cells: string[] = [];
                        for (const tc of Array.from(tr.children).filter((c) => c.localName === 'tc')) {
                            cells.push(clean(Array.from(tc.getElementsByTagNameNS(W, 't')).map((t) => t.textContent || '').join(' ')));
                        }
                        if (cells.some((c) => c)) rows.push(cells);
                    }
                    if (rows.length >= 2) tables.push({ rows, from: 'docx' });
                } else if (ln === 'sdt' || ln === 'sdtContent') {
                    walk(child);
                }
            }
        };
        walk(body as Element);
        const images = parsed.getElementsByTagNameNS(W, 'drawing').length + parsed.getElementsByTagNameNS(W, 'pict').length;
        const math = parsed.getElementsByTagNameNS(M, 'oMath').length;
        return finish(lines, tables, { images, math });
    } catch {
        return { ok: false, reason: 'failed' };
    }
}

/* ---------- PDF ---------- */
async function loadPdfLib(): Promise<any> {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
    }
    return pdfjs;
}

export async function importPdf(file: File): Promise<ImportResult> {
    try {
        const pdfjs = await loadPdfLib();
        const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        const total = Number(doc.numPages) || 0;
        const cap = 30;
        const pages = Math.min(total, cap);
        const lines: { text: string; head: boolean }[] = [];
        const tables: ImportTables = [];
        let chars = 0;
        let flattened = 0;
        for (let n = 1; n <= pages; n++) {
            const page = await doc.getPage(n);
            const content = await page.getTextContent();
            /* تجميع القطع في سطور حسب الإحداثي الرأسي، وترتيب كل سطر من الشمال لليمين. */
            const rows = new Map<number, { x: number; w: number; s: string; h: number }[]>();
            for (const it of content.items as any[]) {
                const str = String(it.str || '');
                if (!str.trim()) continue;
                const y = Math.round((it.transform ? it.transform[5] : 0) / 3);
                const x = it.transform ? it.transform[4] : 0;
                const t = it.transform || [1, 0, 0, 1, 0, 0];
                const w = Number(it.width) || 0;
                if (!rows.has(y)) rows.set(y, []);
                rows.get(y)!.push({ x, w, s: str, h: Math.hypot(t[2] || 0, t[3] || 1) || 1 });
                chars += str.trim().length;
            }
            const sizes: number[] = [];
            for (const it of content.items as any[]) {
                const t = it.transform || [1, 0, 0, 1, 0, 0];
                const h = Math.hypot(t[2] || 0, t[3] || 1) || 1;
                if (String(it.str || '').trim()) sizes.push(h);
            }
            const med = sizes.length ? sizes.slice().sort((a, b) => a - b)[Math.floor(sizes.length / 2)] : 0;
            const ys = Array.from(rows.keys()).sort((a, b) => b - a);
            /* كل سطر: بنقسّمه خلايا لو فيه فراغات واضحة بين الكلمات. سطر فيه ٣ خلايا
               على الأقل و٢ منهم أرقام = صف جدول. السطور دي بتتجمع كجدول. */
            type PdfRow = { text: string; cells: string[]; head: boolean };
            const pageRows: PdfRow[] = [];
            for (const y of ys) {
                const items = rows.get(y)!.sort((a, b) => a.x - b.x);
                const cells: string[] = [];
                let cur = '';
                let prevEnd: number | null = null;
                for (const it of items) {
                    const gap = prevEnd === null ? 0 : it.x - prevEnd;
                    const split = prevEnd !== null && gap > Math.max(6, it.h * 0.9);
                    if (split) { if (cur.trim()) cells.push(clean(cur)); cur = ''; }
                    cur += (cur ? ' ' : '') + it.s;
                    prevEnd = it.x + (it.w || it.s.length * it.h * 0.5);
                }
                if (cur.trim()) cells.push(clean(cur));
                const text = clean(items.map((v) => v.s).join(' '));
                if (!text) continue;
                const rowSize = Math.max(...items.map((v) => v.h || 0));
                const head = rowSize > 0 && med > 0 ? rowSize > med * 1.15 : (text.length <= 60 && !/[.،,;:]$/.test(text));
                pageRows.push({ text, cells, head });
            }
            const isTableRow = (r: PdfRow) => {
                if (r.cells.length < 3) return false;
                const nums = r.cells.filter((c) => /^[+-]?\d+([.,]\d+)?%?$/.test(c.replace(/\s/g, ''))).length;
                return nums >= 2;
            };
            let k = 0;
            while (k < pageRows.length) {
                if (!isTableRow(pageRows[k])) {
                    lines.push({ text: pageRows[k].text, head: pageRows[k].head });
                    if (pageRows[k].cells.length >= 3) flattened++;
                    k++;
                    continue;
                }
                const group: string[][] = [];
                const startIdx = k;
                while (k < pageRows.length && isTableRow(pageRows[k])) { group.push(pageRows[k].cells); k++; }
                if (group.length >= 2) tables.push({ rows: group, from: 'pdf' });
                else {
                    /* صف واحد مش جدول: بيرجع نص عادي بدل ما يضيع. */
                    lines.push({ text: pageRows[startIdx].text, head: pageRows[startIdx].head });
                    flattened++;
                }
            }
        }
        await doc.destroy?.();
        /* صفحة من غير نص خالص = ملف صورة ممسوح، مش PDF نصي. */
        if (chars < 20) return { ok: false, reason: 'scanned' };
        return finish(lines, tables, { flattened, pages: Math.max(0, total - cap) });
    } catch {
        return { ok: false, reason: 'failed' };
    }
}

export function importFile(file: File): Promise<ImportResult> {
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.docx')) return importDocx(file);
    if (name.endsWith('.pdf')) return importPdf(file);
    return Promise.resolve({ ok: false, reason: 'unsupported' });
}
