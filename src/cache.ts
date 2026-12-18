/* كاش ١٠ دقايق في المتصفح للبيانات اللي بتتغير نادرًا (الأخبار، التقويم، بروفايل المستخدم).
   الهدف: الجلسة ماتسحبش نفس البايتات مع كل تحميل، من غير ما الطالب يشوف بيانات قديمة.
   - المفتاح فيه إصدار، فلو شكل البيانات اتغيّر الكاش القديم بيتمسح لوحده.
   - أي فشل في التخزين (وضع خاص، مساحة مليانة) بيتجاهَل: الكاش تحسين مش شرط. */
const VERSION = 'v1';
const TTL_MS = 10 * 60 * 1000;

type Box<T> = { v: T; t: number };

const key = (name: string) => `azu_c${VERSION}_${name}`;

export function readCache<T>(name: string, maxAgeMs = TTL_MS): { v: T; t: number } | null {
    try {
        const raw = localStorage.getItem(key(name));
        if (!raw) return null;
        const box = JSON.parse(raw) as Box<T>;
        if (!box || typeof box.t !== 'number' || !('v' in box)) return null;
        if (Date.now() - box.t > maxAgeMs) return null;
        return box;
    } catch {
        return null;
    }
}

export function writeCache<T>(name: string, v: T): void {
    try { localStorage.setItem(key(name), JSON.stringify({ v, t: Date.now() })); } catch { /* ignore */ }
}

export const CACHE_TTL_MS = TTL_MS;
