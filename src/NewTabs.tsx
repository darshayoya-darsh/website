/* Activities and Alumni, student side: the list, the detail, joining, the
   graduates directory, a contact request, and the graduate's own profile.
   Every rule (who may publish, when a request is allowed, what shows) is in the
   database; this file shows what it returns and says plainly when it refuses. */
import React from 'react';
import { pickLang, cityLabel } from './labels';
import { useLang } from './i18n';
import { FACULTIES } from './data';
import { useAuth } from './auth';
import { rest, rpc } from './api';
import {
    COMMITTEES, activityStatusText, joinStatusText, contactStatusText, committeeLabel,
    newTabError, joinRequest, joinCancel, alumniRegister, alumniVerify, contactRequest,
    fmtDateTime, fmtDate,
    PURPOSE_LABELS, type Activity, type AlumniPublic, type MyAlumni, type JoinStatus, type ContactRow,
} from './newtabs';

const L = pickLang;
const facultyLabel = (id: string | null | undefined) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? pickLang(f.en, f.ar) : (id || '');
};


function Note({ children }: { children: React.ReactNode }) {
    return <p className="azu-admin-note" role="status">{children}</p>;
}
function Err({ children }: { children: React.ReactNode }) {
    return <p className="azu-admin-err" role="alert">{children}</p>;
}

/* التواريخ بتتنسّق بلغة الواجهة (fmtDateTime): عربي في العربي، إنجليزي في الإنجليزي. */
const when = (iso: string | null) => fmtDateTime(iso);

/* ------------------------------- Activities ------------------------------- */

export function ActivitiesPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    /* كلية الطالب من حسابه هو. مفيش اختيار كلية في الشاشة، والقاعدة نفسها بترفض غير كليته. */
    const fac = (auth?.user.faculty || '').trim();
    const [rows, setRows] = React.useState<Activity[] | null>(null);
    const [err, setErr] = React.useState('');
    const [open, setOpen] = React.useState<number | null>(null);
    const [mine, setMine] = React.useState<Record<number, { id: number; status: JoinStatus }>>({});
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [note, setNote] = React.useState('');

    const loadMine = React.useCallback(async () => {
        if (!signedIn) return;
        try {
            const r = await rest('/activity_join_requests?select=id,activity_id,status');
            const j = await r.json() as { id: number; activity_id: number; status: JoinStatus }[];
            const map: Record<number, { id: number; status: JoinStatus }> = {};
            if (Array.isArray(j)) for (const x of j) map[x.activity_id] = { id: x.id, status: x.status };
            setMine(map);
        } catch { /* the list still works without it */ }
    }, [signedIn]);

    const load = React.useCallback(async (_f: string) => {
        setRows(null); setErr('');
        if (!signedIn) { setRows([]); return; }
        try {
            /* مفيش فلتر كلية في الطلب: سياسة القراءة في القاعدة بترجّع أنشطة كليته
               وأي نشاط متعلّم «مشترك» بس. الفلترة مش في الواجهة. */
            const r = await rest(`/activities?select=id,faculty,committee,title_en,title_ar,summary_en,summary_ar,body_en,body_ar,starts_at,ends_at,all_day,place,is_online,meeting_url,seats,join_mode,join_url,contact_name,contact_email,status,review_note,sort_order,owner_id,is_shared,created_at&status=eq.published&deleted_at=is.null&order=starts_at.asc&limit=60`);
            const data = await r.json() as Activity[];
            setRows(Array.isArray(data) ? data : []);
        } catch (e) { setRows([]); setErr(newTabError(e)); }
    }, [signedIn]);

    React.useEffect(() => { load(fac); }, [fac, load]);
    React.useEffect(() => { loadMine(); }, [loadMine]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await loadMine(); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ACTIVITIES', 'الأنشطة')}</div>
        <h2 className="azu-title">{L('Student activities', 'الأنشطة الطلابية')}</h2>
        <p className="azu-intro">{L(
            'Six committees in your faculty. Everything here is your faculty’s activities.',
            'ست لجان في كليتك. كل اللي هنا أنشطة كليتك انت.',
        )}</p>

        {signedIn && fac && <div className="azu-comm-facrow">
            <span className="azu-comm-pill is-open" style={{ fontSize: 12 }}>{facultyLabel(fac)}</span>
        </div>}
        {signedIn && !fac && <div className="azu-comm-card is-quiet">
            <h3 className="azu-comm-h">{L('Your faculty is not set on your account yet', 'كليتك مش متسجلة في حسابك لسه')}</h3>
            <p className="azu-comm-p">{L(
                'Pick your faculty on the Academic page once, and this page fills with your faculty’s activities.',
                'اختار كليتك مرة واحدة من صفحة Academic، والصفحة دي هتمتلي بأنشطة كليتك.',
            )}</p>
        </div>}

        {!signedIn && <div className="azu-comm-card is-quiet">
            <h3 className="azu-comm-h">{L('Sign in to see the activities', 'سجّل الدخول عشان تشوف الأنشطة')}</h3>
            <p className="azu-comm-p">{L(
                'Activities are for students of the faculty, so the list opens after you sign in.',
                'الأنشطة لطلبة الكلية، فالقايمة بتفتح بعد ما تسجّل الدخول.',
            )}</p>
        </div>}

        {signedIn && fac && <>
            {err && <Err>{err}</Err>}
            {msg && (msg.kind === 'ok' ? <Note>{msg.text}</Note> : <Err>{msg.text}</Err>)}
            {rows === null && <Note>{L('Loading…', 'بيحمّل…')}</Note>}

            {rows !== null && <div className="azu-comm-grid">
                {COMMITTEES.map((c) => {
                    const list = rows.filter((r) => !r.is_shared && r.committee === c.id);
                    return <div key={c.id} className={`azu-comm-card${list.length ? '' : ' is-quiet'}`}>
                        <h3 className="azu-comm-h">{L(c.en, c.ar)}</h3>
                        <p className="azu-comm-p">{L(c.blurbEn, c.blurbAr)}</p>
                        {list.length === 0
                            ? <p className="azu-comm-fine">{L('Nothing announced yet.', 'لسه مفيش حاجة معلنة.')}</p>
                            : <ul className="azu-ticks">{list.map((r) => <li key={r.id}>
                                <button type="button" className="azu-linkbtn" onClick={() => { setOpen(open === r.id ? null : r.id); setNote(''); setMsg(null); }}>
                                    {L(r.title_en, r.title_ar || r.title_en)}
                                </button>
                                {r.starts_at ? <span className="azu-comm-fine"> · {when(r.starts_at)}</span> : null}
                                {mine[r.id] ? <span className={`azu-comm-pill is-${mine[r.id].status === 'approved' ? 'open' : 'paused'}`}> {joinStatusText(mine[r.id].status)}</span> : null}
                            </li>)}</ul>}
                    </div>;
                })}
            </div>}

            {rows !== null && rows.some((r) => r.is_shared) && <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Shared activities', 'أنشطة مشتركة')}</h4>
                <p className="azu-comm-fine">{L(
                    'Joint things that bring more than one faculty together, like a guest lecturer.',
                    'حاجات مشتركة بتجمع أكتر من كلية، زي محاضرة لمحاضر ضيف.',
                )}</p>
                <ul className="azu-ticks">{rows.filter((r) => r.is_shared).map((r) => <li key={r.id}>
                    <button type="button" className="azu-linkbtn" onClick={() => { setOpen(open === r.id ? null : r.id); setNote(''); setMsg(null); }}>
                        {L(r.title_en, r.title_ar || r.title_en)}
                    </button>
                    <span className="azu-comm-fine"> · {facultyLabel(r.faculty)}{r.starts_at ? ` · ${when(r.starts_at)}` : ''}</span>
                </li>)}</ul>
            </div>}

            {rows !== null && open !== null && (() => {
                const a = rows.find((r) => r.id === open);
                if (!a) return null;
                const j = mine[a.id];
                return <div className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L(a.title_en, a.title_ar || a.title_en)}</h4>
                    <p className="azu-comm-p">{L(a.summary_en || '', a.summary_ar || a.summary_en || '')}</p>
                    <ul className="azu-ticks">
                        <li>{committeeLabel(a.committee)}</li>
                        {a.starts_at && <li>{when(a.starts_at)}{a.ends_at ? ` — ${when(a.ends_at)}` : ''}</li>}
                        {a.place && <li>{a.place}</li>}
                        {a.seats !== null && <li>{L(`Seats: ${a.seats}`, `المقاعد: ${a.seats}`)}</li>}
                        {a.is_online && a.meeting_url && <li><a href={a.meeting_url} target="_blank" rel="noreferrer">{L('Join online', 'انضم أونلاين')}</a></li>}
                    </ul>
                    {a.body_en || a.body_ar ? <p className="azu-comm-p">{L(a.body_en || '', a.body_ar || a.body_en || '')}</p> : null}

                    {a.join_mode === 'request' && !j && <>
                        <label className="azu-field">{L('Anything the organisers should know? (optional)', 'حاجة تحب المنظمين يعرفوها؟ (اختياري)')}
                            <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
                        </label>
                        <button type="button" className="azu-cbtn primary" disabled={busy === `join${a.id}`}
                            onClick={() => act(`join${a.id}`, () => joinRequest(a.id, note), L('Request sent. You will see the answer here.', 'الطلب اتبعت. هتشوف الرد هنا.'))}>
                            {busy === `join${a.id}` ? L('Sending…', 'بيبعت…') : L('Ask to join', 'اطلب الانضمام')}
                        </button>
                    </>}
                    {a.join_mode === 'link' && a.join_url && !j && <a className="azu-cbtn primary" href={a.join_url} target="_blank" rel="noreferrer">{L('Open the group link', 'افتح لينك الجروب')}</a>}
                    {j && j.status === 'pending' && <button type="button" className="azu-cbtn sm" disabled={busy === `cancel${j.id}`}
                        onClick={() => act(`cancel${j.id}`, () => joinCancel(j.id), L('Request withdrawn.', 'الطلب اتسحب.'))}>
                        {L('Withdraw the request', 'اسحب الطلب')}
                    </button>}
                    {j && j.status !== 'pending' && <p className="azu-comm-fine">{L(
                        'The organisers answered this request. Contact them if you need details.',
                        'المنظمين ردّوا على الطلب ده. كلّمهم لو محتاج تفاصيل.',
                    )}</p>}
                </div>;
            })()}
        </>}
    </section>;
}

/* --------------------------------- Alumni --------------------------------- */

const emptyReg = { full_name: '', department: '', grad_year: '', job_title: '', employer: '', city: '', country: 'Egypt', linkedin_url: '', email: '', phone: '' };

export function AlumniPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    const [opps, setOpps] = React.useState<{ id: number; title: string; org: string; closes_at: string | null }[] | null>(null);
    const [dir, setDir] = React.useState<AlumniPublic[] | null>(null);
    const [q, setQ] = React.useState('');
    const [err, setErr] = React.useState('');
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [purpose, setPurpose] = React.useState('mentoring');
    const [message, setMessage] = React.useState('');
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [my, setMy] = React.useState<MyAlumni | null | undefined>(undefined);
    const [sent, setSent] = React.useState<ContactRow[] | null>(null);
    const [reg, setReg] = React.useState({ ...emptyReg });
    const [consent, setConsent] = React.useState(false);
    const [token, setToken] = React.useState('');
    const [pendingToken, setPendingToken] = React.useState('');

    const loadPublic = React.useCallback(async () => {
        try {
            const [o, d] = await Promise.all([
                rest('/v_alumni_opportunities?select=id,title,org,closes_at&limit=12'),
                rest('/v_alumni_public?select=id,full_name,faculty,department,grad_year,job_title,employer,city,country,linkedin_url,portfolio_url,open_to_mentoring,mentoring_topics,verification,visibility&limit=200'),
            ]);
            const oj = await o.json(); const dj = await d.json();
            setOpps(Array.isArray(oj) ? oj : []);
            setDir(Array.isArray(dj) ? dj : []);
        } catch (e) { setOpps([]); setDir([]); setErr(newTabError(e)); }
    }, []);

    const loadMine = React.useCallback(async () => {
        if (!signedIn) { setMy(null); return; }
        try {
            const r = await rest('/alumni_profiles?select=id,status,full_name,faculty,department,grad_year,job_title,employer,city,country,linkedin_url,portfolio_url,email,phone,email_verified_at,visibility,open_to_mentoring,mentoring_topics,open_to_contact,review_note');
            const j = await r.json() as MyAlumni[];
            setMy(Array.isArray(j) && j.length ? j[0] : null);
            const s = await rest('/alumni_contact_requests?select=id,alumni_id,from_profile_id,purpose,message,status,decision_note,created_at,expires_at&from_profile_id=eq.' + auth!.user.id);
            const sj = await s.json();
            setSent(Array.isArray(sj) ? sj as ContactRow[] : []);
        } catch { setMy(null); }
    }, [signedIn, auth]);

    React.useEffect(() => { loadPublic(); }, [loadPublic]);
    React.useEffect(() => { loadMine(); }, [loadMine]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await loadMine(); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const fac = (auth?.user.faculty || '').trim();
    const shown = (dir || []).filter((a) => {
        if (!q.trim()) return true;
        const t = `${a.full_name} ${a.job_title || ''} ${a.employer || ''} ${a.city || ''}`.toLowerCase();
        return t.includes(q.trim().toLowerCase());
    });

    const submitReg = (e: React.FormEvent) => {
        e.preventDefault();
        if (!consent) { setMsg({ kind: 'err', text: L('Agree first, then we save the profile.', 'وافق الأول، وبعدها بنحفظ الملف.') }); return; }
        act('reg', async () => {
            const r = await alumniRegister({
                full_name: reg.full_name.trim(), faculty: auth?.user.faculty || 'boys-cairo',
                department: reg.department || null, grad_year: reg.grad_year ? Number(reg.grad_year) : null,
                job_title: reg.job_title || null, employer: reg.employer || null, city: reg.city || null,
                country: reg.country || 'Egypt', linkedin_url: reg.linkedin_url || null,
                portfolio_url: null, email: reg.email.trim(), phone: reg.phone || null,
                consent: true, consent_version: 'v1',
            });
            setPendingToken(r.verify_token || '');
        }, L('Profile saved. Confirm your email to publish it.', 'الملف اتحفظ. أكّد إيميلك عشان ينشر.'));
    };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ALUMNI', 'الخريجين')}</div>
        <h2 className="azu-title">{L('After graduation', 'بعد التخرج')}</h2>
        <p className="azu-intro">{L(
            'Graduates of your faculty who offered to mentor, and verified openings. No phone numbers are shown anywhere; a graduate answers a request only if they choose to.',
            'خريجين كليتك اللي عرضوا الإرشاد، وفرص متحققة. مفيش أرقام تليفونات بتتعرض في أي مكان؛ والخريج بيرد على الطلب لو حب.',
        )}</p>

        {signedIn && fac && <div className="azu-comm-facrow">
            <span className="azu-comm-pill is-open" style={{ fontSize: 12 }}>{facultyLabel(fac)}</span>
        </div>}

        {err && <Err>{err}</Err>}
        {msg && (msg.kind === 'ok' ? <Note>{msg.text}</Note> : <Err>{msg.text}</Err>)}

        <div className="azu-comm-grid">
            <div className={`azu-comm-card${opps && opps.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Openings and training (all faculties)', 'وظائف وتدريب (لكل الكليات)')}</h3>
                {opps === null ? <Note>{L('Loading…', 'بيحمّل…')}</Note>
                    : opps.length === 0
                        ? <p className="azu-comm-p">{L('No verified openings right now. Every opening here carries its source and its closing date.',
                            'مفيش فرص متحققة دلوقتي. كل فرصة هنا معاها مصدرها وتاريخ إغلاقها.')}</p>
                        : <ul className="azu-ticks">{opps.map((o) => <li key={o.id}>{o.title} — {o.org}{o.closes_at ? ` · ${when(o.closes_at)}` : ''}</li>)}</ul>}
            </div>

            <div className={`azu-comm-card${shown.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Graduates of your faculty', 'خريجين كليتك')}</h3>
                <label className="azu-field">{L('Search by name, field or city', 'دوّر بالاسم أو المجال أو المدينة')}
                    <input className="azu-input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} />
                </label>
                {dir === null ? <Note>{L('Loading…', 'بيحمّل…')}</Note>
                    : shown.length === 0
                        ? <p className="azu-comm-p">{L('The graduates directory is not open right now.',
                            'دليل الخريجين مش مفتوح دلوقتي.')}</p>
                        : <ul className="azu-ticks">{shown.map((a) => <li key={a.id}>
                            <button type="button" className="azu-linkbtn" onClick={() => { setOpenId(openId === a.id ? null : a.id); setMessage(''); setMsg(null); }}>
                                {a.full_name}{a.job_title ? ` — ${a.job_title}` : ''}
                            </button>
                            {a.grad_year ? <span className="azu-comm-fine"> · {a.grad_year}</span> : null}
                            {a.open_to_mentoring ? <span className="azu-comm-pill is-open"> {L('Mentoring', 'إرشاد')}</span> : null}
                        </li>)}</ul>}
            </div>
        </div>

        {openId !== null && (() => {
            const a = (dir || []).find((x) => x.id === openId);
            if (!a) return null;
            return <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{a.full_name}</h4>
                <ul className="azu-ticks">
                    <li>{facultyLabel(a.faculty)}{a.department ? ` · ${a.department}` : ''}{a.grad_year ? ` · ${a.grad_year}` : ''}</li>
                    {a.job_title && <li>{a.job_title}{a.employer ? ` — ${a.employer}` : ''}</li>}
                    {a.city && <li>{a.city}{a.country ? `, ${a.country}` : ''}</li>}
                    {a.linkedin_url && <li><a href={a.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a></li>}
                    {a.mentoring_topics && a.mentoring_topics.length > 0 && <li>{L('Mentoring topics', 'مواضيع الإرشاد')}: {a.mentoring_topics.join(' · ')}</li>}
                </ul>
                {signedIn && <div className="azu-comm-inline">
                    <label className="azu-field">{L('Why do you want to reach out?', 'ليه عايز تتواصل؟')}
                        <select className="azu-input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                            {PURPOSE_LABELS.map((p) => <option key={p.id} value={p.id}>{L(p.en, p.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Your message (10 characters or more)', 'رسالتك (١٠ حروف على الأقل)')}
                        <input className="azu-input" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} />
                    </label>
                    <button type="button" className="azu-cbtn primary sm" disabled={message.trim().length < 10 || busy === `cr${a.id}`}
                        onClick={() => act(`cr${a.id}`, async () => { await contactRequest(a.id, purpose, message.trim()); setMessage(''); }, L('Request sent. It reaches the graduate in the app.', 'الطلب اتبعت. بيوصل للخريج جوه الموقع.'))}>
                        {L('Send the request', 'ابعت الطلب')}
                    </button>
                </div>}
                {!signedIn && <p className="azu-comm-fine">{L('Sign in to send a request.', 'سجّل الدخول عشان تبعت طلب.')}</p>}
            </div>;
        })()}

        {signedIn && <div className="azu-comm-block">
            <h4 className="azu-comm-formh">{L('Your graduate profile', 'ملفك كخريج')}</h4>
            {my === undefined && <Note>{L('Loading…', 'بيحمّل…')}</Note>}
            {my === null && <form className="azu-comm-form" onSubmit={submitReg}>
                <p className="azu-comm-fine">{L(
                    'Register once with the email you want graduates and students to reach you on. The profile shows after review.',
                    'سجّل مرة واحدة بالإيميل اللي تحب الخريجين والطلبة يكلّموك عليه. الملف بيظهر بعد المراجعة.',
                )}</p>
                <div className="azu-comm-formgrid">
                    <label className="azu-field">{L('Full name', 'الاسم بالكامل')}<input className="azu-input" value={reg.full_name} onChange={(e) => setReg({ ...reg, full_name: e.target.value })} required maxLength={120} /></label>
                    <label className="azu-field">{L('Department', 'القسم')}<input className="azu-input" value={reg.department} onChange={(e) => setReg({ ...reg, department: e.target.value })} maxLength={60} /></label>
                    <label className="azu-field">{L('Graduation year', 'سنة التخرج')}<input className="azu-input" dir="ltr" inputMode="numeric" value={reg.grad_year} onChange={(e) => setReg({ ...reg, grad_year: e.target.value.replace(/[^0-9]/g, '') })} maxLength={4} /></label>
                    <label className="azu-field">{L('Job title', 'المسمى الوظيفي')}<input className="azu-input" value={reg.job_title} onChange={(e) => setReg({ ...reg, job_title: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('Employer', 'جهة العمل')}<input className="azu-input" value={reg.employer} onChange={(e) => setReg({ ...reg, employer: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('City', 'المدينة')}<input className="azu-input" value={reg.city} onChange={(e) => setReg({ ...reg, city: e.target.value })} maxLength={60} /></label>
                    <label className="azu-field">{L('LinkedIn (optional)', 'لينكدإن (اختياري)')}<input className="azu-input" dir="ltr" value={reg.linkedin_url} onChange={(e) => setReg({ ...reg, linkedin_url: e.target.value })} maxLength={200} /></label>
                    <label className="azu-field">{L('Email', 'الإيميل')}<input className="azu-input" dir="ltr" inputMode="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required maxLength={120} /></label>
                </div>
                <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>{L('I agree to my profile showing to students of the faculty, with my name, field and city.',
                        'أوافق إن ملفي يظهر لطلبة الكلية باسمي ومجالي ومدينتي.')}</span>
                </label>
                <button type="submit" className="azu-cbtn primary" disabled={busy === 'reg' || !reg.full_name.trim() || !reg.email.trim()}>
                    {busy === 'reg' ? L('Saving…', 'بيحفظ…') : L('Save my profile', 'احفظ ملفي')}
                </button>
            </form>}

            {my && <div className="azu-comm-row">
                <div className="azu-comm-rowhead">
                    <span className="azu-comm-label sm">{my.full_name}</span>
                    <span className={`azu-comm-pill is-${my.status === 'published' ? 'open' : my.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(my.status)}</span>
                </div>
                <ul className="azu-ticks">
                    <li>{my.job_title || L('No job title yet', 'لسه مفيش مسمى وظيفي')}{my.employer ? ` — ${my.employer}` : ''}</li>
                    <li>{L('Email', 'الإيميل')}: <span dir="ltr">{my.email}</span>{my.email_verified_at ? L(' · confirmed', ' · متأكد') : L(' · not confirmed yet', ' · لسه متأكدش')}</li>
                    {my.review_note && <li>{L('Review note', 'ملاحظة المراجعة')}: {my.review_note}</li>}
                </ul>
                {!my.email_verified_at && <div className="azu-comm-inline">
                    <label className="azu-field">{L('Confirmation code from the email', 'كود التأكيد من الإيميل')}
                        <input className="azu-input" dir="ltr" value={token} onChange={(e) => setToken(e.target.value)} maxLength={64} />
                    </label>
                    <button type="button" className="azu-cbtn sm" disabled={!token.trim() || busy === 'ver'}
                        onClick={() => act('ver', () => alumniVerify(token.trim()), L('Email confirmed.', 'الإيميل اتأكد.'))}>
                        {L('Confirm', 'أكّد')}
                    </button>
                </div>}
            </div>}

            {pendingToken && <div className="azu-comm-card is-quiet">
                <h3 className="azu-comm-h">{L('One step left: confirm your email', 'فاضل خطوة: أكّد إيميلك')}</h3>
                <p className="azu-comm-p">{L(
                    'The confirmation code is sent to your email. Paste it in the box above to finish.',
                    'كود التأكيد بيتبعت على إيميلك. الصقه في الخانة اللي فوق عشان تخلّص.',
                )}</p>
            </div>}

            {sent && sent.length > 0 && <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Your requests', 'طلباتك')}</h4>
                <ul className="azu-comm-hist">{sent.map((r) => <li key={r.id}>
                    <span className="azu-comm-hist-when">{fmtDate(r.created_at)}</span>
                    <span className="azu-comm-hist-reason">{PURPOSE_LABELS.find((p) => p.id === r.purpose) ? L(PURPOSE_LABELS.find((p) => p.id === r.purpose)!.en, PURPOSE_LABELS.find((p) => p.id === r.purpose)!.ar) : r.purpose}</span>
                    <span className={`azu-comm-pill is-${r.status === 'approved' ? 'open' : r.status === 'pending' ? 'paused' : 'full'}`}>{contactStatusText(r.status)}</span>
                </li>)}</ul>
            </div>}
        </div>}
    </section>;
}
