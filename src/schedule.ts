import { ensureFreshToken, SUPA_URL, SUPA_KEY, getAuth } from './auth';
import { uploadCourseFile, fileUrl } from './admin';
import type { FileRow } from './admin';
import { call } from './api';
import { readCache, writeCache } from './cache';

/* "جدولي": cohort timetables. Students read them publicly; admins write them
   under the same scope rules as files (enforced by the database). */

export interface SlotRow {
    id: number; faculty: string; category: 'basic' | 'special'; department: string; year: number;
    track: string | null; day: number; start_time: string; end_time: string;
    course: string; course_code?: string | null; kind: 'lecture' | 'section' | 'lab'; room: string | null; instructor: string | null;
    sched_type: 'lecture' | 'exam'; exam_date: string | null;
}
export interface Cohort { faculty: string; category: 'basic' | 'special'; department: string; year: number; track: string | null }

/* ISO weekday numbers; the Egyptian week is shown Saturday first. */
export const DAY_ORDER = [6, 7, 1, 2, 3, 4, 5];
export const DAY_AR: Record<number, string> = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 7: 'Sunday' };
const ICS_DAY: Record<number, string> = { 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA', 7: 'SU' };
export const KIND_AR: Record<string, string> = { lecture: 'Lecture', section: 'Section', lab: 'Lab' };

const COLS = 'id,faculty,category,department,year,track,day,start_time,end_time,course,course_code,kind,room,instructor,sched_type,exam_date';
/* ٢٩ ديسمبر: قاعدة الحي لسه مفيهاش العمود course_code، والاستعلام اللي بيطلبه بيرجع
   42703 فكان الجدول بيفضل فاضي على الحي من غير ما حد يعرف ليه. لو الخطأ كان عن العمود
   ده بالذات بنعيد الطلب من غيره — النتيجة نفس الجدول من غير الكود. */
const COLS_NO_CODE = 'id,faculty,category,department,year,track,day,start_time,end_time,course,kind,room,instructor,sched_type,exam_date';
const missingCode = (e: unknown) => /course_code/i.test(String((e as Error)?.message || ''));
const hm = (t: string) => t.slice(0, 5);
export const fmtTime = (t: string) => hm(t);

const q = (c: { faculty: string; category: string; department: string; year: number }) =>
    `faculty=eq.${encodeURIComponent(c.faculty)}&category=eq.${c.category}&department=eq.${encodeURIComponent(c.department)}&year=eq.${c.year}`;

export async function loadSchedule(c: { faculty: string; category: string; department: string; year: number }): Promise<SlotRow[]> {
    const path = (cols: string) => `/schedules?select=${cols}&${q(c)}&order=exam_date.asc.nullsfirst,day.asc,start_time.asc&limit=300`;
    /* ٢٩ ديسمبر: الجدول بيتقرا بتوكن الطالب مش بمفتاح الزائر. الزائر مالوش grant على
       schedules (القراءة محمية بـ my_scope)، فالطلب بالزائر كان بيرجع 42501 والجدول
       بيفضل فاضي للكل. الطالب المسجّل بيشوف دفعاته بس، وده اللي السياسة بتضمنه. */
    const authed = !!getAuth();
    let r: Response;
    try {
        r = await call(path(COLS), {}, authed);
    } catch (e) {
        if (!missingCode(e)) throw e;
        r = await call(path(COLS_NO_CODE), {}, authed);
    }
    const rows = await r.json();
    return Array.isArray(rows) ? rows : [];
}
/* التقويم الأكاديمي المركزي: فترات الدراسة والامتحانات والأجازات لكل كلية، من الخريطة الزمنية.
   «يومي» بياخد منها أقرب امتحان لأن موعده واحد لكل فرق الكلية، مش لكل قسم لوحده. */
export interface CalRow {
    id: number; faculty: string; kind: 'study' | 'exam' | 'holiday';
    title_ar: string; title_en: string; starts_on: string; ends_on: string | null;
    is_approximate: boolean; note_ar: string | null; note_en: string | null;
}
export async function loadCalendar(faculty: string): Promise<CalRow[]> {
    /* التقويم بيتغيّر مرة في الترم، فبيتكاش ١٠ دقايق في المتصفح بدل ما يتطلب مع كل صفحة. */
    const saved = readCache<CalRow[]>(`cal_${faculty}`);
    if (saved) return saved.v;
    const r = await call(`/academic_calendar?select=id,faculty,kind,title_ar,title_en,starts_on,ends_on,is_approximate,note_ar,note_en&faculty=eq.${encodeURIComponent(faculty)}&order=starts_on.asc&limit=50`);
    const rows = await r.json();
    if (Array.isArray(rows)) writeCache(`cal_${faculty}`, rows);
    return rows;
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
    try {
        await call('/schedules', { method: 'POST', body: JSON.stringify(s), headers: { Prefer: 'return=minimal' } }, true);
    } catch (e) {
        /* نفس السبب: قاعدة الحي مفيهاش course_code، فبنحفظ الصف من غير العمود. */
        if (!missingCode(e)) throw e;
        const { course_code: _drop, ...rest } = s as SlotRow & { course_code?: string | null };
        await call('/schedules', { method: 'POST', body: JSON.stringify(rest), headers: { Prefer: 'return=minimal' } }, true);
    }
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

/* Google Calendar refuses a file that names a timezone (TZID) without defining it inside
   the file, so event times go out in UTC. Egypt has DST again since 2023, so the offset
   comes from the browser's own timezone data instead of a hardcoded +02:00. */
const cairoOffsetMs = (utcMs: number): number => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(utcMs));
    const n = (k: string) => Number(p.find((x) => x.type === k)?.value);
    return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour') % 24, n('minute'), n('second')) - utcMs;
};
/* RFC 5545 caps a line at 75 octets; an Arabic letter takes two, so a long Arabic name has
   to be split into continuation lines (CRLF + one space) or strict calendar apps reject it. */
const fold = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let size = 0;
    for (const ch of line) {
        const b = new TextEncoder().encode(ch).length;
        if (size + b > 75) { out.push(cur); cur = ` ${ch}`; size = 1 + b; } else { cur += ch; size += b; }
    }
    out.push(cur);
    return out;
};

/* Weekly-recurring iCalendar. Times go out in UTC with X-WR-TIMEZONE marking Cairo, so
   Google Calendar has no timezone definition to look for. Recurs 16 weeks from the next occurrence. */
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
        const t = (x: string) => {
            const wall = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(4, 6)) - 1, Number(date.slice(6, 8)), Number(hm(x).slice(0, 2)), Number(hm(x).slice(3, 5)));
            const u = new Date(wall - cairoOffsetMs(wall - cairoOffsetMs(wall)));
            return `${u.getUTCFullYear()}${pad(u.getUTCMonth() + 1)}${pad(u.getUTCDate())}T${pad(u.getUTCHours())}${pad(u.getUTCMinutes())}00Z`;
        };
        lines.push('BEGIN:VEVENT', `UID:azu-${s.id}-${s.faculty}-${s.department}@azu-science`, `DTSTAMP:${stamp}`,
            `DTSTART:${t(s.start_time)}`, `DTEND:${t(s.end_time)}`,
            ...(s.sched_type === 'exam' ? [] : [`RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=${ICS_DAY[s.day]}`]),
            `SUMMARY:${esc(s.sched_type === 'exam' ? `Exam: ${s.course}` : `${s.course} (${KIND_AR[s.kind]})`)}`,
            ...(s.room ? [`LOCATION:${esc(s.room)}`] : []),
            ...(s.instructor ? [`DESCRIPTION:${esc(s.instructor)}`] : []),
            'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.flatMap(fold).join('\r\n') + '\r\n';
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
    return uploadCourseFile({ ...c, course_code: track ? `${MARK}:${track}` : MARK, title, kind: `sched_${type}` }, file);
}
export { fileUrl };
export function isoDay(dateStr: string): number {
    const d = new Date(dateStr + 'T00:00:00'); const j = d.getDay(); return j === 0 ? 7 : j;
}
