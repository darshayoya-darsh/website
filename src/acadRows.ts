import type { BylawTrack } from './bylaw';

export interface AcadRow { id: number; faculty: string; dept: string; year: number; track: string; track_pos: number; term: number; pos: number; code: string; name: string; }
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
