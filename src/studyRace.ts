import React from 'react';
import { getAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* Study race client. Only people who joined send anything to the server; the local planner never depends on it. */

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const token = await ensureFreshToken();
    let r: Response;
    try {
        r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    } catch { throw new Error('Could not reach the server. Try again.'); }
    const data = await r.json().catch(() => null);
    if (!r.ok) throw new Error((data && (data.message as string)) || 'Something went wrong. Try again.');
    return data as T;
}

export type Me = { joined: boolean; nickname: string | null; week_minutes: number; total_minutes: number };
export type Row = { rank: number; nickname: string; minutes: number; is_me: boolean };

let joinedFlag = false;
let segmentOpen = false;
const subs = new Set<() => void>();
export const setJoinedFlag = (v: boolean) => { if (joinedFlag === v) return; joinedFlag = v; subs.forEach((f) => f()); };
export const fetchMe = async (): Promise<Me> => { const r = await rpc<Me[]>('study_me'); const m = Array.isArray(r) ? r[0] : undefined; setJoinedFlag(!!m?.joined); return m || { joined: false, nickname: null, week_minutes: 0, total_minutes: 0 }; };
export const joinRace = async () => { const n = await rpc<string>('study_join', {}); setJoinedFlag(true); return n; };
export const leaveRace = async () => { await rpc('study_leave'); setJoinedFlag(false); segmentOpen = false; };
export const isModerator = () => rpc<boolean>('study_is_moderator');
export const adminRemove = (nick: string) => rpc<number>('study_admin_remove', { p_nick: nick });
export const fetchBoard = (period: 'week' | 'all') => rpc<Row[]>('study_leaderboard', { p_period: period });

/* Called by the timer. Silent no-ops unless signed in and joined. */
export function raceStart(seconds: number) {
    if (!joinedFlag || !getAuth()) return;
    segmentOpen = true;
    rpc('study_start', { p_seconds: Math.max(60, Math.round(seconds)) }).catch(() => { segmentOpen = false; });
}
export function raceStop() {
    if (!segmentOpen) return;
    segmentOpen = false;
    rpc('study_stop').then(() => subs.forEach((f) => f())).catch(() => { /* nothing to credit */ });
}
export function useRaceTick() {
    const [n, set] = React.useState(0);
    React.useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
    return n;
}

export type AdminBoardRow = { user_id: string; name: string; total_minutes: number };
export const adminBoard = () => rpc<AdminBoardRow[]>('study_admin_board');
export const adminRemoveUser = (id: string) => rpc<number>('study_admin_remove_user', { p_user: id });
