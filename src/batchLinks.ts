import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { call } from './api';
import { fetchContent } from './contentUrl';

/* Per-section community links. Students read them publicly; admins write them
   under the same scope rules as schedules (enforced by the database). */
export interface BatchLinks { whatsapp_url: string | null; telegram_url: string | null }
export interface BatchKey { faculty: string; category: 'basic' | 'special'; department: string; year: number; track: string }

const q = (k: BatchKey) =>
    `faculty=eq.${encodeURIComponent(k.faculty)}&category=eq.${k.category}&department=eq.${encodeURIComponent(k.department)}&year=eq.${k.year}&track=eq.${encodeURIComponent(k.track)}`;

interface BatchRow extends BatchLinks { faculty: string; category: string; department: string; year: number; track: string }

/* روابط الدفعات بقت جزء من المحتوى المشترك: ملف واحد بيتحمّل مرة ويتخزن في الذاكرة،
   والبحث بيحصل جوّه المتصفح بدل طلب على قاعدة البيانات مع كل فتح للتاب.
   لو الملف مش موجود، بنرجع للاستعلام القديم زي ما هو. */
let allCache: BatchRow[] | null = null;
export function resetBatchLinksCache(): void { allCache = null; }

export async function loadBatchLinks(k: BatchKey): Promise<BatchLinks | null> {
    if (!allCache) {
        const j = await fetchContent<{ rows?: BatchRow[] }>('batch-links');
        if (j && Array.isArray(j.rows)) allCache = j.rows;
    }
    if (allCache) {
        const row = allCache.find((r) => r.faculty === k.faculty && r.category === k.category && r.department === k.department && Number(r.year) === Number(k.year) && r.track === k.track);
        return row ? { whatsapp_url: row.whatsapp_url ?? null, telegram_url: row.telegram_url ?? null } : null;
    }
    const r = await call(`/batch_links?select=whatsapp_url,telegram_url&${q(k)}&limit=1`);
    const rows: BatchLinks[] = await r.json();
    return rows[0] ?? null;
}
export async function saveBatchLinks(k: BatchKey, v: { whatsapp_url: string; telegram_url: string }): Promise<void> {
    const wa = v.whatsapp_url.trim() || null, tg = v.telegram_url.trim() || null;
    if (!wa && !tg) { await call(`/batch_links?${q(k)}`, { method: 'DELETE' }, true); return; }
    resetBatchLinksCache();
    await call('/batch_links?on_conflict=faculty,category,department,year,track', {
        method: 'POST', body: JSON.stringify({ ...k, whatsapp_url: wa, telegram_url: tg }),
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    }, true);
}

/* Pasted text may carry extra words ("Data for ... https://t.me/x"): take the first https URL and trim trailing punctuation. */
export function extractUrl(raw: string): string {
    const m = raw.match(/https?:\/\/[^\s<>"'\u200e\u200f]+/i);
    return (m ? m[0] : raw).trim().replace(/[.,;:!?)\]}،؛]+$/, '');
}
export function checkWhatsapp(u: string): string {
    if (!u) return '';
    return /^https:\/\/(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)\/[A-Za-z0-9_/?=&.%-]+$/.test(u) ? '' : 'That is not a valid WhatsApp link. It must start with https://chat.whatsapp.com/';
}
export function checkTelegram(u: string): string {
    if (!u) return '';
    return /^https:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_/?=&.%+-]+$/.test(u) ? '' : 'That is not a valid Telegram link. It must start with https://t.me/';
}
