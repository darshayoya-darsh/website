import React from 'react';
import { trackText } from './acadLine';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { FACULTIES, DEPARTMENTS, PROGRAMS, YEAR_NAMES, programsFor } from './data';
import { bylawTracksFor } from './bylaw';
import { humanErr } from './errs';
import { pickLang, cityLabel } from './labels';
import { Icon } from './Icon';
import { dateLoc } from './i18n';
import { fullPath, rpc } from './api';

/* درجة الأستاذ الجامعي: المفتاح بيتحفظ في البروفايل، والعرض بلغة الواجهة. */
const RANK_LABELS: Record<string, [string, string]> = {
    ta: ['Teaching assistant', 'معيد'],
    ra: ['Assistant lecturer', 'مدرس مساعد'],
    lect: ['Lecturer', 'مدرس'],
    aprof: ['Assistant professor', 'أستاذ مساعد'],
    prof: ['Professor', 'أستاذ'],
};
const rankLabel = (k: string) => { const v = RANK_LABELS[k]; return v ? pickLang(v[0], v[1]) : k; };

/* طلب تغيير البيانات الأكاديمية.
   القاعدة: الطالب مش بيعدّل كليته أو قسمه أو سنته أو شعبته بنفسه — القفل في الداتابيز
   (public.profile_save بيرفض التغيير). لو محتاج تصحيح، بيبعت طلب من هنا، ومشرف الكلية
   بيشوفه في لوحة الإدارة ويوافق أو يرفض، والموافقة هي اللي بتعدّل البروفايل فعلاً. */



type ReqRow = {
    id: number;
    req_faculty: string | null;
    req_department: string | null;
    req_year: number | null;
    req_track: string | null;
    note: string | null;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
    decision_note: string | null;
};

export type AdminChangeRow = ReqRow & {
    profile_id: string;
    student_name: string | null;
    student_email: string | null;
    faculty: string | null;
    department: string | null;
    year: number | null;
    track: string | null;
};

const facName = (id?: string | null) => { const f = FACULTIES.find((x) => x.id === id); return f ? `${pickLang(f.en, f.ar)} - ${cityLabel(f.city)}` : (id || '—'); };
const deptName = (id?: string | null) => DEPARTMENTS.find((d) => d.id === id)?.ar || PROGRAMS.find((d) => d.id === id)?.ar || id || '—';
const yearName = (y?: number | null) => (y ? YEAR_NAMES[y] : '—');
const trackTxt = (t?: string | null) => t || '—';

const fmtDate = (iso: string) => {
    try { return new Date(iso).toLocaleString(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
};

const STATUS_TXT: Record<ReqRow['status'], string> = {
    pending: pickLang('Waiting for the faculty', 'في انتظار موافقة الكلية'),
    approved: pickLang('Approved', 'تمت الموافقة'),
    rejected: pickLang('Rejected', 'مرفوض'),
};

/* ---------- صفحة الطالب ---------- */
export function MyAcademicChange() {
    const session = useAuth();
    const u = session?.user;
    const [rows, setRows] = React.useState<ReqRow[] | null>(null);
    const [open, setOpen] = React.useState(false);
    const [faculty, setFaculty] = React.useState(u?.faculty || '');
    const [dept, setDept] = React.useState(u?.department || '');
    const [year, setYear] = React.useState(u?.year ? String(u.year) : '');
    const [track, setTrack] = React.useState(u?.track || '');
    const [note, setNote] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [catMode, setCatMode] = React.useState<'basic' | 'special'>(PROGRAMS.some((x) => x.id === (u?.department || '')) ? 'special' : 'basic');
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');

    const load = React.useCallback(() => {
        fullPath<ReqRow[]>('/rest/v1/profile_change_requests?select=id,req_faculty,req_department,req_year,req_track,note,status,created_at,decision_note&order=created_at.desc&limit=5')
            .then(setRows).catch(() => setRows([]));
    }, []);
    React.useEffect(() => { if (session) load(); }, [session, load]);

    if (!u) return null;
    const pending = (rows || []).find((r) => r.status === 'pending');
    const last = (rows || [])[0];
    const isProg = !!u.department && PROGRAMS.some((x) => x.id === u.department);
    /* BUG-004: النوع كان بيتحسب من القيمة المختارة نفسها، فلما تختار «برنامج مميز»
       بنكتب dept='' فترجع «قسم أساسي» تاني. بقى حالة مستقلة. */
    const category: 'basic' | 'special' = catMode;
    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const options = category === 'special' ? programsFor(faculty) : depts;
    const bylawTracks = category === 'basic' && dept && year ? bylawTracksFor(faculty, dept, Number(year)) : [];

    const changed = (faculty !== (u.faculty || '')) || (dept !== (u.department || '')) || (year !== (u.year ? String(u.year) : '')) || (track !== (u.track || ''));

    const submit = async () => {
        setErr(''); setOk('');
        if (!changed) { setErr(pickLang('Nothing has changed yet.', 'مفيش أي تغيير في البيانات.')); return; }
        if (!faculty || !dept || !year) { setErr(pickLang('Choose the faculty, the department or program, and the year.', 'اختار الكلية والقسم أو البرنامج والسنة.')); return; }
        setBusy(true);
        try {
            await rpc('profile_change_request', {
                p_faculty: faculty !== (u.faculty || '') ? faculty : null,
                p_department: dept !== (u.department || '') ? dept : null,
                p_year: year !== (u.year ? String(u.year) : '') ? Number(year) : null,
                p_track: track !== (u.track || '') ? (track || null) : null,
                p_note: note.trim() || null,
            });
            setOk(pickLang('Your request was sent to the faculty. You will see the answer here.', 'طلبك اتبعت للكلية، والرد هيظهر هنا.'));
            setOpen(false); setNote('');
            load();
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not send the request. Try again.', 'مش قادر أبعت الطلب. جرّب تاني.')));
        } finally { setBusy(false); }
    };

    return <div className="azu-account-block">
        <h3 className="azu-account-h">{pickLang('Changing my academic details', 'تغيير بياناتي الدراسية')}</h3>
        <p className="azu-auth-note" dir="auto">
            {pickLang(
                'Your faculty, department, year and track are locked after you set them. If one of them is wrong, send a request here and your faculty supervisor will review it.',
                'كليتك وقسمك وسنتك وشعبتك مقفولين بعد ما تتسجل. لو فيهم حاجة غلط، ابعت طلب من هنا ومشرف الكلية هيراجعه.',
            )}
        </p>

        {pending && <div className="azu-admin-row" dir="auto">
            <strong>{STATUS_TXT.pending}</strong>
            <span className="azu-admin-row-meta">
                {[
                    pending.req_faculty ? `${pickLang('Faculty', 'الكلية')}: ${facName(pending.req_faculty)}` : '',
                    pending.req_department ? `${pickLang('Department', 'القسم')}: ${deptName(pending.req_department)}` : '',
                    pending.req_year ? `${pickLang('Year', 'السنة')}: ${yearName(pending.req_year)}` : '',
                    pending.req_track ? `${pickLang('Track', 'الشعبة')}: ${trackTxt(pending.req_track)}` : '',
                ].filter(Boolean).join(' · ')}
                {' · '}{fmtDate(pending.created_at)}
            </span>
        </div>}

        {!pending && last && last.status !== 'pending' && <div className="azu-admin-row" dir="auto">
            <strong>{STATUS_TXT[last.status]}</strong>
            <span className="azu-admin-row-meta">
                {[
                    last.req_faculty ? facName(last.req_faculty) : '',
                    last.req_department ? deptName(last.req_department) : '',
                    last.req_year ? yearName(last.req_year) : '',
                ].filter(Boolean).join(' · ')}
                {' · '}{fmtDate(last.created_at)}
                {last.decision_note ? ` · ${last.decision_note}` : ''}
            </span>
        </div>}

        {ok && <div className="azu-admin-ok" role="status">{ok}</div>}
        {err && <div className="azu-auth-err" role="alert">{err}</div>}

        {!pending && !open && session?.user.profRank && <div className="azu-admin-row" dir="auto">
            <span className="azu-admin-row-meta">
                {pickLang('Specialisation', 'التخصص')}: {session.user.profSpecialty || '—'}
                {' · '}{pickLang('Academic rank', 'الدرجة العلمية')}: {rankLabel(session.user.profRank)}
            </span>
        </div>}

        {!pending && !open && <div className="azu-account-actions">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setOpen(true); setOk(''); setErr(''); }}>
                <Icon name="mail" size={15} /> {pickLang('Request a change', 'اطلب تغيير')}
            </button>
        </div>}

        {!pending && open && <>
            <label className="azu-field">{pickLang('Faculty', 'الكلية')}
                <select className="azu-input" value={faculty} onChange={(e) => { setFaculty(e.target.value); setDept(''); setTrack(''); }}>
                    <option value="">{pickLang('Choose…', 'اختار…')}</option>
                    {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} - {cityLabel(f.city)}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Type', 'النوع')}
                <select className="azu-input" value={category} onChange={(e) => { const v = e.target.value as 'basic' | 'special'; setCatMode(v); setDept(''); setTrack(''); }}>
                    <option value="basic">{pickLang('Core department', 'قسم أساسي')}</option>
                    <option value="special">{pickLang('Special programme', 'برنامج مميز')}</option>
                </select>
            </label>
            <label className="azu-field">{category === 'special' ? pickLang('Program', 'البرنامج') : pickLang('Department', 'القسم')}
                <select className="azu-input" value={dept} onChange={(e) => { setDept(e.target.value); setTrack(''); }} disabled={!faculty}>
                    <option value="">{faculty ? pickLang('Choose…', 'اختار…') : pickLang('Choose the faculty first', 'اختار الكلية الأول')}</option>
                    {options.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Academic year', 'السنة الدراسية')}
                <select className="azu-input" value={year} onChange={(e) => { setYear(e.target.value); setTrack(''); }}>
                    <option value="">{pickLang('Choose…', 'اختار…')}</option>
                    {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                </select>
            </label>
            {bylawTracks.length > 0 && <label className="azu-field">{pickLang('Track', 'الشعبة')}
                <select className="azu-input" value={track} onChange={(e) => setTrack(e.target.value)}>
                    <option value="">{pickLang('Choose…', 'اختار…')}</option>
                    {bylawTracks.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
                </select>
            </label>}
            <label className="azu-field">{pickLang('What should change, and why?', 'ايه اللي محتاج يتغيّر وليه؟')}
                <textarea className="azu-input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} dir="auto" />
            </label>
            <div className="azu-account-actions">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy || !changed} onClick={submit}>
                    {busy ? pickLang('One moment…', 'لحظة…') : pickLang('Send the request', 'ابعت الطلب')}
                </button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => { setOpen(false); setErr(''); }}>
                    {pickLang('Cancel', 'إلغاء')}
                </button>
            </div>
            {isProg && <p className="azu-auth-note">{pickLang('Your current program is shown above; changing it needs the faculty to approve.', 'برنامجك الحالي ظاهر فوق، وتغييره محتاج موافقة الكلية.')}</p>}
        </>}
    </div>;
}

/* ---------- لوحة المشرف ---------- */
export function ProfileChangeAdmin() {
    const [rows, setRows] = React.useState<AdminChangeRow[] | null>(null);
    const [busy, setBusy] = React.useState(0);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'pending' | 'all'>('pending');

    const load = React.useCallback(() => {
        rpc<AdminChangeRow[]>('profile_change_list').then(setRows).catch((e) => { setRows([]); setErr(humanErr(e, pickLang('Could not load the requests.', 'مش قادر أجيب الطلبات.'))); });
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const decide = async (id: number, approve: boolean) => {
        setBusy(id); setErr(''); setOk('');
        try {
            await rpc('profile_change_decide', { p_id: id, p_approve: approve });
            setOk(approve ? pickLang('Approved and applied.', 'اتوافق عليه واتطبّق.') : pickLang('Rejected.', 'اترفض.'));
            load();
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not save the decision.', 'مش قادر أحفظ القرار.')));
        } finally { setBusy(0); }
    };

    const list = (rows || []).filter((r) => flt === 'all' || r.status === 'pending');
    const pendingN = (rows || []).filter((r) => r.status === 'pending').length;

    return <>
        <div className="azu-account-actions">
            <button type="button" className={`azu-btn ${flt === 'pending' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('pending')}>
                {pickLang('Waiting', 'في الانتظار')} {pendingN > 0 && <span className="azu-admin-badge">{pendingN}</span>}
            </button>
            <button type="button" className={`azu-btn ${flt === 'all' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('all')}>
                {pickLang('All requests', 'كل الطلبات')}
            </button>
        </div>
        {ok && <div className="azu-admin-ok" role="status">{ok}</div>}
        {err && <div className="azu-admin-err" role="alert">{err}</div>}
        {rows === null && <p dir="auto">{pickLang('Loading…', 'بيحمّل…')}</p>}
        {rows !== null && list.length === 0 && <p dir="auto" className="azu-auth-note">
            {pickLang('No change requests yet.', 'مفيش طلبات تغيير لحد دلوقتي.')}
        </p>}
        {list.map((r) => <div key={r.id} className="azu-admin-row" dir="auto">
            <strong>{r.student_name || r.student_email || r.profile_id}</strong>
            <span className="azu-admin-row-meta">{r.student_email || ''} · {fmtDate(r.created_at)}</span>
            <div className="azu-admin-row-meta">
                {pickLang('From', 'من')}: {facName(r.faculty)} · {deptName(r.department)} · {yearName(r.year)} · {trackText(r.track, deptName(r.department))}
            </div>
            <div className="azu-admin-row-meta">
                {pickLang('To', 'إلى')}: {[
                    r.req_faculty ? facName(r.req_faculty) : '',
                    r.req_department ? deptName(r.req_department) : '',
                    r.req_year ? yearName(r.req_year) : '',
                    r.req_track ? trackText(r.req_track, deptName(r.req_department)) : '',
                ].filter(Boolean).join(' · ') || '—'}
            </div>
            {r.note && <p className="azu-auth-note" dir="auto">{r.note}</p>}
            {r.status === 'pending'
                ? <div className="azu-account-actions">
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy === r.id} onClick={() => decide(r.id, true)}>
                        <Icon name="check" size={15} /> {pickLang('Approve', 'موافقة')}
                    </button>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={busy === r.id} onClick={() => decide(r.id, false)}>
                        {pickLang('Reject', 'رفض')}
                    </button>
                </div>
                : <span className="azu-admin-row-meta">{STATUS_TXT[r.status]}{r.decision_note ? ` · ${r.decision_note}` : ''}</span>}
        </div>)}
    </>;
}
