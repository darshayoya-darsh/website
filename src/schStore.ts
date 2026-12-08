import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';
import { SCHOLARSHIPS, setScholarships } from './scholarships';
import type { Scholarship, SchId, SchLevel } from './scholarships';

/* Scholarships published from the admin panel (table `scholarships`, public read of published rows).
   The table is the source; the built-in list is a read-only fallback for when the table cannot be read. */

export interface SchRow {
    id: string; sort: number; name: string; ar: string; country: string; cc: string[]; levels: string[]; fields: string[];
    coverage: string[]; eligibility: string[]; conditions: string[]; deadline: string; status_note: string | null;
    url: string; extra_label: string | null; extra_url: string | null; pub: 'published' | 'hidden'; updated_at?: string;
}
export const SCH_COLS = 'id,sort,name,ar,country,cc,levels,fields,coverage,eligibility,conditions,deadline,status_note,url,extra_label,extra_url,pub,updated_at';

export const rowToSch = (r: SchRow): Scholarship => {
    const s: Scholarship = {
        id: r.id, cc: r.cc, name: r.name, ar: r.ar, country: r.country,
        levels: r.levels as SchLevel[],
        fields: r.fields.includes('all') ? 'all' : (r.fields as SchId[]),
        coverage: r.coverage, eligibility: r.eligibility, conditions: r.conditions,
        deadline: r.deadline, url: r.url,
    };
    if (r.status_note) s.status = r.status_note;
    if (r.extra_label && r.extra_url) s.extraUrl = { label: r.extra_label, url: r.extra_url };
    return s;
};

let cache: Scholarship[] | null = null;
/* Where the list on screen came from, and when the table last changed. */
let info = { fromTable: false, updatedAt: '' as string };
export const schDataInfo = () => info;
let inflight: Promise<Scholarship[]> | null = null;
function load(): Promise<Scholarship[]> {
    if (!inflight) {
        inflight = fetch(`${SUPA_URL}/rest/v1/scholarships?select=${SCH_COLS}&pub=eq.published&order=sort.asc,id.asc&limit=500`, { headers: { apikey: SUPA_KEY } })
            .then((r) => { if (!r.ok) throw new Error('sch'); return r.json(); })
            .then((rows: SchRow[]) => { if (!Array.isArray(rows)) throw new Error('sch'); cache = rows.map(rowToSch); setScholarships(cache);
                info = { fromTable: true, updatedAt: rows.reduce((a, r) => (r.updated_at && r.updated_at > a ? r.updated_at : a), '') };
                return cache; })
            .catch(() => { cache = SCHOLARSHIPS; info = { fromTable: false, updatedAt: '' }; return cache; });
    }
    return inflight;
}

/* Returns the current list and re-renders the caller when the published list arrives. */
export function useScholarships(): Scholarship[] {
    const [list, setList] = React.useState<Scholarship[]>(cache || SCHOLARSHIPS);
    React.useEffect(() => { let live = true; load().then((v) => { if (live) setList(v); }); return () => { live = false; }; }, []);
    return list;
}
