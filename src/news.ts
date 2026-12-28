import React from 'react';
import { fetchContent } from './contentUrl';
import { SUPA_URL, SUPA_KEY, WORKER_BASE, LS_KEY } from './auth';
import { useLang } from './i18n';
import { readCache, writeCache } from './cache';

/* Public news: items published from the admin panel (table `news`, public read of live rows).
   Built-in items live in App.tsx and are merged with these by date. */

const WORKER = WORKER_BASE;

export type NewsItem = {
    chip: string; date: string; title: string; text: string; image?: string; imageAlt?: string; imageAltAr?: string;
    points?: string[]; source?: { label: string; href: string }; iso?: string; subtitle?: string;
    /* Arabic variants of the built-in items. Rows published from the admin
       panel stay in whatever language the author wrote them. */
    titleAr?: string; textAr?: string; chipAr?: string; dateAr?: string;
    pointsAr?: string[]; sourceAr?: string;
};

export const newsImageUrl = (key: string) => `${WORKER}/news-image?key=${encodeURIComponent(key)}`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtNewsDate = (iso: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
};

export interface NewsRow {
    id: number; news_date: string; chip: string; title: string; body: string; points: string[];
    image_key: string | null; image_alt: string | null; source_label: string | null; source_href: string | null;
    status: 'live' | 'hidden'; lang?: string; created_at?: string; updated_at?: string;
}

export const rowToItem = (r: NewsRow): NewsItem => ({
    chip: r.chip, date: fmtNewsDate(r.news_date), title: r.title, text: r.body, iso: r.news_date,
    image: r.image_key ? newsImageUrl(r.image_key) : undefined,
    imageAlt: r.image_alt || undefined,
    points: r.points && r.points.length ? r.points : undefined,
    source: r.source_label && r.source_href ? { label: r.source_label, href: r.source_href } : undefined,
});

/* One list per language: a row belongs to the language it was written in.
   cache[lang] === null means the read failed, which is not the same as a
   successful read that returned no rows (cache[lang] === []). */
const cache: Record<string, NewsItem[] | null> = {};
const inflight: Record<string, Promise<NewsItem[] | null> | null> = {};
/* الأخبار للطلبة المسجلين بس: بنبعت توكن الجلسة، ومن غيره الطلب بيترفض (ومش بنكسّر الصفحة). */
function newsToken(): string | null {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        return s && s.access_token ? String(s.access_token) : null;
    } catch { return null; }
}

function load(lang: string): Promise<NewsItem[] | null> {
    /* كاش المتصفح: لو الأخبار اتقرت في آخر ١٠ دقايق، بنرجّعها فورًا من غير طلب.
       الكاش في الذاكرة بيتفضّل دايمًا، والمخزّن بيغطي إعادة تحميل الصفحة. */
    const saved = readCache<NewsItem[]>(`news_${lang}`);
    if (saved) { cache[lang] = saved.v; return Promise.resolve(saved.v); }
    if (!inflight[lang]) {
        /* الأخبار بقت ملف ثابت (content/news.json) بيتولّد من نفس الجدول: طلب واحد على
           كاش الشبكة بدل طلب على قاعدة البيانات. لو الملف مش موجود أو تالف، الطلب بيروح
           لقاعدة البيانات زي الأول — يعني الفشل مش بيمنع الأخبار. */
        inflight[lang] = (async () => {
            try {
                const j = await fetchContent('news');
                if (j) {
                    if (Array.isArray(j.rows)) {
                        const d = new Date();
                        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                        const rows = j.rows.filter((x: { lang?: string; date?: string }) => x.lang === lang && String(x.date || '') <= today).slice(0, 30)
                            .map((x: Record<string, unknown>) => ({ ...x, news_date: x.date, status: 'live' })) as NewsRow[];
                        if (rows.length) {
                            cache[lang] = rows.map(rowToItem);
                            writeCache(`news_${lang}`, cache[lang]);
                            return cache[lang];
                        }
                    }
                }
            } catch { /* fall through to the database */ }
            return fetch(`${SUPA_URL}/rest/v1/news?select=id,news_date,chip,title,body,points,image_key,image_alt,source_label,source_href,status&status=eq.live&lang=eq.${lang}&news_date=lte.${(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })()}&order=news_date.desc,id.desc&limit=30`,
            { headers: { apikey: SUPA_KEY, ...(newsToken() ? { Authorization: `Bearer ${newsToken()}` } : {}) } })
            .then((r) => (r.ok ? r.json() : null))
            .then((rows: NewsRow[] | null) => {
                if (!Array.isArray(rows)) { inflight[lang] = null; cache[lang] = null; return null; }
                cache[lang] = rows.map(rowToItem);
                writeCache(`news_${lang}`, cache[lang]);
                return cache[lang];
            })
            .catch(() => { inflight[lang] = null; cache[lang] = null; return null; });
        })();
    }
    return inflight[lang]!;
}

export type LiveNews = { items: NewsItem[]; state: 'loading' | 'ok' | 'failed' };

/* Rows published from the panel in the language on screen, with the read state kept
   apart: a failed read is reported as failed, never as an empty list. */
export function useLiveNews(): LiveNews {
    const lang = useLang();
    const start = (l: string): LiveNews => {
        if (cache[l]) return { items: cache[l]!, state: 'ok' };
        const saved = readCache<NewsItem[]>(`news_${l}`, Number.MAX_SAFE_INTEGER);
        return saved ? { items: saved.v, state: 'ok' } : { items: [], state: 'loading' };
    };
    const [live, setLive] = React.useState<LiveNews>(() => start(lang));
    React.useEffect(() => {
        let alive = true;
        setLive(start(lang));
        load(lang).then((v) => { if (alive) setLive(v ? { items: v, state: 'ok' } : { items: [], state: 'failed' }); });
        return () => { alive = false; };
    }, [lang]);
    return live;
}

export const mergeNews = (live: NewsItem[], fixed: NewsItem[]): NewsItem[] =>
    [...live, ...fixed].map((n, i) => ({ n, i })).sort((a, b) => (b.n.iso || '').localeCompare(a.n.iso || '') || a.i - b.i).map((x) => x.n);

export type NewsView = { items: NewsItem[]; state: 'builtin' | 'live' | 'empty' | 'error' | 'loading' };

/* What the pages show for one language.
   - seeded === false (the migration for this language has not run): the built-in
     items are the source, with any panel rows merged in.
   - seeded === true: the table is the only source. No published rows means the
     content was withdrawn, so nothing from the code comes back; a failed read is
     reported as an error rather than as withdrawn content. */
export function newsView(live: LiveNews, fixed: NewsItem[], seeded: boolean): NewsView {
    if (!seeded) {
        // The dated fallback can coexist with panel news, but not with its own published copy.
        const matches = (item: NewsItem, row: NewsItem) => !!item.iso && !!item.source?.href &&
            row.iso === item.iso && item.source.href === row.source?.href &&
            [item.title, item.titleAr].some((title) => title?.trim() === row.title.trim());
        const rows = live.items.map((row) => {
            const item = fixed.find((candidate) => matches(candidate, row));
            if (!item) return row;
            return {
                ...row,
                ...(row.title.trim() === item.titleAr?.trim() ? {
                    chipAr: [item.chip, item.chipAr].includes(row.chip.trim()) ? item.chipAr : undefined,
                    dateAr: item.dateAr,
                } : {}),
                ...(!row.image && item.image ? {
                    image: item.image, imageAlt: item.imageAlt, imageAltAr: item.imageAltAr,
                } : {}),
            };
        });
        const fallback = fixed.filter((item) => !live.items.some((row) => matches(item, row)));
        return { items: mergeNews(rows, fallback), state: 'builtin' };
    }
    if (live.state === 'loading') return { items: [], state: 'loading' };
    if (live.state === 'failed') return { items: [], state: 'error' };
    return live.items.length ? { items: live.items, state: 'live' } : { items: [], state: 'empty' };
}
