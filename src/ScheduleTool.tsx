import React from 'react';import { isHeic, toDisplayable, HEIC_FAIL_EN, HEIC_FAIL_AR } from './heic';

import { Link } from '@app/router';
import { Icon } from './Icon';
import { Crumb } from './ui';
import { useAuth } from './auth';
import { DEPARTMENTS, PROGRAMS, programsFor, FACULTIES, YEAR_NAMES } from './data';
import { bylawTracksFor } from './bylaw';
import {
    DAY_ORDER, DAY_AR, KIND_AR, SCHED_AR, fmtTime, loadSchedule, addSlot, deleteSlot, getSaved, saveCohort, buildIcs,
    loadScheduleFiles, uploadScheduleFile, fileUrl, isoDay, loadCalendar,
} from './schedule';
import type { SlotRow, SchedType, CalRow } from './schedule';
import { deleteFile } from './admin';
import { loadBatchLinks, saveBatchLinks, extractUrl, checkWhatsapp, checkTelegram } from './batchLinks';
import type { FileRow } from './admin';
import { humanErr } from './errs';
import { t } from './i18n';
import { pickLang, cityLabel } from './labels';
import './strings_sched';

const L = (en: string, ar: string) => pickLang(en, ar);

const dayName = (d: number) => pickLang(DAY_AR[d], t('sch.day_' + d));
const kindName = (k: string) => pickLang(KIND_AR[k], t('sch.k_' + k));
const schedName = (x: SchedType) => pickLang(SCHED_AR[x], t('sch.t_' + x));

const EMPTY_TEXT = 'The schedule has not been added yet';

function Field({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
    return <label className="azu-field">{label}
        <select className="azu-input" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>;
}

/* Faculty, type, department/program, year and section (شعبة) for one cohort.
   Sections come from the bylaw tracks of the chosen department and year. */
export function CohortPicker({ value, onChange, yearFilter }: {
    value: { faculty: string; category: 'basic' | 'special'; department: string; year: string; track: string };
    onChange: (v: { faculty: string; category: 'basic' | 'special'; department: string; year: string; track: string }) => void;
    yearFilter?: (faculty: string, department: string, year: number) => boolean;
}) {
    const v = value;
    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(v.faculty));
    const list = v.category === 'special' ? programsFor(v.faculty) : depts;
    const sections = v.category === 'basic' && v.department && v.year
        ? bylawTracksFor(v.faculty, v.department, Number(v.year)).map((t) => t.track)
        : [];
    const years = [1, 2, 3, 4].filter((y) => !yearFilter || !v.faculty || !v.department || yearFilter(v.faculty, v.department, y));
    return <div className="azu-admin-grid" dir="auto">
        <Field label={t('sch.faculty')} value={v.faculty} onChange={(x) => onChange({ ...v, faculty: x, department: '', year: '', track: '' })}>
            <option value="">{t('sch.choose_faculty')}</option>
            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} — {cityLabel(f.city)}</option>)}
        </Field>
        <Field label={t('sch.type')} value={v.category} onChange={(x) => onChange({ ...v, category: x as 'basic' | 'special', department: '', year: '', track: '' })}>
            <option value="basic">{t('sch.core')}</option>
            <option value="special">{t('sch.special')}</option>
        </Field>
        <Field label={v.category === 'special' ? t('sch.program') : t('sch.dept')} value={v.department} onChange={(x) => onChange({ ...v, department: x, year: '', track: '' })}>
            <option value="">{t('sch.choose')}</option>
            {list.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
        </Field>
        <Field label={t('sch.year')} value={v.year} onChange={(x) => onChange({ ...v, year: x, track: '' })}>
            <option value="">{t('sch.choose_year')}</option>
            {years.map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
        </Field>
        {sections.length > 1 && <Field label={t('sch.track')} value={v.track} onChange={(x) => onChange({ ...v, track: x })}>
            <option value="">{t('sch.choose_track')}</option>
            {sections.map((t) => <option key={t} value={t}>{t}</option>)}
        </Field>}
    </div>;
}

const blank = { faculty: '', category: 'basic' as 'basic' | 'special', department: '', year: '', track: '' };

function cohortTitle(c: { faculty: string; category: string; department: string; year: string | number; track: string | null }) {
    const f = FACULTIES.find((x) => x.id === c.faculty);
    const d = [...DEPARTMENTS, ...PROGRAMS].find((x) => x.id === c.department);
    /* العنوان بيتبع لغة الواجهة، زي باقي الصفحة. */
    return [pickLang(d?.en || '', d?.ar || ''), YEAR_NAMES[Number(c.year)], f ? `${pickLang(f.en, f.ar)} ${cityLabel(f.city)}` : '', c.track || ''].filter(Boolean).join(' - ');
}

export function ScheduleTool() {
    const session = useAuth();
    const [pick, setPick] = React.useState(blank);
    /* التقويم الأكاديمي المركزي للكلية: فترات الدراسة والامتحانات والأجازات من الخريطة الزمنية. */
    const [cal, setCal] = React.useState<CalRow[]>([]);
    React.useEffect(() => {
        let live = true;
        loadCalendar(pick.faculty).then((r) => { if (live) setCal(r); }).catch(() => { if (live) setCal([]); });
        return () => { live = false; };
    }, [pick.faculty]);
    const [rows, setRows] = React.useState<SlotRow[] | null>(null);
    const [files, setFiles] = React.useState<FileRow[]>([]);
    const [stype, setStype] = React.useState<SchedType>('lecture');
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [busy, setBusy] = React.useState(false);

    const cohortReady = !!(pick.faculty && pick.department && pick.year);
    const sections = pick.category === 'basic' && cohortReady
        ? bylawTracksFor(pick.faculty, pick.department, Number(pick.year)).length : 0;
    const needTrack = sections > 1;
    const ready = cohortReady && (!needTrack || !!pick.track);

    /* Load the saved cohort once for a signed-in student. */
    const token = session?.user.id;
    React.useEffect(() => {
        if (!token) return;
        getSaved().then((s) => {
            if (s) setPick({ faculty: s.faculty, category: s.category, department: s.department, year: String(s.year), track: s.track || '' });
        }).catch(() => { /* table empty or offline: start blank */ });
    }, [token]);

    React.useEffect(() => {
        setMsg(''); setErr('');
        if (!ready) { setRows(null); setFiles([]); return; }
        let live = true;
        const c = { faculty: pick.faculty, category: pick.category, department: pick.department, year: Number(pick.year) };
        loadSchedule(c)
            .then((r) => { if (live) setRows(r.filter((x) => !x.track || x.track === pick.track)); })
            .catch(() => { if (live) { setRows([]); setErr(t('sch.err_load')); } });
        loadScheduleFiles(c, stype, pick.track).then((f) => { if (live) setFiles(f); }).catch(() => { if (live) setFiles([]); });
        return () => { live = false; };
    }, [pick.faculty, pick.category, pick.department, pick.year, pick.track, ready, stype]);

    const openFile = async (id: number) => {
        setErr('');
        if (!session) { setErr(t('sch.err_open_signin')); return; }
        try { window.open(await fileUrl(id), '_blank', 'noopener'); } catch (ex) { setErr(humanErr(ex, t('sch.err_open'))); }
    };

    const save = async () => {
        setBusy(true); setErr(''); setMsg('');
        try {
            await saveCohort({ faculty: pick.faculty, category: pick.category, department: pick.department, year: Number(pick.year), track: pick.track || null });
            setMsg(t('sch.saved'));
        } catch (ex) { setErr(humanErr(ex, t('sch.err_save'))); } finally { setBusy(false); }
    };
    const download = () => {
        if (!rows || rows.length === 0) return;
        const ics = buildIcs(rows, `Schedule ${cohortTitle(pick)}`);
        const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = 'azu-schedule.ics'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setMsg(t('sch.downloaded'));
    };

    const typed = (rows || []).filter((r) => r.sched_type === stype);
    const byDay = DAY_ORDER.map((d) => ({ d, items: typed.filter((r) => r.day === d) })).filter((x) => x.items.length);
    const examDates = [...new Set(typed.map((r) => r.exam_date || ''))].filter(Boolean).sort();

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('sched.crumb') }]} />
        <div className="azu-kicker">{t('sched.kicker')}</div>
        <h1 className="azu-title">{t('sch.title')}</h1>
        <p className="azu-lead" dir="auto">{t('sch.lead')}</p>
        <div className="azu-admin-card" dir="auto">
            <CohortPicker value={pick} onChange={setPick} />
        </div>
        {cal.length > 0 && <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{L('Academic calendar', 'التقويم الأكاديمي')}</h3>
            <div className="azu-sched">
                {cal.map((c) => <div key={c.id} className="azu-sched-slot">
                    <span className="azu-sched-time" dir="ltr">{c.starts_on}{c.ends_on ? ` → ${c.ends_on}` : ''}</span>
                    <span className="azu-sched-course">{pickLang(c.title_en, c.title_ar)}{c.is_approximate ? <small> ({L('approximate', 'تقريبي')})</small> : null}{(pickLang(c.note_en || '', c.note_ar) || '') ? <small> · {pickLang(c.note_en || '', c.note_ar)}</small> : null}</span>
                </div>)}
            </div>
        </div>}
        {ready && rows !== null && <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{cohortTitle(pick)}</h3>
            <div className="azu-lab-tabs" role="tablist" dir="auto">
                {(['lecture', 'exam'] as SchedType[]).map((t) => <button key={t} type="button" role="tab" aria-selected={stype === t} className={`azu-admin-tab${stype === t ? ' is-on' : ''}`} onClick={() => setStype(t)}>{schedName(t)}</button>)}
            </div>
            {files.length > 0 && <div className="azu-sched-files">
                {files.map((f) => <button key={f.id} type="button" className="azu-btn azu-btn-outline" onClick={() => openFile(f.id)}>{t('sch.open_file', { t: f.title })}</button>)}
            </div>}
            {typed.length === 0 && files.length === 0 ? <p className="azu-sched-empty">{t('sch.empty')}</p> : stype === 'lecture' ? <div className="azu-sched">
                {byDay.map(({ d, items }) => <div key={d} className="azu-sched-day">
                    <div className="azu-sched-dayname">{dayName(d)}</div>
                    {items.map((s) => <div key={s.id} className="azu-sched-slot">
                        <span className="azu-sched-time" dir="ltr">{fmtTime(s.start_time)} - {fmtTime(s.end_time)}</span>
                        <span className="azu-sched-course">{s.course}<small> {kindName(s.kind)}{s.room ? ` · ${s.room}` : ''}{s.instructor ? ` · ${s.instructor}` : ''}</small></span>
                    </div>)}
                </div>)}
            </div> : <div className="azu-sched">
                {examDates.map((d) => <div key={d} className="azu-sched-day">
                    <div className="azu-sched-dayname">{dayName(isoDay(d))} <bdi dir="ltr">{d}</bdi></div>
                    {typed.filter((r) => r.exam_date === d).map((s) => <div key={s.id} className="azu-sched-slot">
                        <span className="azu-sched-time" dir="ltr">{fmtTime(s.start_time)} - {fmtTime(s.end_time)}</span>
                        <span className="azu-sched-course">{s.course}<small>{s.room ? ` · ${s.room}` : ''}</small></span>
                    </div>)}
                </div>)}
            </div>}
            <div className="azu-sched-actions">
                {session
                    ? <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={save}>{t('sch.save')}</button>
                    : <Link to="/signin" className="azu-btn azu-btn-outline">{t('sch.save_signin')}</Link>}
                <button type="button" className="azu-btn azu-btn-outline" disabled={rows.length === 0} onClick={download}>
                    <Icon name="clock" size={16} /> {t('sch.download')}
                </button>
            </div>
            {msg && <p className="azu-sched-ok" role="status">{msg}</p>}
            {err && <p className="azu-admin-err" role="alert">{err}</p>}
        </div>}
    </section>;
}

const TIME_OPTS: string[] = [];
for (let h = 7; h <= 22; h++) for (const m of [0, 15, 30, 45]) if (h < 22 || m === 0) TIME_OPTS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_SCHED_FILE = 10 * 1024 * 1024;

/* Admin tab: upload a schedule file (PDF or image) and/or enter rows, for cohorts the admin manages.
   Two kinds: lecture schedule (weekly) and exam schedule (dated). */
export function ScheduleAdmin({ canEdit }: { canEdit: (f: string, d: string, y: number) => boolean }) {
    const [pick, setPick] = React.useState(blank);
    const [stype, setStype] = React.useState<SchedType>('lecture');
    const [rows, setRows] = React.useState<SlotRow[]>([]);
    const [files, setFiles] = React.useState<FileRow[]>([]);
    const [day, setDay] = React.useState('6');
    const [date, setDate] = React.useState('');
    const [start, setStart] = React.useState('');
    const [end, setEnd] = React.useState('');
    const [course, setCourse] = React.useState('');
    const [kind, setKind] = React.useState<'lecture' | 'section' | 'lab'>('lecture');
    const [room, setRoom] = React.useState('');
    const [inst, setInst] = React.useState('');
    const [file, setFile] = React.useState<File | null>(null);
    const [label, setLabel] = React.useState('');
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [showAdd, setShowAdd] = React.useState(false);
    const fileRef = React.useRef<HTMLInputElement>(null);
    const ready = !!(pick.faculty && pick.department && pick.year);
    const cohort = { faculty: pick.faculty, category: pick.category, department: pick.department, year: Number(pick.year) };

    const reload = React.useCallback(() => {
        if (!ready) { setRows([]); setFiles([]); return; }
        const c = { faculty: pick.faculty, category: pick.category, department: pick.department, year: Number(pick.year) };
        loadSchedule(c).then(setRows).catch(() => setErr('Could not load the schedule.'));
        loadScheduleFiles(c, stype, '').then(setFiles).catch(() => setFiles([]));
    }, [pick.faculty, pick.category, pick.department, pick.year, ready, stype]);
    React.useEffect(reload, [reload]);

    const upload = async () => {
        setErr(''); setOk('');
        if (!label.trim()) { setErr(L('Give the schedule a name first — this is the name students will see.', 'سمّي الجدول الأول — ده الاسم اللي الطلبة هيشوفوه.')); return; }
        if (!file) { setErr('Choose the schedule file (PDF or image).'); return; }
        if (!/\.(pdf|jpe?g|png|webp)$/i.test(file.name) && !/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) { setErr('The file must be a PDF or an image (JPG, PNG, WEBP).'); return; }
        if (file.size > MAX_SCHED_FILE) { setErr('The file is larger than 10 MB.'); return; }
        setBusy(true);
        try {
            await uploadScheduleFile(cohort, stype, pick.track, label.trim(), file);
            setOk('The schedule was uploaded and will be shown to students.'); setFile(null); setLabel(''); if (fileRef.current) fileRef.current.value = ''; reload();
        } catch (ex) { setErr(humanErr(ex, 'Could not upload.')); } finally { setBusy(false); }
    };
    const [confirmDel, setConfirmDel] = React.useState('');
    const delFile = async (id: number) => {
        setErr(''); setOk(''); setConfirmDel('');
        try { await deleteFile(id); setFiles(files.filter((f) => f.id !== id)); } catch (ex) { setErr(humanErr(ex, 'Could not delete.')); }
    };
    const add = async () => {
        setErr(''); setOk('');
        if (!course.trim()) { setErr('Enter the course name.'); return; }
        if (stype === 'exam' && !date) { setErr('Choose the exam date.'); return; }
        if (!TIME_RE.test(start) || !TIME_RE.test(end)) { setErr('Choose the start and end times.'); return; }
        if (end <= start) { setErr('The end time must be after the start time.'); return; }
        setBusy(true);
        try {
            await addSlot({
                ...cohort, track: pick.track || null, day: stype === 'exam' ? isoDay(date) : Number(day), start_time: start, end_time: end,
                course: course.trim(), kind: stype === 'exam' ? 'lecture' : kind, room: room.trim() || null, instructor: stype === 'exam' ? null : (inst.trim() || null),
                sched_type: stype, exam_date: stype === 'exam' ? date : null,
            });
            setOk('Added.'); setCourse(''); setRoom(''); setInst(''); reload();
        } catch (ex) { setErr(humanErr(ex, 'Could not add.')); } finally { setBusy(false); }
    };
    const del = async (id: number) => {
        setErr(''); setOk(''); setConfirmDel('');
        try { await deleteSlot(id); setRows(rows.filter((r) => r.id !== id)); } catch (ex) { setErr(humanErr(ex, 'Could not delete.')); }
    };
    const typed = rows.filter((r) => r.sched_type === stype);

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{L('Upload schedule', 'رفع الجدول')}</h3>
        <p className="azu-admin-note">{L('Choose the batch within your permissions and the schedule type, and upload a file (PDF or image) and/or add the sessions one by one. The exam schedule stays empty until it is uploaded, then it shows for every student in the batch. If the batch has tracks and you do not choose one, the schedule shows for all tracks.', 'اختار الدفعة اللي في نطاق صلاحيتك ونوع الجدول، وارفع ملف (PDF أو صورة) و/أو ضيف المحاضرات واحدة واحدة. جدول الامتحانات بيفضل فاضي لحد ما يترفع، وبعدها بيظهر لكل طالب في الدفعة. لو الدفعة فيها مسارات ومشترتش، الجدول بيظهر لكل المسارات.')}</p>
        <CohortPicker value={pick} onChange={setPick} yearFilter={canEdit} />
        <div className="azu-lab-tabs" role="tablist">
            {(['lecture', 'exam'] as SchedType[]).map((t) => <button key={t} type="button" role="tab" aria-selected={stype === t} className={`azu-admin-tab${stype === t ? ' is-on' : ''}`} onClick={() => setStype(t)}>{schedName(t)}</button>)}
        </div>
        {ready && <>
            <div className="azu-minihead">Upload file: {SCHED_AR[stype]}</div>
            <div className="azu-admin-grid">
                <label className="azu-field">File (PDF or image, up to 10 MB)
                    <input ref={fileRef} className="azu-input" type="file" accept=".pdf,image/jpeg,image/png,image/webp,.heic,.heif" onChange={async (e) => {
                        const picked = e.target.files?.[0] ?? null;
                        let f = picked;
                        if (picked && isHeic(picked)) {
                            try { f = await toDisplayable(picked); }
                            catch { setFile(null); setErr(pickLang(HEIC_FAIL_EN, HEIC_FAIL_AR)); return; }
                        }
                        setFile(f);
                        if (f && !label.trim()) setLabel(f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 80));
                    }} />
                </label>
                <label className="azu-field">{L('Title (required)', 'العنوان (إجباري)')}<input className="azu-input" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} /></label>
                    {!!label.trim() && files.some((f) => f.title.trim().toLowerCase() === label.trim().toLowerCase()) && <p className="azu-admin-note" role="status">{L('A file with this name is already uploaded here — make sure this is not a duplicate.', 'في ملف بنفس الاسم مرفوع هنا — أكّد إن ده مش مكرر.')}</p>}
            </div>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy || !label.trim() || !file} onClick={upload}>{L('Upload schedule', 'رفع الجدول')}</button></p>
            {files.length > 0 && <div className="azu-sched">
                {files.map((f) => <div key={f.id} className="azu-sched-slot">
                    <span className="azu-sched-course">{f.title}<small> {f.course_code.includes(':') ? `· ${f.course_code.split(':')[1]}` : ''}</small></span>
                    {confirmDel === `f${f.id}` ? <><button type="button" className="azu-btn azu-btn-danger azu-sched-del" onClick={() => delFile(f.id)}>{L('Confirm delete', 'تأكيد المسح')}</button> <button type="button" className="azu-btn azu-btn-outline azu-sched-del" onClick={() => setConfirmDel('')}>{L('Cancel', 'إلغاء')}</button></> : <button type="button" className="azu-btn azu-btn-outline azu-sched-del" onClick={() => setConfirmDel(`f${f.id}`)}>حذف</button>}
                </div>)}
            </div>}

            <p><button type="button" className="azu-btn azu-btn-outline" aria-expanded={showAdd} onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Hide manual session form' : 'Add a session manually'}</button></p>
            {showAdd && <>
            <div className="azu-admin-grid">
                {stype === 'lecture'
                    ? <Field label="Day" value={day} onChange={setDay}>{DAY_ORDER.map((d) => <option key={d} value={d}>{DAY_AR[d]}</option>)}</Field>
                    : <label className="azu-field">{L('Exam date', 'تاريخ الامتحان')}<input className="azu-input azu-input-num" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>}
                {stype === 'lecture' && <Field label="Type" value={kind} onChange={(x) => setKind(x as 'lecture' | 'section' | 'lab')}>
                    {Object.entries(KIND_AR).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Field>}
                <Field label={L('From', 'من')} value={start} onChange={setStart}><option value="">{L('Choose time…', 'اختار الوقت…')}</option>{TIME_OPTS.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
                <Field label={L('To', 'إلى')} value={end} onChange={setEnd}><option value="">Choose time…</option>{TIME_OPTS.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
                <label className="azu-field">{L('Course', 'المقرر')}<input className="azu-input" maxLength={120} value={course} onChange={(e) => setCourse(e.target.value)} /></label>
                <label className="azu-field">{L('Room (optional)', 'القاعة (اختياري)')}<input className="azu-input" maxLength={60} value={room} onChange={(e) => setRoom(e.target.value)} /></label>
                {stype === 'lecture' && <label className="azu-field">{L('Instructor (optional)', 'المحاضر (اختياري)')}<input className="azu-input" maxLength={80} value={inst} onChange={(e) => setInst(e.target.value)} /></label>}
            </div>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={add}>{L('Add', 'إضافة')}</button></p>
            </>}
            {err && <p className="azu-admin-err" role="alert">{err}</p>}
            {ok && <p className="azu-sched-ok" role="status">{ok}</p>}
            <div className="azu-minihead">{L('Current sessions', 'المحاضرات الحالية')}</div>
            {typed.length === 0 ? <p className="azu-sched-empty">{EMPTY_TEXT}</p> : <div className="azu-sched">
                {typed.map((s) => <div key={s.id} className="azu-sched-slot">
                    <span className="azu-sched-time">{stype === 'exam' ? <bdi dir="ltr">{s.exam_date}</bdi> : DAY_AR[s.day]} <bdi dir="ltr">{fmtTime(s.start_time)}-{fmtTime(s.end_time)}</bdi></span>
                    <span className="azu-sched-course">{s.course}<small> {stype === 'lecture' ? KIND_AR[s.kind] : ''}{s.track ? ` · ${s.track}` : ''}{s.room ? ` · ${s.room}` : ''}</small></span>
                    {confirmDel === `s${s.id}` ? <><button type="button" className="azu-btn azu-btn-danger azu-sched-del" onClick={() => del(s.id)}>{L('Confirm delete', 'تأكيد المسح')}</button> <button type="button" className="azu-btn azu-btn-outline azu-sched-del" onClick={() => setConfirmDel('')}>Cancel</button></> : <button type="button" className="azu-btn azu-btn-outline azu-sched-del" onClick={() => setConfirmDel(`s${s.id}`)}>حذف</button>}
                </div>)}
            </div>}
        </>}
        {!ready && err && <p className="azu-admin-err" role="alert">{err}</p>}
    </div>;
}

/* Admin: community links (WhatsApp community, Telegram bot) for one section of a batch.
   Scope is enforced by the database exactly like schedules. Leaving both empty removes the row. */
export function BatchLinksAdmin({ canEdit }: { canEdit: (f: string, d: string, y: number) => boolean }) {
    const [pick, setPick] = React.useState(blank);
    const [wa, setWa] = React.useState('');
    const [tg, setTg] = React.useState('');
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const secs = pick.category === 'basic' && pick.department && pick.year
        ? bylawTracksFor(pick.faculty, pick.department, Number(pick.year)).length : 0;
    const needTrack = secs > 1;
    const ready = !!(pick.faculty && pick.department && pick.year && (!needTrack || pick.track));
    const key = { faculty: pick.faculty, category: pick.category, department: pick.department, year: Number(pick.year), track: needTrack ? pick.track : '' };
    React.useEffect(() => {
        setErr(''); setOk(''); setWa(''); setTg('');
        if (!ready) return;
        let live = true;
        loadBatchLinks(key).then((r) => { if (live) { setWa(r?.whatsapp_url ?? ''); setTg(r?.telegram_url ?? ''); } }).catch(() => { if (live) setErr(L('Could not load the links.', 'مش قادرين نحمل اللينكات. جرّب تاني.')); });
        return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pick.faculty, pick.category, pick.department, pick.year, pick.track, ready]);
    const save = async () => {
        setErr(''); setOk('');
        const w = extractUrl(wa), g = extractUrl(tg);
        const problems = [checkWhatsapp(w), checkTelegram(g)].filter(Boolean);
        if (problems.length) { setErr(problems.join(' ')); return; }
        setWa(w); setTg(g); setBusy(true);
        try { await saveBatchLinks(key, { whatsapp_url: w, telegram_url: g }); setOk(w || g ? 'Saved.' : 'Links cleared.'); }
        catch (ex) { setErr(humanErr(ex, 'Could not save.')); } finally { setBusy(false); }
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{L('Batch community links', 'روابط مجتمع الدفعة')}</h3>
        <p className="azu-admin-note">{L('Choose the batch and track within your permissions, and paste the WhatsApp community link and the Telegram bot link. The icon shows to students only if the link exists. Leave both fields empty to clear the links.', 'اختار الدفعة والمسار اللي في نطاق صلاحيتك، والصق لينك مجتمع واتساب ولينك بوت تليجرام. الأيقونة بتظهر للطلبة بس لو اللينك موجود. سيب الحقلين فاضيين عشان تمسح اللينكات.')}</p>
        <CohortPicker value={pick} onChange={setPick} yearFilter={canEdit} />
        {ready && <>
            <div className="azu-admin-grid">
                <label className="azu-field">{L('WhatsApp community link', 'لينك مجتمع واتساب')}<input className="azu-input" dir="ltr" inputMode="url" maxLength={300} placeholder="https://chat.whatsapp.com/..." value={wa} onChange={(e) => setWa(e.target.value)} /></label>
                <label className="azu-field">{L('Telegram bot link', 'لينك بوت تليجرام')}<input className="azu-input" dir="ltr" inputMode="url" maxLength={300} placeholder="https://t.me/..." value={tg} onChange={(e) => setTg(e.target.value)} /></label>
            </div>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={save}>{L('Save', 'حفظ')}</button></p>
            {err && <p className="azu-admin-err" role="alert">{err}</p>}
            {ok && <p className="azu-sched-ok" role="status">{ok}</p>}
        </>}
    </div>;
}
