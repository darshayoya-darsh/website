import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';
import { setAcad } from './bylaw';
import type { BylawTrack } from './bylaw';
import { buildAcad, type AcadRow } from './acadRows';
export { buildAcad, type AcadRow } from './acadRows';

const COLS = 'faculty,dept,year,track,track_pos,term,pos,code,name';

declare const __AZU_CATALOG_URL__: string;
const snapshotUrl = typeof __AZU_CATALOG_URL__ === 'undefined' ? '' : __AZU_CATALOG_URL__;
export const staticCatalogPilot = !!snapshotUrl && new URLSearchParams(window.location.search).get('catalog') === 'static';

async function loadStaticCatalog(): Promise<Map<string, BylawTrack[]>> {
    const r = await fetch(snapshotUrl);
    if (!r.ok) throw new Error('catalog snapshot unavailable');
    const data = await r.json();
    if (data.version !== 1 || !Array.isArray(data.groups) || !data.groups.length) throw new Error('invalid catalog snapshot');
    return new Map(data.groups);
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
    if (staticCatalogPilot) {
        if (!inflight) {
            inflight = loadStaticCatalog().then((groups) => {
                setAcad(groups);
                return ++loaded;
            }).catch(() => { setAcad(null); return 0; });
        }
        return inflight;
    }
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
export function useAcad(enabled = true): number {
    const [v, setV] = React.useState(loaded);
    React.useEffect(() => { if (!enabled) return; let live = true; void loadAcad().then((n) => { if (live) setV(n); }); return () => { live = false; }; }, [enabled]);
    return v;
}
