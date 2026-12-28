import React from 'react';
import { fetchContent } from './contentUrl';
import { SUPA_URL, SUPA_KEY } from './auth';
import { FALLBACK_UPDATED } from './fallback';
import { readCache, writeCache, clearCache } from './cache';
import type { Scholarship, SchId, SchLevel } from './scholarships';

/* Scholarships published from the admin panel (table `scholarships`, public read of published rows).
   If the request fails, the built-in list is used, so the page never goes blank. */

export interface SchRow {
    id: string; sort: number; name: string; ar: string; country: string; country_en: string | null; cc: string[]; levels: string[]; fields: string[];
    coverage: string[]; eligibility: string[]; conditions: string[]; deadline: string; status_note: string | null;
    coverage_en: string[] | null; eligibility_en: string[] | null; conditions_en: string[] | null; deadline_en: string | null; status_note_en: string | null;
    url: string; extra_label: string | null; extra_label_en: string | null; extra_url: string | null; pub: 'published' | 'hidden';
}
export const SCH_COLS = 'id,sort,name,ar,country,country_en,cc,levels,fields,coverage,eligibility,conditions,deadline,status_note,coverage_en,eligibility_en,conditions_en,deadline_en,status_note_en,url,extra_label,extra_label_en,extra_url,pub';

export const rowToSch = (r: SchRow): Scholarship => {
    const s: Scholarship = {
        id: r.id, cc: r.cc, name: r.name, ar: r.ar, country: r.country,
        levels: r.levels as SchLevel[],
        fields: r.fields.includes('all') ? 'all' : (r.fields as SchId[]),
        coverage: r.coverage, eligibility: r.eligibility, conditions: r.conditions,
        deadline: r.deadline, url: r.url,
    };
    if (r.country_en) s.countryEn = r.country_en;
    if (r.status_note) s.status = r.status_note;
    if (r.coverage_en && r.coverage_en.length) s.coverageEn = r.coverage_en;
    if (r.eligibility_en && r.eligibility_en.length) s.eligibilityEn = r.eligibility_en;
    if (r.conditions_en && r.conditions_en.length) s.conditionsEn = r.conditions_en;
    if (r.deadline_en) s.deadlineEn = r.deadline_en;
    if (r.status_note_en) s.statusEn = r.status_note_en;
    if (r.extra_label && r.extra_url) s.extraUrl = { label: r.extra_label, url: r.extra_url };
    if (r.extra_label_en) s.extraLabelEn = r.extra_label_en;
    return s;
};

let cache: Scholarship[] | null = null;
let inflight: Promise<Scholarship[]> | null = null;
/* كاش ١٠ دقايق: القائمة منشورة وعامة (pub=eq.published) وزيها لكل طالب، فمفيش داعي
   نسحب ٦٩ كيلوبايت مع كل تحميل. الأدمن بيمسحه بعد أي حفظ. */
const SCH_CACHE = 'sch';
export const clearSchCache = (): void => { clearCache(SCH_CACHE); };
/* True when the last read failed and the page is showing the dated read-only copy instead. */
let fromFallback = false;
export const fallbackUpdated = () => FALLBACK_UPDATED;
function load(): Promise<Scholarship[]> {
    if (!inflight) {
        const saved = readCache<Scholarship[]>(SCH_CACHE);
        if (saved) {
            cache = saved.v;
            inflight = import('./scholarships').then(({ setScholarships }) => { setScholarships(cache!); return cache!; });
            return inflight;
        }
        /* المنح بقت ملف ثابت (content/scholarships.json). نفس نمط الأخبار: ملف أولًا،
           وقاعدة البيانات لو الملف مش موجود. */
        inflight = (async () => {
            try {
                const j = await fetchContent('scholarships');
                if (j) {
                    if (Array.isArray(j.rows) && j.rows.length) {
                        cache = (j.rows as SchRow[]).map(rowToSch);
                        writeCache(SCH_CACHE, cache);
                        const { setScholarships } = await import('./scholarships');
                        setScholarships(cache);
                        return cache;
                    }
                }
            } catch { /* fall through to the database */ }
            return fetch(`${SUPA_URL}/rest/v1/scholarships?select=${SCH_COLS}&pub=eq.published&deleted_at=is.null&order=sort.asc,id.asc&limit=500`, { headers: { apikey: SUPA_KEY } })
            .then((r) => { if (!r.ok) throw new Error('sch'); return r.json(); })
            .then(async (rows: SchRow[]) => {
                if (!Array.isArray(rows)) throw new Error('sch');
                cache = rows.map(rowToSch);
                writeCache(SCH_CACHE, cache);
                const { setScholarships } = await import('./scholarships');
                setScholarships(cache);
                return cache;
            })
            .catch(async () => {
                /* The dated copy taken from the database beats the built-in list: it carries every
                   scholarship the panel has published, not only the ones the code shipped with.
                   Both live in their own chunks: first paint never needs them. */
                const [{ setScholarships }, fbMod] = await Promise.all([
                    import('./scholarships'),
                    import('./fallback/scholarships.json'),
                ]);
                const fb = ((fbMod.default || []) as unknown as SchRow[]).map(rowToSch);
                if (fb.length) { fromFallback = true; cache = fb; setScholarships(fb); return fb; }
                const { SCHOLARSHIPS } = await import('./scholarships');
                cache = SCHOLARSHIPS;
                return cache;
            });
        })();
    }
    return inflight;
}

/* Returns the current list and re-renders the caller when the published list arrives. */
export function useScholarshipsFallback(): { fallback: boolean; updated: string } {
    return { fallback: fromFallback, updated: FALLBACK_UPDATED };
}

export function useScholarships(): Scholarship[] {
    const [list, setList] = React.useState<Scholarship[]>(cache || []);
    React.useEffect(() => { let live = true; load().then((v) => { if (live) setList(v); }); return () => { live = false; }; }, []);
    return list;
}

/* The scholarship pages read the list synchronously, so they wait for it instead of drawing an
   empty page: the route's own Suspense boundary shows the usual loading state until it lands. */
let settled = false;
let suspensePromise: Promise<void> | null = null;
export function ensureScholarships(): void {
    if (settled) return;
    if (!suspensePromise) suspensePromise = load().then(() => { settled = true; });
    throw suspensePromise;
}
