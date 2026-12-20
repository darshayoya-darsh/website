/* Text out of the files a supervisor uploads for the assistant.
   PDF: pdfjs, the same reader the Study Helper uses. TXT: plain.
   DOCX: a .docx is a zip; word/document.xml is inflated with the browser's own
   DecompressionStream, so no extra library is needed. */

async function loadPdfjs() {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
    }
    return pdfjs;
}

const MAX_PAGES = 80;

async function pdfText(file: File): Promise<string> {
    const pdfjs = await loadPdfjs();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const pages = Math.min(doc.numPages, MAX_PAGES);
    let out = '';
    for (let i = 1; i <= pages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const line = (content.items as any[]).map((it) => (typeof it.str === 'string' ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
        if (line) out += line + '\n';
    }
    return out;
}

/* One entry out of a zip archive, inflated in the browser. */
async function zipEntry(buf: ArrayBuffer, wanted: string): Promise<string | null> {
    const dv = new DataView(buf);
    const u8 = new Uint8Array(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) {
        if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return null;
    const count = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    for (let i = 0; i < count; i++) {
        if (dv.getUint32(off, true) !== 0x02014b50) return null;
        const method = dv.getUint16(off + 10, true);
        const compSize = dv.getUint32(off + 20, true);
        const nameLen = dv.getUint16(off + 28, true);
        const extraLen = dv.getUint16(off + 30, true);
        const commentLen = dv.getUint16(off + 32, true);
        const localOff = dv.getUint32(off + 42, true);
        const name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
        if (name === wanted) {
            const lNameLen = dv.getUint16(localOff + 26, true);
            const lExtraLen = dv.getUint16(localOff + 28, true);
            const start = localOff + 30 + lNameLen + lExtraLen;
            const data = u8.subarray(start, start + compSize);
            if (method === 0) return new TextDecoder().decode(data);
            if (typeof DecompressionStream === 'undefined') return null;
            const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            return await new Response(stream).text();
        }
        off += 46 + nameLen + extraLen + commentLen;
    }
    return null;
}

function xmlToText(xml: string): string {
    return xml
        .replace(/<w:tab\b[^>]*\/?>/g, ' ')
        .replace(/<\/w:p>/g, '\n')
        .replace(/<w:br\b[^>]*\/?>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/[ \t\u00a0]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export const DOC_ACCEPT = '.pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const DOC_MAX_BYTES = 25 * 1024 * 1024;
export const DOC_MAX_CHARS = 200000;

/* Reads one upload and returns the text the assistant will answer from. */
export async function readDocFile(file: File): Promise<{ text: string; kind: 'pdf' | 'docx' | 'txt' }> {
    const name = file.name.toLowerCase();
    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
        return { text: (await pdfText(file)).replace(/[ \t]+/g, ' ').trim().slice(0, DOC_MAX_CHARS), kind: 'pdf' };
    }
    if (name.endsWith('.docx') || /wordprocessingml/.test(file.type)) {
        const xml = await zipEntry(await file.arrayBuffer(), 'word/document.xml');
        if (!xml) throw new Error('This Word file could not be read. Save it again as .docx and try once more.');
        return { text: xmlToText(xml).slice(0, DOC_MAX_CHARS), kind: 'docx' };
    }
    if (name.endsWith('.txt') || file.type === 'text/plain') {
        return { text: (await file.text()).replace(/\r/g, '').trim().slice(0, DOC_MAX_CHARS), kind: 'txt' };
    }
    throw new Error('Only PDF, DOCX and TXT files are supported.');
}
