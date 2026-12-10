import React from 'react';
import { pickLang } from './labels';
import { SUPA_URL, SUPA_KEY } from './auth';

/* Course resource categories (course-page buttons), live from the resource_categories table.
   On any load failure the built-in four stay in use so the site never breaks. */
export interface ResCat { id: string; ar: string; en?: string | null; icon: string; pos: number; }
export const RES_CAT_FALLBACK: ResCat[] = [
    { id: 'exam', ar: 'امتحانات سابقة', en: 'Previous exams', icon: 'target', pos: 0 },
    { id: 'lecture', ar: 'المحاضرات', en: 'Lectures', icon: 'cap', pos: 1 },
    { id: 'slides', ar: 'سلايدات الدكتور', en: "Doctor's slides", icon: 'books', pos: 2 },
    { id: 'book', ar: 'كتاب الكلية', en: 'College book', icon: 'landmark', pos: 3 },
];

let cats: ResCat[] = RES_CAT_FALLBACK;
let loaded = false;
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();

export function getResCats(): ResCat[] { return cats; }

/* English name comes from the table (en column), then the built-in four, then the Arabic name. */
export const CAT_EN: Record<string, string> = { exam: 'Previous exams', lecture: 'Lectures', slides: "Doctor's slides", book: 'College book' };
export const catLabel = (c: ResCat) => pickLang((c.en || '').trim() || CAT_EN[c.id] || c.ar, c.ar);

export function loadResCats(force = false): Promise<void> {
    if (force) { loaded = false; inflight = null; }
    if (!inflight) {
        inflight = (async () => {
            const r = await fetch(`${SUPA_URL}/rest/v1/resource_categories?select=id,ar,en,icon,pos&order=pos.asc`, { headers: { apikey: SUPA_KEY } });
            if (!r.ok) throw new Error('rescats');
            const j = await r.json();
            if (Array.isArray(j) && j.length) cats = j as ResCat[];
            loaded = true;
            subs.forEach((f) => f());
        })().catch(() => { /* keep fallback */ });
    }
    return inflight;
}

export function useResCats(): ResCat[] {
    const [, setTick] = React.useState(0);
    React.useEffect(() => {
        const f = () => setTick((t) => t + 1);
        subs.add(f);
        if (!loaded) void loadResCats();
        return () => { subs.delete(f); };
    }, []);
    return cats;
}
