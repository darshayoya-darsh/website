import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';
import { setAcad } from './bylaw';
import type { BylawTrack } from './bylaw';

export interface AcadRow { id: number; faculty: string; dept: string; year: number; track: string; track_pos: number; term: number; pos: number; code: string; name: string; }
/* Only the columns the course lists and search actually read; id is not needed per row. */
const COLS = 'faculty,dept,year,track,track_pos,term,pos,code,name';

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

/* Version stamp of the table (row count + highest id) kept with the cached rows, so a returning
   visitor compares one tiny request instead of downloading the whole catalog again. */
const CACHE_KEY = 'azu_acad_cache_v1';
interface AcadCache { stamp: string; rows: AcadRow[] }

function readCache(): AcadCache | null {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const c = JSON.parse(raw) as AcadCache;
        return c && typeof c.stamp === 'string' && Array.isArray(c.rows) ? c : null;
    } catch { return null; }
}
function writeCache(c: AcadCache) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* storage full or blocked: skip */ }
}

/* بصمة الجدول = عدد الصفوف + آخر تعديل + آخر id.
   كان العدد وآخر id بس، فأي تعديل على اسم مقرر أو كود (من غير صف جديد) مكانش بيغيّر
   البصمة، والطالب كان بيفضل شايف النسخة القديمة من الكاش. updated_at بيتحدّث بـtrigger
   acad_touch مع أي تعديل، فبقى بيلتقط التعديل والحذف والإضافة. */
async function acadStamp(): Promise<{ stamp: string; count: number }> {
    const r = await fetch(`${SUPA_URL}/rest/v1/academic_courses?select=id,updated_at&order=updated_at.desc&limit=1`, {
        headers: { apikey: SUPA_KEY, Prefer: 'count=exact' },
    });
    if (!r.ok) throw new Error('acad');
    const j = await r.json();
    const row = Array.isArray(j) && j[0] ? j[0] : null;
    const maxId = row ? Number(row.id) || 0 : 0;
    const lastTouch = row && row.updated_at ? String(row.updated_at) : '';
    const cr = r.headers.get('content-range') || '';
    const m = /\/(\d+)\s*$/.exec(cr);
    const count = m ? Number(m[1]) : 0;
    return { stamp: `${count}-${maxId}-${lastTouch}`, count };
}

async function fetchAcadPages(count: number): Promise<AcadRow[]> {
    const pages = Math.max(1, Math.ceil(count / 1000));
    const chunks = await Promise.all(Array.from({ length: pages }, async (_, i) => {
        const r = await fetch(`${SUPA_URL}/rest/v1/academic_courses?select=${COLS}&order=id.asc&limit=1000&offset=${i * 1000}`, { headers: { apikey: SUPA_KEY } });
        if (!r.ok) throw new Error('acad');
        const j = await r.json();
        if (!Array.isArray(j)) throw new Error('acad');
        return j as AcadRow[];
    }));
    return chunks.flat();
}

/* Loads the live table once. On any failure or a suspiciously small table the built-in list stays in use. */
export function loadAcad(force = false): Promise<number> {
    if (force) inflight = null;
    if (!inflight) {
        inflight = (async () => {
            const { stamp, count } = await acadStamp();
            if (!force) {
                const c = readCache();
                if (c && c.stamp === stamp && c.rows.length >= 100) {
                    setAcad(buildAcad(c.rows));
                    loaded += 1;
                    return loaded;
                }
            }
            const rows = await fetchAcadPages(count);
            if (rows.length < 100) throw new Error('acad-small');
            writeCache({ stamp, rows });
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
