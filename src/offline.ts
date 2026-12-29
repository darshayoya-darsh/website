/* الأوفلاين (٢٩ ديسمبر، البند ٦): بنحفظ ملفات المقرر على الموبايل عشان تشتغل من غير نت.
   البايتات بتتخزن في Cache Storage (المكان الصح لملفات كبيرة) مش في localStorage؛
   في localStorage بنخزّن بس قائمة صغيرة (الاسم والحجم والتاريخ) عشان نعرضها للطالب.
   روابط الووركر موقّعة وبتخلص بسرعة، فبناخد البايتات وقت الحفظ ونخدمها بعد كده من
   الكاش — مش بنخزّن الرابط نفسه. */
const CACHE = 'azu-files-v1';
const META_KEY = 'azu_offline_files_v1';

export type OfflineMeta = { id: number; title: string; ext: string; size: number; savedAt: number; course?: string };

function keyFor(id: number): string {
    return `${location.origin}/__azu_offline/file-${id}`;
}

export function listOffline(): OfflineMeta[] {
    try {
        const raw = localStorage.getItem(META_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter((x) => x && typeof x.id === 'number') : [];
    } catch { return []; }
}

function writeMeta(list: OfflineMeta[]): void {
    try { localStorage.setItem(META_KEY, JSON.stringify(list.slice(0, 500))); } catch { /* مساحة ممتلئة */ }
}

export function isSaved(id: number): boolean {
    return listOffline().some((m) => m.id === id);
}

export function savedCount(): number {
    return listOffline().length;
}

export function savedBytes(): number {
    return listOffline().reduce((n, m) => n + (m.size || 0), 0);
}

export function supportsOffline(): boolean {
    return typeof caches !== 'undefined' && typeof fetch !== 'undefined';
}

/* مساحة التخزين المتاحة للجهاز — بنستخدمها عشان نمنع امتلاء الموبايل. */
export async function storageInfo(): Promise<{ used: number; quota: number }> {
    try {
        const est = await navigator.storage?.estimate?.();
        return { used: est?.usage || 0, quota: est?.quota || 0 };
    } catch { return { used: 0, quota: 0 }; }
}

export async function saveFile(id: number, url: string, meta: { title: string; ext: string; size: number; course?: string }): Promise<void> {
    if (!supportsOffline()) throw new Error('no-cache');
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('fetch-failed');
    const c = await caches.open(CACHE);
    await c.put(keyFor(id), r.clone());
    const list = listOffline().filter((m) => m.id !== id);
    list.unshift({ id, title: meta.title, ext: meta.ext, size: meta.size || 0, savedAt: Date.now(), course: meta.course });
    writeMeta(list);
    /* بنطلب من المتصفح ما يمسحش الكاش لو المساحة زنقت. */
    try { await navigator.storage?.persist?.(); } catch { /* مش مدعوم */ }
}

export async function removeFile(id: number): Promise<void> {
    try {
        const c = await caches.open(CACHE);
        await c.delete(keyFor(id));
    } catch { /* الكاش مش متاح */ }
    writeMeta(listOffline().filter((m) => m.id !== id));
}

export async function clearAll(): Promise<void> {
    try { await caches.delete(CACHE); } catch { /* ignore */ }
    writeMeta([]);
}

/* رابط محلي من الكاش: بيفتح الملف من غير نت. */
export async function offlineUrl(id: number): Promise<string | null> {
    try {
        const c = await caches.open(CACHE);
        const hit = await c.match(keyFor(id));
        if (!hit) return null;
        const blob = await hit.blob();
        return URL.createObjectURL(blob);
    } catch { return null; }
}
