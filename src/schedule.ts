import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* "جدولي": cohort timetables. Students read them publicly; admins write them
   under the same scope rules as files (enforced by the database). */

export interface SlotRow {
    id: number; faculty: string; category: 'basic' | 'special'; department: string; year: number;
    track: string | null; day: number; start_time: string; end_time: string;
    course: string; kind: 'lecture' | 'section' | 'lab'; room: string | null; instructor: string | null;
}
export interface Cohort { faculty: string; category: 'basic' | 'special'; department: string; year: number; track: string | null }

/* ISO weekday numbers; the Egyptian week is shown Saturday first. */
export const DAY_ORDER = [6, 7, 1, 2, 3, 4, 5];
export const DAY_AR: Record<number, string> = { 1: 'الإثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة', 6: 'السبت', 7: 'الأحد' };
const ICS_DAY: Record<number, string> = { 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA', 7: 'SU' };
export const KIND_AR: Record<string, string> = { lecture: 'محاضرة', section: 'سكشن', lab: 'معمل' };

const COLS = 'id,faculty,category,department,year,track,day,start_time,end_time,course,kind,room,instructor';
const hm = (t: string) => t.slice(0, 5);
export const fmtTime = (t: string) => hm(t);

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, {
        ...init,
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(r.status === 403 || d.code === '42501' ? 'ليس لديك صلاحية على هذه الدفعة.' : (d.message || 'حدث خطأ. أعد المحاولة.'));
    }
    return r;
}

const q = (c: { faculty: string; category: string; department: string; year: number }) =>
    `faculty=eq.${encodeURIComponent(c.faculty)}&category=eq.${c.category}&department=eq.${encodeURIComponent(c.department)}&year=eq.${c.year}`;

export async function loadSchedule(c: { faculty: string; category: string; department: string; year: number }): Promise<SlotRow[]> {
    const r = await call(`/schedules?select=${COLS}&${q(c)}&order=day.asc,start_time.asc&limit=300`);
    return r.json();
}
export async function addSlot(s: Omit<SlotRow, 'id'>): Promise<void> {
    await call('/schedules', { method: 'POST', body: JSON.stringify(s), headers: { Prefer: 'return=minimal' } }, true);
}
export async function deleteSlot(id: number): Promise<void> {
    const r = await call(`/schedules?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } }, true);
    const rows = await r.json().catch(() => []);
    if (Array.isArray(rows) && rows.length === 0) throw new Error('لا تملك صلاحية الحذف لهذه الدفعة.');
}
export async function getSaved(): Promise<Cohort | null> {
    const r = await call('/my_schedule?select=faculty,category,department,year,track&limit=1', {}, true);
    const rows = await r.json();
    return rows[0] ?? null;
}
export async function saveCohort(c: Cohort): Promise<void> {
    await call('/my_schedule?on_conflict=user_id', {
        method: 'POST', body: JSON.stringify({ ...c, updated_at: new Date().toISOString() }),
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    }, true);
}

/* Weekly-recurring iCalendar. Times carry TZID=Africa/Cairo; X-WR-TIMEZONE also marks
   Google Calendar read them as Cairo time. Recurs for 16 weeks from the next occurrence. */
export function buildIcs(rows: SlotRow[], title: string, from = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const stamp = `${from.getUTCFullYear()}${pad(from.getUTCMonth() + 1)}${pad(from.getUTCDate())}T${pad(from.getUTCHours())}${pad(from.getUTCMinutes())}00Z`;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AZU Science//Schedule//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        `X-WR-CALNAME:${esc(title)}`, 'X-WR-TIMEZONE:Africa/Cairo'];
    for (const s of rows) {
        const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
        const jsDay = s.day % 7; // ISO 7 (Sun) -> 0
        d.setDate(d.getDate() + ((jsDay - d.getDay() + 7) % 7));
        const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
        const t = (x: string) => hm(x).replace(':', '') + '00';
        lines.push('BEGIN:VEVENT', `UID:azu-${s.id}-${s.faculty}-${s.department}@azu-science`, `DTSTAMP:${stamp}`,
            `DTSTART;TZID=Africa/Cairo:${date}T${t(s.start_time)}`, `DTEND;TZID=Africa/Cairo:${date}T${t(s.end_time)}`,
            `RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=${ICS_DAY[s.day]}`,
            `SUMMARY:${esc(`${s.course} (${KIND_AR[s.kind]})`)}`,
            ...(s.room ? [`LOCATION:${esc(s.room)}`] : []),
            ...(s.instructor ? [`DESCRIPTION:${esc(s.instructor)}`] : []),
            'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
}
