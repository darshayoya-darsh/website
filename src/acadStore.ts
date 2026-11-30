import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';
import { setAcad } from './bylaw';
import type { BylawTrack } from './bylaw';

export interface AcadRow { id: number; faculty: string; dept: string; year: number; track: string; track_pos: number; term: number; pos: number; code: string; name: string; }
const COLS = 'id,faculty,dept,year,track,track_pos,term,pos,code,name';

export function buildAcad(rows: AcadRow[]): Map<string, BylawTrack[]> {
    const m = new Map<string, Map<number, BylawTrack & { _p: number }>>();
    const sorted = [...rows].sort((a, b) => a.track_pos - b.track_pos || a.term - b.term || a.pos - b.pos);
    for (const r of sorted) {
        const k = `${r.faculty}|${r.dept}|${r.year}`;
        if (!m.has(k)) m.set(k, new Map());
        const tm = m.get(k)!;
        if (!tm.has(r.track_pos)) tm.set(r.track_pos, { track: r.track.replace(/^شعبة\s+/, ''), t1: [], t2: [], _p: r.track_pos });
        (r.term === 1 ? tm.get(r.track_pos)!.t1 : tm.get(r.track_pos)!.t2).push([r.code, r.name]);
    }
    const out = new Map<string, BylawTrack[]>();
    for (const [k, tm] of m) out.set(k, [...tm.values()].sort((a, b) => a._p - b._p).map(({ track, t1, t2 }) => ({ track, t1, t2 })));
    return out;
}

let loaded = 0;
let inflight: Promise<number> | null = null;
/* Loads the live table once. On any failure or a suspiciously small table the built-in list stays in use. */
export function loadAcad(force = false): Promise<number> {
    if (force) inflight = null;
    if (!inflight) {
        inflight = (async () => {
            const rows: AcadRow[] = [];
            for (let off = 0; off < 20000; off += 1000) {
                const r = await fetch(`${SUPA_URL}/rest/v1/academic_courses?select=${COLS}&order=id.asc&limit=1000&offset=${off}`, { headers: { apikey: SUPA_KEY } });
                if (!r.ok) throw new Error('acad');
                const j = await r.json();
                if (!Array.isArray(j)) throw new Error('acad');
                rows.push(...j);
                if (j.length < 1000) break;
            }
            if (rows.length < 100) throw new Error('acad-small');
            setAcad(buildAcad(rows));
            loaded += 1;
            return loaded;
        })().catch(() => { setAcad(null); return 0; });
    }
    return inflight;
}

/* Re-renders the caller once the live academic data has replaced the built-in list. */
export function useAcad(): number {
    const [v, setV] = React.useState(loaded);
    React.useEffect(() => { let live = true; void loadAcad().then((n) => { if (live) setV(n); }); return () => { live = false; }; }, []);
    return v;
}
