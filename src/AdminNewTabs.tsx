/* Admin panels for the two new tabs: the activities queue with its join
   requests, and the graduates queue with its contact inbox. The database owns
   every rule; these panels only send the call and show the answer. */
import React from 'react';
import { pickLang } from './labels';
import { useLang } from './i18n';
import { FACULTIES } from './data';
import { useAuth } from './auth';
import { rest } from './api';
import {
    COMMITTEES, activitySave, activityStatus, activityReorder, joinList, joinDecide,
    alumniReview, contactList, contactDecide, newTabError, activityStatusText, joinStatusText,
    contactStatusText, committeeLabel, fmtDateTime, fmtDate, PURPOSE_LABELS,
    type Activity, type ActivityStatus, type JoinRow, type ContactRow, type JoinMode,
} from './newtabs';

const L = pickLang;
const facultyLabel = (id: string | null | undefined) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? pickLang(f.en, f.ar) : (id || '');
};


const blank = {
    id: '', committee: 'scientific', title_en: '', title_ar: '', summary_en: '', summary_ar: '',
    body_en: '', body_ar: '', starts_at: '', ends_at: '', place: '', seats: '', join_mode: 'none' as JoinMode,
    join_url: '', all_day: false, is_online: false, meeting_url: '', contact_name: '', contact_email: '',
    is_shared: false,
};

const toLocal = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
/* نفس المُنسّق: التاريخ بلغة الواجهة، مش لغة المتصفح. */
const when = (iso: string | null) => fmtDateTime(iso);

export function AdminActivities() {
    useLang();
    const auth = useAuth();
    const isSuper = auth?.user.role === 'admin';
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [rows, setRows] = React.useState<Activity[] | null>(null);
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [busy, setBusy] = React.useState('');
    const [form, setForm] = React.useState({ ...blank });
    const [openForm, setOpenForm] = React.useState(false);
    const [note, setNote] = React.useState('');
    const [reqFor, setReqFor] = React.useState<number | null>(null);
    const [reqs, setReqs] = React.useState<JoinRow[] | null>(null);

    const load = React.useCallback(async (f: string) => {
        setRows(null); setErr('');
        try {
            const r = await rest(`/activities?select=id,faculty,committee,title_en,title_ar,summary_en,summary_ar,body_en,body_ar,starts_at,ends_at,all_day,place,is_online,meeting_url,seats,join_mode,join_url,contact_name,contact_email,status,review_note,sort_order,owner_id,created_at&faculty=eq.${f}&deleted_at=is.null&order=committee.asc,sort_order.asc&limit=200`);
            const j = await r.json() as Activity[];
            setRows(Array.isArray(j) ? j : []);
        } catch (e) { setErr(newTabError(e)); }
    }, []);

    React.useEffect(() => { if (auth) load(fac); }, [auth?.user.id, fac, load]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await load(fac); if (reqFor) await openReqs(reqFor); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const openReqs = async (id: number) => {
        setReqFor(id); setReqs(null);
        try { setReqs(await joinList(id)); } catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); setReqs([]); }
    };

    const edit = (a: Activity) => {
        setForm({
            id: String(a.id), committee: a.committee, title_en: a.title_en, title_ar: a.title_ar || '',
            summary_en: a.summary_en || '', summary_ar: a.summary_ar || '', body_en: a.body_en || '', body_ar: a.body_ar || '',
            starts_at: toLocal(a.starts_at), ends_at: toLocal(a.ends_at), place: a.place || '',
            seats: a.seats === null ? '' : String(a.seats), join_mode: a.join_mode, join_url: a.join_url || '',
            all_day: a.all_day, is_online: a.is_online, meeting_url: a.meeting_url || '',
            contact_name: a.contact_name || '', contact_email: a.contact_email || '',
            is_shared: a.is_shared,
        });
        setOpenForm(true); setMsg(null);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload: Record<string, unknown> = {
            id: form.id ? Number(form.id) : null,
            faculty: fac, committee: form.committee,
            title_en: form.title_en.trim(), title_ar: form.title_ar.trim() || null,
            summary_en: form.summary_en.trim() || null, summary_ar: form.summary_ar.trim() || null,
            body_en: form.body_en.trim() || null, body_ar: form.body_ar.trim() || null,
            starts_at: form.starts_at || null, ends_at: form.ends_at || null,
            place: form.place.trim() || null, seats: form.seats ? Number(form.seats) : null,
            join_mode: form.join_mode, join_url: form.join_url.trim() || null,
            all_day: form.all_day, is_online: form.is_online, meeting_url: form.meeting_url.trim() || null,
            contact_name: form.contact_name.trim() || null, contact_email: form.contact_email.trim() || null,
            is_shared: form.is_shared,
        };
        act('save', async () => {
            const r = await activitySave(payload);
            setForm({ ...blank, committee: form.committee });
            setOpenForm(false);
            return r;
        }, L('Activity saved as a draft.', 'النشاط اتحفظ كمسودة.'));
    };

    const move = (a: Activity, dir: -1 | 1) => {
        const list = (rows || []).filter((x) => x.committee === a.committee && x.status === a.status).map((x) => x.id);
        const i = list.indexOf(a.id); const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        return act(`mv${a.id}`, () => activityReorder(fac, a.committee, list), L('Order saved.', 'الترتيب اتحفظ.'));
    };

    const decide = (a: Activity, status: ActivityStatus) => {
        const needsNote = status === 'rejected';
        if (needsNote && !note.trim()) { setMsg({ kind: 'err', text: L('Write the reason for rejecting first.', 'اكتب سبب الرفض الأول.') }); return; }
        return act(`st${a.id}`, () => activityStatus(a.id, status, needsNote ? note : undefined), L('Status updated.', 'الحالة اتحدثت.'));
    };

    return <div className="azu-comm-admin">
        <h3 className="azu-admin-h">{L('Student activities', 'الأنشطة الطلابية')}</h3>
        <p className="azu-admin-note">{L(
            'You write an activity, send it for review, and it shows to students after it is published. Seats and the join mode decide whether students can ask to join.',
            'بتكتب النشاط، وتبعته للمراجعة، وبيظهر للطلبة بعد النشر. المقاعد وطريقة الانضمام هما اللي بيحددوا إذا كان الطالب يقدر يطلب الانضمام.',
        )}</p>

        {isSuper && <label className="azu-field">{L('Faculty', 'الكلية')}
            <select className="azu-input" value={fac} onChange={(e) => setFac(e.target.value)}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{facultyLabel(f.id)}</option>)}
            </select>
        </label>}
        {!isSuper && <p className="azu-admin-note"><b>{facultyLabel(fac)}</b></p>}

        {msg && (msg.kind === 'ok' ? <p className="azu-admin-note" role="status">{msg.text}</p> : <p className="azu-admin-err" role="alert">{msg.text}</p>)}
        {err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('This panel is for the faculty supervisor', 'اللوحة دي لمشرف الكلية')}</h3>
            <p className="azu-comm-p">{err}</p>
        </div>}

        {!err && <>
            <button type="button" className="azu-cbtn primary" onClick={() => { setForm({ ...blank }); setOpenForm(!openForm); }}>
                {openForm ? L('Close the form', 'اقفل الفورم') : L('Add an activity', 'أضف نشاط')}
            </button>

            {openForm && <form className="azu-comm-form" onSubmit={submit}>
                <h4 className="azu-comm-formh">{form.id ? L('Edit activity', 'تعديل نشاط') : L('New activity', 'نشاط جديد')}</h4>
                <div className="azu-comm-formgrid">
                    <label className="azu-field">{L('Committee', 'اللجنة')}
                        <select className="azu-input" value={form.committee} onChange={(e) => setForm({ ...form, committee: e.target.value })}>
                            {COMMITTEES.map((c) => <option key={c.id} value={c.id}>{L(c.en, c.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Title (English)', 'العنوان (إنجليزي)')}<input className="azu-input" dir="ltr" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} required maxLength={140} /></label>
                    <label className="azu-field">{L('Title (Arabic)', 'العنوان (عربي)')}<input className="azu-input" value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} maxLength={140} /></label>
                    <label className="azu-field">{L('Starts', 'يبدأ')}<input className="azu-input" dir="ltr" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
                    <label className="azu-field">{L('Ends (optional)', 'ينتهي (اختياري)')}<input className="azu-input" dir="ltr" type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></label>
                    <label className="azu-field">{L('Place', 'المكان')}<input className="azu-input" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} maxLength={120} /></label>
                    <label className="azu-field">{L('Seats (empty = open)', 'المقاعد (فاضي = مفتوح)')}<input className="azu-input" dir="ltr" inputMode="numeric" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value.replace(/[^0-9]/g, '') })} maxLength={4} /></label>
                    <label className="azu-field">{L('Joining', 'طريقة الانضمام')}
                        <select className="azu-input" value={form.join_mode} onChange={(e) => setForm({ ...form, join_mode: e.target.value as JoinMode })}>
                            <option value="none">{L('No joining', 'بدون انضمام')}</option>
                            <option value="request">{L('Students ask to join', 'الطلبة تطلب الانضمام')}</option>
                            <option value="link">{L('A group link', 'لينك جروب')}</option>
                        </select>
                    </label>
                    {form.join_mode === 'link' && <label className="azu-field">{L('Group link', 'لينك الجروب')}<input className="azu-input" dir="ltr" value={form.join_url} onChange={(e) => setForm({ ...form, join_url: e.target.value })} maxLength={300} /></label>}
                    <label className="azu-field">{L('Contact name', 'اسم المسؤول')}<input className="azu-input" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('Contact email', 'إيميل المسؤول')}<input className="azu-input" dir="ltr" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} maxLength={120} /></label>
                </div>
                <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={form.is_shared} onChange={(e) => setForm({ ...form, is_shared: e.target.checked })} />
                    <span>{L('A shared activity: it shows to students of every faculty (joint events only).',
                        'نشاط مشترك: بيظهر لطلبة كل الكليات (للفعاليات المشتركة بس).')}</span>
                </label>
                <label className="azu-field">{L('Summary (English, at least 20 characters)', 'الملخص (إنجليزي، ٢٠ حرف على الأقل)')}
                    <textarea className="azu-input" dir="ltr" rows={2} value={form.summary_en} onChange={(e) => setForm({ ...form, summary_en: e.target.value })} maxLength={400} />
                </label>
                <label className="azu-field">{L('Summary (Arabic)', 'الملخص (عربي)')}
                    <textarea className="azu-input" rows={2} value={form.summary_ar} onChange={(e) => setForm({ ...form, summary_ar: e.target.value })} maxLength={400} />
                </label>
                <button type="submit" className="azu-cbtn primary" disabled={busy === 'save' || !form.title_en.trim()}>
                    {busy === 'save' ? L('Saving…', 'بيحفظ…') : L('Save as draft', 'احفظ كمسودة')}
                </button>
                <p className="azu-comm-fine">{L('A published activity needs a start time, a place and a summary of 20 characters or more.',
                    'النشاط المنشور محتاج وقت بداية ومكان وملخص ٢٠ حرف أو أكتر.')}</p>
            </form>}

            <label className="azu-field">{L('Reason for rejecting (used when you reject)', 'سبب الرفض (بيتسخدم وقت الرفض)')}
                <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </label>

            {rows === null && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}
            {rows !== null && rows.length === 0 && <div className="azu-comm-card is-quiet">
                <h3 className="azu-comm-h">{L('No activities in this faculty yet', 'لسه مفيش أنشطة في الكلية دي')}</h3>
                <p className="azu-comm-p">{L('Add the first one above. Students see nothing until it is published.',
                    'ضيف أول نشاط فوق. الطلبة مش بيشوفوا حاجة لحد النشر.')}</p>
            </div>}

            {rows !== null && COMMITTEES.map((c) => {
                const list = rows.filter((r) => r.committee === c.id);
                if (!list.length) return null;
                return <div key={c.id} className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L(c.en, c.ar)}</h4>
                    {list.map((a, i) => <div key={a.id} className="azu-comm-row">
                        <div className="azu-comm-rowhead">
                            <span className="azu-comm-label sm">{L(a.title_en, a.title_ar || a.title_en)}</span>
                            <span className={`azu-comm-pill is-${a.status === 'published' ? 'open' : a.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(a.status)}</span>
                            {a.is_shared && <span className="azu-comm-pill is-paused">{L('Shared', 'مشترك')}</span>}
                            {a.starts_at && <span className="azu-comm-count azu-date">{when(a.starts_at)}</span>}
                        </div>
                        {a.review_note && <p className="azu-comm-fine">{L('Review note', 'ملاحظة المراجعة')}: {a.review_note}</p>}
                        <div className="azu-comm-rowacts">
                            <button type="button" className="azu-cbtn sm" onClick={() => edit(a)}>{L('Edit', 'تعديل')}</button>
                            {(a.status === 'draft' || a.status === 'rejected') && <button type="button" className="azu-cbtn sm" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'pending')}>{L('Send for review', 'ابعت للمراجعة')}</button>}
                            {(a.status === 'pending' || a.status === 'draft') && <button type="button" className="azu-cbtn sm primary" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'published')}>{L('Publish', 'انشر')}</button>}
                            {a.status === 'pending' && <button type="button" className="azu-cbtn sm danger" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'rejected')}>{L('Reject', 'ارفض')}</button>}
                            {a.status === 'published' && <button type="button" className="azu-cbtn sm" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'archived')}>{L('Archive', 'أرشف')}</button>}
                            {a.join_mode === 'request' && <button type="button" className="azu-cbtn sm" onClick={() => openReqs(a.id)}>{L('Join requests', 'طلبات الانضمام')}</button>}
                            {i > 0 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move up', 'حرّك لفوق')} disabled={busy === `mv${a.id}`} onClick={() => move(a, -1)}>↑</button>}
                            {i < list.length - 1 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move down', 'حرّك لتحت')} disabled={busy === `mv${a.id}`} onClick={() => move(a, 1)}>↓</button>}
                        </div>
                        {reqFor === a.id && <div className="azu-comm-inline" style={{ display: 'block' }}>
                            <h4 className="azu-comm-formh">{L('Join requests', 'طلبات الانضمام')}</h4>
                            {reqs === null && <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>}
                            {reqs && reqs.length === 0 && <p className="azu-admin-note">{L('No requests yet.', 'لسه مفيش طلبات.')}</p>}
                            {reqs && reqs.map((r) => <div key={r.id} className="azu-comm-row">
                                <div className="azu-comm-rowhead">
                                    <span className="azu-comm-label sm">{r.full_name || r.email || r.profile_id}</span>
                                    <span className={`azu-comm-pill is-${r.status === 'approved' ? 'open' : r.status === 'pending' ? 'paused' : 'full'}`}>{joinStatusText(r.status)}</span>
                                    {r.year && <span className="azu-comm-count" dir="ltr">{L('Year', 'سنة')} {r.year}</span>}
                                </div>
                                {r.note && <p className="azu-comm-fine">{r.note}</p>}
                                {r.status === 'pending' && <div className="azu-comm-rowacts">
                                    <button type="button" className="azu-cbtn sm primary" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'approved'), L('Approved.', 'اتقبل.'))}>{L('Approve', 'اقبل')}</button>
                                    <button type="button" className="azu-cbtn sm" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'waitlisted'), L('Moved to the waiting list.', 'اتحول لقايمة الانتظار.'))}>{L('Waiting list', 'قايمة انتظار')}</button>
                                    <button type="button" className="azu-cbtn sm danger" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'rejected'), L('Rejected.', 'اترفض.'))}>{L('Reject', 'ارفض')}</button>
                                </div>}
                            </div>)}
                        </div>}
                    </div>)}
                </div>;
            })}
        </>}
    </div>;
}

interface AlumniAdminRow {
    id: number; full_name: string; faculty: string; department: string | null; grad_year: number | null;
    job_title: string | null; employer: string | null; email: string; status: ActivityStatus;
    review_note: string | null; created_at: string;
}

export function AdminAlumni() {
    useLang();
    const auth = useAuth();
    const isSuper = auth?.user.role === 'admin';
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [rows, setRows] = React.useState<AlumniAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [busy, setBusy] = React.useState('');
    const [note, setNote] = React.useState('');
    const [inboxFor, setInboxFor] = React.useState<number | null>(null);
    const [inbox, setInbox] = React.useState<ContactRow[] | null>(null);

    const load = React.useCallback(async (f: string) => {
        setRows(null); setErr('');
        try {
            const r = await rest(`/alumni_profiles?select=id,full_name,faculty,department,grad_year,job_title,employer,email,status,review_note,created_at&faculty=eq.${f}&deleted_at=is.null&order=created_at.desc&limit=200`);
            const j = await r.json() as AlumniAdminRow[];
            setRows(Array.isArray(j) ? j : []);
        } catch (e) { setErr(newTabError(e)); }
    }, []);

    React.useEffect(() => { if (auth) load(fac); }, [auth?.user.id, fac, load]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await load(fac); if (inboxFor) await openInbox(inboxFor); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const openInbox = async (id: number) => {
        setInboxFor(id); setInbox(null);
        try { setInbox(await contactList(id)); } catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); setInbox([]); }
    };

    const decide = (row: AlumniAdminRow, status: ActivityStatus) => {
        if (status === 'rejected' && !note.trim()) { setMsg({ kind: 'err', text: L('Write the reason for rejecting first.', 'اكتب سبب الرفض الأول.') }); return; }
        return act(`r${row.id}`, () => alumniReview(row.id, status, status === 'rejected' ? note : undefined), L('Profile updated.', 'الملف اتحدث.'));
    };

    const groups: { key: string; en: string; ar: string; list: AlumniAdminRow[] }[] = [
        { key: 'pending', en: 'Waiting for review', ar: 'مستنيين المراجعة', list: (rows || []).filter((r) => r.status === 'pending' || r.status === 'draft') },
        { key: 'published', en: 'Published', ar: 'منشورين', list: (rows || []).filter((r) => r.status === 'published') },
        { key: 'rejected', en: 'Rejected or archived', ar: 'مرفوضين أو مؤرشفين', list: (rows || []).filter((r) => r.status === 'rejected' || r.status === 'archived') },
    ];

    return <div className="azu-comm-admin">
        <h3 className="azu-admin-h">{L('Graduates', 'الخريجين')}</h3>
        <p className="azu-admin-note">{L(
            'A graduate registers with their own email and confirms it. The profile shows to students only after you publish it, and only the fields they allowed.',
            'الخريج بيسجّل بإيميله وأكّده. الملف بيظهر للطلبة بعد ما تنشره، وبيظهر بس الحقول اللي سمح بيها.',
        )}</p>

        {isSuper && <label className="azu-field">{L('Faculty', 'الكلية')}
            <select className="azu-input" value={fac} onChange={(e) => setFac(e.target.value)}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{facultyLabel(f.id)}</option>)}
            </select>
        </label>}
        {!isSuper && <p className="azu-admin-note"><b>{facultyLabel(fac)}</b></p>}

        {msg && (msg.kind === 'ok' ? <p className="azu-admin-note" role="status">{msg.text}</p> : <p className="azu-admin-err" role="alert">{msg.text}</p>)}
        {err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('This panel is for the faculty supervisor', 'اللوحة دي لمشرف الكلية')}</h3>
            <p className="azu-comm-p">{err}</p>
        </div>}

        {!err && <>
            <label className="azu-field">{L('Reason for rejecting (used when you reject)', 'سبب الرفض (بيتسخدم وقت الرفض)')}
                <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </label>

            {rows === null && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}

            {rows !== null && groups.map((g) => <div key={g.key} className="azu-comm-block">
                <h4 className="azu-comm-formh">{L(g.en, g.ar)} ({g.list.length})</h4>
                {g.list.length === 0 && <p className="azu-admin-note">{L('Nothing here.', 'مفيش حاجة هنا.')}</p>}
                {g.list.map((r) => <div key={r.id} className="azu-comm-row">
                    <div className="azu-comm-rowhead">
                        <span className="azu-comm-label sm">{r.full_name}</span>
                        <span className={`azu-comm-pill is-${r.status === 'published' ? 'open' : r.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(r.status)}</span>
                        {r.grad_year && <span className="azu-comm-count" dir="ltr">{r.grad_year}</span>}
                    </div>
                    <ul className="azu-ticks">
                        <li>{r.job_title || L('No job title', 'بدون مسمى')}{r.employer ? ` — ${r.employer}` : ''}</li>
                        <li dir="ltr">{r.email}</li>
                        {r.review_note && <li>{L('Note', 'ملاحظة')}: {r.review_note}</li>}
                    </ul>
                    <div className="azu-comm-rowacts">
                        {(r.status === 'pending' || r.status === 'draft') && <button type="button" className="azu-cbtn sm primary" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'published')}>{L('Publish', 'انشر')}</button>}
                        {(r.status === 'pending' || r.status === 'draft') && <button type="button" className="azu-cbtn sm danger" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'rejected')}>{L('Reject', 'ارفض')}</button>}
                        {r.status === 'published' && <button type="button" className="azu-cbtn sm" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'archived')}>{L('Archive', 'أرشف')}</button>}
                        <button type="button" className="azu-cbtn sm" onClick={() => openInbox(r.id)}>{L('Contact requests', 'طلبات التواصل')}</button>
                    </div>
                    {inboxFor === r.id && <div className="azu-comm-inline" style={{ display: 'block' }}>
                        <h4 className="azu-comm-formh">{L('Contact requests', 'طلبات التواصل')}</h4>
                        {inbox === null && <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>}
                        {inbox && inbox.length === 0 && <p className="azu-admin-note">{L('No requests yet.', 'لسه مفيش طلبات.')}</p>}
                        {inbox && inbox.map((c) => <div key={c.id} className="azu-comm-row">
                            <div className="azu-comm-rowhead">
                                <span className="azu-comm-label sm">{c.full_name || c.email || c.from_profile_id}</span>
                                <span className={`azu-comm-pill is-${c.status === 'approved' ? 'open' : c.status === 'pending' ? 'paused' : 'full'}`}>{contactStatusText(c.status)}</span>
                                <span className="azu-comm-count azu-date">{fmtDate(c.created_at)}</span>
                            </div>
                            <p className="azu-comm-fine">{PURPOSE_LABELS.find((p) => p.id === c.purpose) ? L(PURPOSE_LABELS.find((p) => p.id === c.purpose)!.en, PURPOSE_LABELS.find((p) => p.id === c.purpose)!.ar) : c.purpose}: {c.message}</p>
                            {c.status === 'pending' && <div className="azu-comm-rowacts">
                                <button type="button" className="azu-cbtn sm primary" disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => contactDecide(c.id, 'approved'), L('Approved.', 'اتقبل.'))}>{L('Approve', 'اقبل')}</button>
                                <button type="button" className="azu-cbtn sm danger" disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => contactDecide(c.id, 'declined'), L('Declined.', 'اترفض.'))}>{L('Decline', 'ارفض')}</button>
                            </div>}
                        </div>)}
                    </div>}
                </div>)}
            </div>)}
        </>}
    </div>;
}
