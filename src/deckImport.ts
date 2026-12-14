/* استيراد ملف لعرض: .docx (نص منظّم) أو .pdf (نص مستخرج) → مخطط نصي في مربع اللصق،
   والمستخدم هو اللي يراجعه ويعدّله قبل ما يبني العرض. */
export type ImportOk = { ok: true; outline: string; headings: number; points: number; truncated: boolean };
export type ImportFail = { ok: false; reason: 'scanned' | 'empty' | 'unsupported' | 'failed' };
export type ImportResult = ImportOk | ImportFail;

/* حد أقصى معقول: عدد الشرائح نفسه محدود في الأداة، فبنوقف عند حد نقاط واضح. */
export const IMPORT_MAX_LINES = 120;
const MAX_LINE_CHARS = 200;

const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_LINE_CHARS);

function finish(lines: { text: string; head: boolean }[]): ImportResult {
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
    return { ok: true, outline: out.join('\n'), headings, points, truncated };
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
        const paras = Array.from(parsed.getElementsByTagNameNS(W, 'p'));
        const lines: { text: string; head: boolean }[] = [];
        for (const p of paras) {
            const text = clean(Array.from(p.getElementsByTagNameNS(W, 't')).map((t) => t.textContent || '').join(''));
            if (!text) continue;
            const styleEl = p.getElementsByTagNameNS(W, 'pStyle')[0];
            const style = styleEl ? (styleEl.getAttributeNS(W, 'val') || styleEl.getAttribute('w:val') || '') : '';
            const isList = p.getElementsByTagNameNS(W, 'numPr').length > 0;
            const isHead = /^(title|heading\s*[1-6]|heading[1-6])$/i.test(style.trim());
            lines.push({ text, head: isHead && !isList });
        }
        return finish(lines);
    } catch {
        return { ok: false, reason: 'failed' };
    }
}

/* ---------- PDF ---------- */
async function loadPdfLib(): Promise<any> {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = '/website/pdf.worker.min.js';
    }
    return pdfjs;
}

export async function importPdf(file: File): Promise<ImportResult> {
    try {
        const pdfjs = await loadPdfLib();
        const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        const pages = Math.min(doc.numPages, 30);
        const lines: { text: string; head: boolean }[] = [];
        let chars = 0;
        for (let n = 1; n <= pages; n++) {
            const page = await doc.getPage(n);
            const content = await page.getTextContent();
            /* تجميع القطع في سطور حسب الإحداثي الرأسي، وترتيب كل سطر من الشمال لليمين. */
            const rows = new Map<number, { x: number; s: string; h: number }[]>();
            for (const it of content.items as any[]) {
                const s = String(it.str || '');
                if (!s.trim()) continue;
                const y = Math.round((it.transform ? it.transform[5] : 0) / 3);
                const x = it.transform ? it.transform[4] : 0;
                if (!rows.has(y)) rows.set(y, []);
                const t = it.transform || [1, 0, 0, 1, 0, 0];
                rows.get(y)!.push({ x, s, h: Math.hypot(t[2] || 0, t[3] || 1) || 1 } as any);
                chars += s.trim().length;
            }
            /* حجم الخط هو الفرق الحقيقي بين العنوان والنقطة: بنقيس حجم كل سطر
               وبنقارنه بوسيط أحجام الصفحة، الأكبر منه يبقى عنوان. */
            const sizes: number[] = [];
            for (const it of content.items as any[]) {
                const t = it.transform || [1, 0, 0, 1, 0, 0];
                const h = Math.hypot(t[2] || 0, t[3] || 1) || 1;
                if (String(it.str || '').trim()) sizes.push(h);
            }
            const med = sizes.length ? sizes.slice().sort((a, b) => a - b)[Math.floor(sizes.length / 2)] : 0;
            const ys = Array.from(rows.keys()).sort((a, b) => b - a);
            for (const y of ys) {
                const text = clean(rows.get(y)!.sort((a, b) => a.x - b.x).map((v) => v.s).join(' '));
                if (!text) continue;
                const rowSize = Math.max(...(rows.get(y) || []).map((v) => (v as any).h || 0));
                const head = rowSize > 0 && med > 0 ? rowSize > med * 1.15 : (text.length <= 60 && !/[.،,;:]$/.test(text));
                lines.push({ text, head });
            }
        }
        await doc.destroy?.();
        /* صفحة من غير نص خالص = ملف صورة ممسوح، مش PDF نصي. */
        if (chars < 20) return { ok: false, reason: 'scanned' };
        return finish(lines);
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
