/* iPhones and many recent Android phones save photos as HEIC/HEIF, and no
   browser can draw that format: uploaded as-is the picture shows up broken.
   So the photo is converted on the visitor's own device before it is sent.
   The converter is free (heic2any, MIT) and is only downloaded when a HEIC
   file is actually picked, so it costs nothing on any other upload. */

const HEIC_NAME = /\.(heic|heif)$/i;
const HEIC_TYPE = /^image\/hei[cf](-sequence)?$/i;

export const HEIC_ACCEPT = '.heic,.heif';

export function isHeic(file: File): boolean {
    return HEIC_NAME.test(file.name) || HEIC_TYPE.test(file.type || '');
}

export const HEIC_FAIL_EN = 'We could not read this image. Take the photo again, or choose a picture from your gallery.';
export const HEIC_FAIL_AR = 'مقدرناش نقرا الصورة دي، جرّب تصوّرها تاني أو اختار صورة من المعرض.';

/* Returns the file untouched when it is not HEIC, otherwise a JPEG copy. */
export async function toDisplayable(file: File): Promise<File> {
    if (!isHeic(file)) return file;
    const mod = await import('heic2any');
    const convert = (mod as unknown as { default: (o: { blob: Blob; toType: string; quality?: number; multiple?: boolean }) => Promise<Blob | Blob[]> }).default;
    const out = await convert({ blob: file, toType: 'image/jpeg', quality: 0.9, multiple: false });
    const blob = Array.isArray(out) ? out[0] : out;
    if (!blob || !blob.size) throw new Error('heic: empty result');
    return new File([blob], file.name.replace(HEIC_NAME, '.jpg'), { type: 'image/jpeg', lastModified: Date.now() });
}
