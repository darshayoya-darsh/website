/* Client-side PDF compression, runs in the admin's browser before upload.
   Nothing is sent anywhere for this step; pdf-lib is loaded only when needed.

   What it does:
   1. Re-encodes large embedded JPEG photos and scans (DeviceRGB / DeviceGray,
      no mask or colour tricks) at max 1600 px on the long side and JPEG quality 0.72.
      Smaller results only: an image that would not shrink is left untouched.
   2. Re-saves the file with compressed object streams and drops the document
      info metadata (lossless).
   Text, fonts, vector drawings and page layout are not touched, so text stays
   selectable and searchable. Encrypted, damaged or unusual files are returned
   as they are. The result is used only if it is at least 5% smaller and re-opens
   cleanly. */

export type CompressResult = { file: File; before: number; after: number; changed: boolean; images: number; note?: string };

const MAX_SIDE = 1600;
const QUALITY = 0.72;
const MIN_IMAGE_BYTES = 60 * 1024; // skip small images, no gain worth the quality loss

export async function compressPdf(file: File, onProgress?: (p: number) => void): Promise<CompressResult> {
    const before = file.size;
    const same = (note?: string): CompressResult => ({ file, before, after: before, changed: false, images: 0, note });
    try {
        const lib = await import('pdf-lib');
        const { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray } = lib;
        const bytes = new Uint8Array(await file.arrayBuffer());
        let doc;
        try { doc = await PDFDocument.load(bytes, { ignoreEncryption: false, updateMetadata: false }); }
        catch { return same('The file is protected or non-standard, so it was downloaded as it is.'); }

        const ctx = doc.context;
        const targets: { ref: any; stream: any }[] = [];
        for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
            if (!(obj instanceof PDFRawStream)) continue;
            const d = obj.dict;
            if (d.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
            const f = d.get(PDFName.of('Filter'));
            const isDct = f === PDFName.of('DCTDecode') || (f instanceof PDFArray && f.size() === 1 && f.get(0) === PDFName.of('DCTDecode'));
            if (!isDct) continue;
            if (d.has(PDFName.of('Mask')) || d.has(PDFName.of('Decode')) || d.has(PDFName.of('ImageMask'))) continue;
            const cs = d.get(PDFName.of('ColorSpace'));
            if (cs !== PDFName.of('DeviceRGB') && cs !== PDFName.of('DeviceGray')) continue;
            if (obj.getContents().length < MIN_IMAGE_BYTES) continue;
            targets.push({ ref, stream: obj });
        }

        let done = 0, shrunk = 0;
        for (const t of targets) {
            try {
                const src = t.stream.getContents();
                const bmp = await createImageBitmap(new Blob([src as any], { type: 'image/jpeg' }));
                const long = Math.max(bmp.width, bmp.height);
                const scale = long > MAX_SIDE ? MAX_SIDE / long : 1;
                const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
                const cv = document.createElement('canvas');
                cv.width = w; cv.height = h;
                const g = cv.getContext('2d')!;
                g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
                g.drawImage(bmp, 0, 0, w, h);
                bmp.close?.();
                const blob: Blob | null = await new Promise((res) => cv.toBlob(res, 'image/jpeg', QUALITY));
                if (blob && blob.size < src.length * 0.9) {
                    const out = new Uint8Array(await blob.arrayBuffer());
                    const nd = ctx.obj({
                        Type: 'XObject', Subtype: 'Image', Width: w, Height: h,
                        ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode',
                    }) as any;
                    const sm = t.stream.dict.get(PDFName.of('SMask'));
                    if (sm) nd.set(PDFName.of('SMask'), sm);
                    nd.set(PDFName.of('Length'), PDFNumber.of(out.length));
                    ctx.assign(t.ref, PDFRawStream.of(nd, out));
                    shrunk++;
                }
            } catch { /* leave this image as it is */ }
            done++;
            onProgress?.(done / Math.max(1, targets.length));
        }

        const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false });
        if (saved.length >= before * 0.95) return { ...same('Compression saved less than 5%, so the original file was used.'), images: shrunk };
        try { await PDFDocument.load(saved); } catch { return same('The compressed file failed the open check, so the original file was used.'); }
        const out = new File([saved as any], file.name, { type: 'application/pdf', lastModified: Date.now() });
        return { file: out, before, after: saved.length, changed: true, images: shrunk };
    } catch {
        return same('The file could not be compressed, so it was used as it is.');
    }
}
