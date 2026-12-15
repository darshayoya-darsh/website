import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { uploadCourseFile, fileUrl } from './admin';
import type { FileRow } from './admin';
import { call } from './api';

/* "جدولي": cohort timetables. Students read them publicly; admins write them
   under the same scope rules as files (enforced by the database). */

export interface SlotRow {
    id: number; faculty: string; category: 'basic' | 'special'; department: string; year: number;
    track: string | null; day: number; start_time: string; end_time: string;
    course: string; kind: 'lecture' | 'section' | 'lab'; room: string | null; instructor: string | null;
    sched_type: 'lecture' | 'exam'; exam_date: string | null;
}
export interface Cohort { faculty: string; category: 'basic' | 'special'; department: string; year: number; track: string | null }

/* ISO weekday numbers; the Egyptian week is shown Saturday first. */
export const DAY_ORDER = [6, 7, 1, 2, 3, 4, 5];
export const DAY_AR: Record<number, string> = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 7: 'Sunday' };
const ICS_DAY: Record<number, string> = { 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA', 7: 'SU' };
export const KIND_AR: Record<string, string> = { lecture: 'Lecture', section: 'Section', lab: 'Lab' };

const COLS = 'id,faculty,category,department,year,track,day,start_time,end_time,course,kind,room,instructor,sched_type,exam_date';
const hm = (t: string) => t.slice(0, 5);
export const fmtTime = (t: string) => hm(t);

const q = (c: { faculty: string; category: string; department: string; year: number }) =>
    `faculty=eq.${encodeURIComponent(c.faculty)}&category=eq.${c.category}&department=eq.${encodeURIComponent(c.department)}&year=eq.${c.year}`;

export async function loadSchedule(c: { faculty: string; category: string; department: string; year: number }): Promise<SlotRow[]> {
    const r = await call(`/schedules?select=${COLS}&${q(c)}&order=exam_date.asc.nullsfirst,day.asc,start_time.asc&limit=300`);
    return r.json();
}
/* التقويم الأكاديمي المركزي: فترات الدراسة والامتحانات والأجازات لكل كلية، من الخريطة الزمنية.
   «يومي» بياخد منها أقرب امتحان لأن موعده واحد لكل فرق الكلية، مش لكل قسم لوحده. */
export interface CalRow {
    id: number; faculty: string; kind: 'study' | 'exam' | 'holiday';
    title_ar: string; title_en: string; starts_on: string; ends_on: string | null;
    is_approximate: boolean; note_ar: string | null; note_en: string | null;
}
export async function loadCalendar(faculty: string): Promise<CalRow[]> {
    const r = await call(`/academic_calendar?select=id,faculty,kind,title_ar,title_en,starts_on,ends_on,is_approximate,note_ar,note_en&faculty=eq.${encodeURIComponent(faculty)}&order=starts_on.asc&limit=50`);
    return r.json();
}
/* فترات الامتحانات بقت صفوف امتحان لفرقة الطالب، عشان «يومي» يعرضها زي أي امتحان. */
export async function loadCalendarExams(c: Cohort, lang: 'ar' | 'en' = 'ar'): Promise<SlotRow[]> {
    const cal = await loadCalendar(c.faculty).catch(() => [] as CalRow[]);
    return cal.filter((x) => x.kind === 'exam').map((x) => ({
        id: -x.id, faculty: x.faculty, category: c.category, department: c.department, year: c.year, track: null,
        day: isoWeekday(x.starts_on), start_time: '00:00', end_time: '23:59',
        course: (lang === 'en' ? x.title_en : x.title_ar), kind: 'lecture' as const, room: null, instructor: null,
        sched_type: 'exam' as const, exam_date: x.starts_on,
    }));
}
const isoWeekday = (iso: string) => { const d = new Date(iso + 'T00:00:00'); return d.getDay() === 0 ? 7 : d.getDay(); };

export async function addSlot(s: Omit<SlotRow, 'id'>): Promise<void> {
    await call('/schedules', { method: 'POST', body: JSON.stringify(s), headers: { Prefer: 'return=minimal' } }, true);
}
export async function deleteSlot(id: number): Promise<void> {
    const r = await call(`/schedules?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } }, true);
    const rows = await r.json().catch(() => []);
    if (Array.isArray(rows) && rows.length === 0) throw new Error('You do not have permission to delete for this batch.');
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
        const d = s.sched_type === 'exam' && s.exam_date ? new Date(s.exam_date + 'T00:00:00') : new Date(from.getFullYear(), from.getMonth(), from.getDate());
        if (s.sched_type !== 'exam') { const jsDay = s.day % 7; d.setDate(d.getDate() + ((jsDay - d.getDay() + 7) % 7)); } // ISO 7 (Sun) -> 0
        const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
        const t = (x: string) => hm(x).replace(':', '') + '00';
        lines.push('BEGIN:VEVENT', `UID:azu-${s.id}-${s.faculty}-${s.department}@azu-science`, `DTSTAMP:${stamp}`,
            `DTSTART;TZID=Africa/Cairo:${date}T${t(s.start_time)}`, `DTEND;TZID=Africa/Cairo:${date}T${t(s.end_time)}`,
            ...(s.sched_type === 'exam' ? [] : [`RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=${ICS_DAY[s.day]}`]),
            `SUMMARY:${esc(s.sched_type === 'exam' ? `Exam: ${s.course}` : `${s.course} (${KIND_AR[s.kind]})`)}`,
            ...(s.room ? [`LOCATION:${esc(s.room)}`] : []),
            ...(s.instructor ? [`DESCRIPTION:${esc(s.instructor)}`] : []),
            'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
}

/* Uploaded schedule files (PDF or image). They live in the same file store as course files,
   under kind sched_lecture / sched_exam, so storage and permission rules are the existing ones.
   The section (if any) is kept after the marker in course_code. */
export type SchedType = 'lecture' | 'exam';
const MARK = '_schedule';
export const SCHED_AR: Record<SchedType, string> = { lecture: 'Lecture schedule', exam: 'Exam schedule' };
export async function loadScheduleFiles(c: { faculty: string; category: string; department: string; year: number }, type: SchedType, track: string): Promise<FileRow[]> {
    const r = await call(`/files?select=id,faculty,category,department,year,course_code,title,kind,size_bytes,status,created_at&kind=eq.sched_${type}&deleted_at=is.null&${q(c)}&order=created_at.desc&limit=50`);
    const rows: FileRow[] = await r.json();
    return rows.filter((f) => f.course_code === MARK || !track || f.course_code === `${MARK}:${track}`);
}
export async function uploadScheduleFile(c: { faculty: string; category: 'basic' | 'special'; department: string; year: number }, type: SchedType, track: string, title: string, file: File): Promise<FileRow> {
    return uploadCourseFile({ ...c, course_code: track ? `${MARK}:${track}` : MARK, title: title || file.name, kind: `sched_${type}` }, file);
}
export { fileUrl };
export function isoDay(dateStr: string): number {
    const d = new Date(dateStr + 'T00:00:00'); const j = d.getDay(); return j === 0 ? 7 : j;
}
