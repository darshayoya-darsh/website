import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';

/* Public news: items published from the admin panel (table `news`, public read of live rows).
   Built-in items live in App.tsx and are merged with these by date. */

const WORKER = 'https://azu-science-agent.darshayoya.workers.dev';

export type NewsItem = {
    chip: string; date: string; title: string; text: string; image?: string; imageAlt?: string;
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
    status: 'live' | 'hidden'; created_at?: string; updated_at?: string;
}

export const rowToItem = (r: NewsRow): NewsItem => ({
    chip: r.chip, date: fmtNewsDate(r.news_date), title: r.title, text: r.body, iso: r.news_date,
    image: r.image_key ? newsImageUrl(r.image_key) : undefined,
    imageAlt: r.image_alt || undefined,
    points: r.points && r.points.length ? r.points : undefined,
    source: r.source_label && r.source_href ? { label: r.source_label, href: r.source_href } : undefined,
});

let cache: NewsItem[] | null = null;
let inflight: Promise<NewsItem[]> | null = null;
function load(): Promise<NewsItem[]> {
    if (!inflight) {
        inflight = fetch(`${SUPA_URL}/rest/v1/news?select=id,news_date,chip,title,body,points,image_key,image_alt,source_label,source_href,status&status=eq.live&order=news_date.desc,id.desc&limit=30`,
            { headers: { apikey: SUPA_KEY } })
            .then((r) => (r.ok ? r.json() : []))
            .then((rows: NewsRow[]) => { cache = Array.isArray(rows) ? rows.map(rowToItem) : []; return cache; })
            .catch(() => { cache = []; return cache; });
    }
    return inflight;
}

/* Items published from the panel. Empty on any failure, so the built-in news always shows. */
export function useLiveNews(): NewsItem[] {
    const [items, setItems] = React.useState<NewsItem[]>(cache || []);
    React.useEffect(() => { let live = true; load().then((v) => { if (live) setItems(v); }); return () => { live = false; }; }, []);
    return items;
}

export const mergeNews = (live: NewsItem[], fixed: NewsItem[]): NewsItem[] =>
    [...live, ...fixed].map((n, i) => ({ n, i })).sort((a, b) => (b.n.iso || '').localeCompare(a.n.iso || '') || a.i - b.i).map((x) => x.n);
