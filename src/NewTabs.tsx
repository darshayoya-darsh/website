/* Activities and Alumni, student side: the list, the detail, joining, the
   graduates directory, a contact request, and the graduate's own profile.
   Every rule (who may publish, when a request is allowed, what shows) is in the
   database; this file shows what it returns and says plainly when it refuses. */
import React from 'react';
import { pickLang, cityLabel } from './labels';
import { useLang } from './i18n';
import { FACULTIES, DEPARTMENTS, PROGRAMS, programsFor } from './data';
import { useAuth } from './auth';
import { Link, useParams } from '@app/router';
import { Icon } from './Icon';
import { rest, rpc } from './api';
import { myAdminTabs } from './admin';
import {
    COMMITTEES, activityStatusText, joinStatusText, contactStatusText, committeeLabel,
    newTabError, joinRequest, joinCancel, alumniRegister, alumniVerify, alumniSave, alumniSetLinks, alumniSetNames, contactRequest,
    contactList, contactDecide,
    fmtDateTime, fmtDate, postOpportunity,
    activityImageUrl, committeeIcon,
    PURPOSE_LABELS, type Activity, type AlumniPublic, type MyAlumni, type JoinStatus, type ContactRow,
} from './newtabs';
import { graduatesMatchLabel } from './newtabs';

const L = pickLang;
/* في العربي بنعرض الاسم العربي لو موجود، وفي الإنجليزي الإنجليزي، وإلا الاسم الأساسي. */
const shownName = (a: { full_name: string; full_name_ar?: string | null; full_name_en?: string | null }) =>
    (pickLang(a.full_name_en || a.full_name, a.full_name_ar || a.full_name));

/* The four faculties are two names in two cities, so the city is part of the label:
   «علوم بنات» alone does not say Cairo from Assiut. */
const facultyLabel = (id: string | null | undefined) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${pickLang(f.en, f.ar)} - ${cityLabel(f.city)}` : (id || '');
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

const ACT_COLS = 'id,faculty,committee,title_en,title_ar,summary_en,summary_ar,body_en,body_ar,starts_at,ends_at,all_day,place,is_online,meeting_url,seats,join_mode,join_url,contact_name,contact_email,status,review_note,sort_order,owner_id,is_shared,cover_path,cover_alt,created_at';
const ACT_LIST = `/activities?select=${ACT_COLS}&status=eq.published&deleted_at=is.null&order=starts_at.asc&limit=60`;

const actTitle = (a: Activity) => L(a.title_en, a.title_ar || a.title_en);
const actSummary = (a: Activity) => L(a.summary_en || '', a.summary_ar || a.summary_en || '');

/* ٣١ ديسمبر: صورة النشاط لو صاحب النشاط رفعها، وإلا أيقونة اللجنة. */
function ActCover({ a, size = 34, slim = false }: { a: Activity; size?: number; slim?: boolean }) {
    if (a.cover_path) return <img className="azu-news-img" src={activityImageUrl(a.cover_path)} alt={a.cover_alt || ''} loading="lazy" />;
    /* من غير صورة: الكارت بياخد نسبة ١٦:٩، لكن صفحة النشاط بتاخد شريط قصير
       عشان الأيقونة ماتسيبش فراغ طويل فوق العنوان. */
    return <div className="azu-news-img" style={slim
        ? { display: 'grid', placeItems: 'center', height: 132 }
        : { display: 'grid', placeItems: 'center', aspectRatio: '16 / 9' }}>
        <Icon name={committeeIcon(a.committee)} size={size} />
    </div>;
}

export function ActivitiesPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    /* كلية الطالب من حسابه هو. مفيش اختيار كلية في الشاشة، والقاعدة نفسها بترفض غير كليته. */
    const fac = (auth?.user.faculty || '').trim();
    const [rows, setRows] = React.useState<Activity[] | null>(null);
    const [err, setErr] = React.useState('');
    /* بند ١٠: صاحب منصب أنشطة مالوش أي طريق للشغل من صفحة الأنشطة. لو تاباتـه فيها
       actadm (أو هو جذر) بيظهر له زر يوديه على تاب الأنشطة في اللوحة. */
    const [canAct, setCanAct] = React.useState(false);
    React.useEffect(() => {
        if (!signedIn) { setCanAct(false); return; }
        let live = true;
        myAdminTabs().then((t) => { if (live) setCanAct(t === null || t.has('actadm')); }).catch(() => { /* بلا صلاحية: مفيش زر */ });
        return () => { live = false; };
    }, [signedIn]);

    React.useEffect(() => {
        let live = true;
        (async () => {
            if (!signedIn) { setRows([]); return; }
            setRows(null); setErr('');
            try {
                /* مفيش فلتر كلية في الطلب: سياسة القراءة في القاعدة بترجّع أنشطة كليته
                   وأي نشاط متعلّم «مشترك» بس. الفلترة مش في الواجهة. */
                const r = await rest(ACT_LIST);
                const data = await r.json() as Activity[];
                if (live) setRows(Array.isArray(data) ? data : []);
            } catch (e) { if (live) { setRows([]); setErr(newTabError(e)); } }
        })();
        return () => { live = false; };
    }, [signedIn]);

    const shared = (rows || []).filter((r) => r.is_shared);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ACTIVITIES', 'الأنشطة')}</div>
        <h2 className="azu-title">{L('Student activities', 'الأنشطة الطلابية')}</h2>
        <p className="azu-intro">{L(
            'Six committees in your faculty. Open a committee to see its activities, then open an activity for the full details.',
            'ست لجان في كليتك. افتح لجنة تشوف أنشطتها، وبعدها افتح النشاط نفسه للتفاصيل الكاملة.',
        )}</p>
        {canAct && <p style={{ marginTop: 0 }}>
            <Link to="/admin?tab=actadm" className="azu-btn azu-btn-primary azu-btn-sm">{L('Add or manage an activity', 'أضف أو أدر نشاط')}</Link>
        </p>}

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
            {rows === null && <Note>{L('Loading…', 'بيحمّل…')}</Note>}

            {rows !== null && rows.length === 0 && <div className="azu-comm-card is-quiet">
                <h3 className="azu-comm-h">{L('No activity is announced in your faculty yet', 'لسه مفيش نشاط معلن في كليتك')}</h3>
                <p className="azu-comm-p">{L(
                    'Each of the six committees below announces its own events here: seminars, debates, theatre, sport, trips and scouting. As soon as a committee publishes one it shows on this page, and it reaches you in your notifications too.',
                    'كل لجنة من الستة اللي تحت بتنشر أنشطتها هنا: ندوات، مناظرات، مسرح، رياضة، رحلات وجوالة. أول ما لجنة تنشر نشاط بيظهر في الصفحة دي، وبيوصلك في الإشعارات كمان.',
                )}</p>
            </div>}

            {rows !== null && <div className="azu-comm-grid">
                {COMMITTEES.map((c) => {
                    const list = rows.filter((r) => !r.is_shared && r.committee === c.id);
                    const first = list[0];
                    return <Link key={c.id} to={`/activities/${c.id}`} className={`azu-comm-card${list.length ? '' : ' is-quiet'}`}>
                        <span className="azu-comm-pill is-open" style={{ fontSize: 12, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                            <Icon name={committeeIcon(c.id)} size={14} /> {L(c.en, c.ar)}
                        </span>
                        <p className="azu-comm-p">{L(c.blurbEn, c.blurbAr)}</p>
                        <p className="azu-comm-fine">
                            {list.length
                                ? L(`${list.length} ${list.length === 1 ? 'activity' : 'activities'}`, `${list.length} نشاط`)
                                : L('Nothing announced yet.', 'لسه مفيش حاجة معلنة.')}
                        </p>
                        {first && <p className="azu-comm-fine">{actTitle(first)}{first.starts_at ? <> · <span className="azu-date">{when(first.starts_at)}</span></> : null}</p>}
                        <span className="azu-linkbtn">{L('Open the committee', 'افتح اللجنة')} <Icon name="arrow" size={13} /></span>
                    </Link>;
                })}
            </div>}

            {shared.length > 0 && <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Shared activities', 'أنشطة مشتركة')}</h4>
                <p className="azu-comm-fine">{L(
                    'Joint things that bring more than one faculty together, like a guest lecturer.',
                    'حاجات مشتركة بتجمع أكتر من كلية، زي محاضرة لمحاضر ضيف.',
                )}</p>
                <ul className="azu-ticks">{shared.map((r) => <li key={r.id}>
                    <Link className="azu-linkbtn" to={`/activities/${r.committee}/${r.id}`}>{actTitle(r)}</Link>
                    <span className="azu-comm-fine"> · {facultyLabel(r.faculty)}{r.starts_at ? <> · <span className="azu-date">{when(r.starts_at)}</span></> : null}</span>
                </li>)}</ul>
            </div>}
        </>}
    </section>;
}

/* ---------------------- لجنة واحدة: أنشطتها ---------------------- */

export function CommitteeActivitiesPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    const { committee = '' } = useParams();
    const def = COMMITTEES.find((c) => c.id === committee);
    const [rows, setRows] = React.useState<Activity[] | null>(null);
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        let live = true;
        (async () => {
            if (!signedIn || !def) { setRows([]); return; }
            setRows(null); setErr('');
            try {
                const r = await rest(ACT_LIST);
                const data = await r.json() as Activity[];
                if (live) setRows((Array.isArray(data) ? data : []).filter((a) => a.committee === committee));
            } catch (e) { if (live) { setRows([]); setErr(newTabError(e)); } }
        })();
        return () => { live = false; };
    }, [signedIn, committee, def]);

    if (!def) return <section className="azu-section azu-flow">
        <h2 className="azu-title">{L('That committee is not there', 'اللجنة دي مش موجودة')}</h2>
        <p className="azu-intro">{L('Go back to the activities page and pick one of the six committees.', 'ارجع لصفحة الأنشطة واختار واحدة من الست لجان.')}</p>
        <Link className="azu-cbtn primary" to="/activities">{L('All committees', 'كل اللجان')}</Link>
    </section>;

    return <section className="azu-section azu-flow">
        <div className="azu-comm-facrow" style={{ justifyContent: 'space-between' }}>
            <Link className="azu-linkbtn" to="/activities"><Icon name="back" size={14} /> {L('All committees', 'كل اللجان')}</Link>
        </div>
        <div className="azu-kicker" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <Icon name={committeeIcon(def.id)} size={14} /> {L('ACTIVITIES', 'الأنشطة')}
        </div>
        <h2 className="azu-title">{L(def.en, def.ar)}</h2>
        <p className="azu-intro">{L(def.blurbEn, def.blurbAr)}</p>

        {err && <Err>{err}</Err>}
        {rows === null && <Note>{L('Loading…', 'بيحمّل…')}</Note>}
        {rows !== null && rows.length === 0 && <div className="azu-comm-card is-quiet">
            <h3 className="azu-comm-h">{L('Nothing announced in this committee yet', 'لسه مفيش حاجة معلنة في اللجنة دي')}</h3>
            <p className="azu-comm-p">{L('As soon as this committee publishes an activity it shows here.', 'أول ما اللجنة دي تنشر نشاط هيظهر هنا.')}</p>
        </div>}

        {rows !== null && rows.length > 0 && <div className="azu-news-grid">
            {rows.map((a) => <Link key={a.id} to={`/activities/${a.committee}/${a.id}`} className="azu-news-card" style={{ textDecoration: 'none' }}>
                <ActCover a={a} />
                <div className="azu-news-body">
                    <div className="azu-news-meta">
                        <span className="azu-chip">{committeeLabel(a.committee)}</span>
                        {a.starts_at && <span className="azu-news-date azu-date">{when(a.starts_at)}</span>}
                    </div>
                    <div className="azu-news-title" dir="auto">{actTitle(a)}</div>
                    {actSummary(a) && <p className="azu-news-text" dir="auto">{actSummary(a)}</p>}
                    {a.place && <p className="azu-comm-fine" dir="auto">{a.place}</p>}
                </div>
            </Link>)}
        </div>}
    </section>;
}

/* ---------------------- نشاط واحد: التفاصيل ---------------------- */

export function ActivityDetailPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    const { committee = '', id = '' } = useParams();
    const [a, setA] = React.useState<Activity | null>(null);
    const [err, setErr] = React.useState('');
    const [missing, setMissing] = React.useState(false);
    const [mine, setMine] = React.useState<{ id: number; status: JoinStatus } | null>(null);
    const [note, setNote] = React.useState('');
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

    const loadMine = React.useCallback(async () => {
        if (!signedIn || !id) return;
        try {
            const r = await rest(`/activity_join_requests?select=id,activity_id,status&activity_id=eq.${encodeURIComponent(id)}`);
            const j = await r.json() as { id: number; activity_id: number; status: JoinStatus }[];
            setMine(Array.isArray(j) && j.length ? { id: j[0].id, status: j[0].status } : null);
        } catch { /* التفاصيل بتشتغل من غيرها */ }
    }, [signedIn, id]);

    React.useEffect(() => {
        let live = true;
        (async () => {
            setA(null); setErr(''); setMissing(false);
            if (!signedIn || !id) return;
            try {
                const r = await rest(`/activities?select=${ACT_COLS}&id=eq.${encodeURIComponent(id)}&deleted_at=is.null&limit=1`);
                const data = await r.json() as Activity[];
                if (!live) return;
                if (!Array.isArray(data) || !data.length) { setMissing(true); return; }
                setA(data[0]);
            } catch (e) { if (live) setErr(newTabError(e)); }
        })();
        return () => { live = false; };
    }, [signedIn, id]);

    React.useEffect(() => { void loadMine(); }, [loadMine]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await loadMine(); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const back = `/activities/${committee || (a?.committee || '')}`;

    if (!signedIn) return <section className="azu-section azu-flow">
        <h2 className="azu-title">{L('Sign in to see this activity', 'سجّل الدخول عشان تشوف النشاط ده')}</h2>
        <Link className="azu-cbtn primary" to="/activities">{L('All committees', 'كل اللجان')}</Link>
    </section>;

    return <section className="azu-section azu-flow">
        <div className="azu-comm-facrow" style={{ justifyContent: 'space-between' }}>
            <Link className="azu-linkbtn" to={back}><Icon name="back" size={14} /> {L('Back to the committee', 'رجوع للجنة')}</Link>
        </div>

        {err && <Err>{err}</Err>}
        {!a && !err && !missing && <Note>{L('Loading…', 'بيحمّل…')}</Note>}
        {missing && <div className="azu-comm-card is-quiet">
            <h3 className="azu-comm-h">{L('This activity is not available', 'النشاط ده مش متاح')}</h3>
            <p className="azu-comm-p">{L('It may have been taken down, or it is not published yet.', 'ممكن يكون اتشال، أو لسه متنشرش.')}</p>
            <Link className="azu-cbtn primary" to="/activities">{L('All committees', 'كل اللجان')}</Link>
        </div>}

        {a && <article className="azu-news-card" style={{ marginTop: 12 }}>
            <ActCover a={a} size={44} slim />
            <div className="azu-news-body">
                <div className="azu-news-meta">
                    <span className="azu-chip">{committeeLabel(a.committee)}</span>
                    {a.starts_at && <span className="azu-news-date azu-date">{when(a.starts_at)}</span>}
                </div>
                <h1 className="azu-news-title" dir="auto" style={{ fontSize: 24 }}>{actTitle(a)}</h1>
                <ul className="azu-ticks">
                    {a.starts_at && <li><span className="azu-date">{when(a.starts_at)}</span>{a.ends_at ? <> — <span className="azu-date">{when(a.ends_at)}</span></> : null}</li>}
                    {a.place && <li>{a.place}</li>}
                    {a.is_online && a.meeting_url && <li><a href={a.meeting_url} target="_blank" rel="noreferrer">{L('Join online', 'انضم أونلاين')}</a></li>}
                    {a.seats !== null && <li>{L(`Seats: ${a.seats}`, `المقاعد: ${a.seats}`)}</li>}
                </ul>
                {actSummary(a) && <p className="azu-news-text" dir="auto">{actSummary(a)}</p>}
                {(a.body_en || a.body_ar) && <p className="azu-comm-p" dir="auto">{L(a.body_en || '', a.body_ar || a.body_en || '')}</p>}

                {msg && (msg.kind === 'ok' ? <Note>{msg.text}</Note> : <Err>{msg.text}</Err>)}

                {a.join_mode === 'request' && !mine && <>
                    <label className="azu-field">{L('Anything the organisers should know? (optional)', 'حاجة تحب المنظمين يعرفوها؟ (اختياري)')}
                        <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
                    </label>
                    <button type="button" className="azu-cbtn primary" disabled={busy === `join${a.id}`}
                        onClick={() => act(`join${a.id}`, () => joinRequest(a.id, note), L('Request sent. You will see the answer here.', 'الطلب اتبعت. هتشوف الرد هنا.'))}>
                        {busy === `join${a.id}` ? L('Sending…', 'بيبعت…') : L('Ask to join', 'اطلب الانضمام')}
                    </button>
                </>}
                {a.join_mode === 'link' && a.join_url && !mine && <a className="azu-cbtn primary" href={a.join_url} target="_blank" rel="noreferrer">{L('Open the group link', 'افتح لينك الجروب')}</a>}
                {mine && mine.status === 'pending' && <button type="button" className="azu-cbtn sm" disabled={busy === `cancel${mine.id}`}
                    onClick={() => act(`cancel${mine.id}`, () => joinCancel(mine.id), L('Request withdrawn.', 'الطلب اتسحب.'))}>
                    {L('Withdraw the request', 'اسحب الطلب')}
                </button>}
                {mine && mine.status !== 'pending' && <p className="azu-comm-fine">{joinStatusText(mine.status)} · {L(
                    'The organisers answered this request. Contact them if you need details.',
                    'المنظمين ردّوا على الطلب ده. كلّمهم لو محتاج تفاصيل.',
                )}</p>}
                {a.join_mode === 'none' && <p className="azu-comm-fine">{L('No joining needed for this one — just come.', 'النشاط ده مش محتاج انضمام — تعالى بس.')}</p>}
            </div>
        </article>}
    </section>;
}

/* --------------------------------- Alumni --------------------------------- */

/* One community for every faculty: a graduate has finished studying, so the
   faculty is a filter here, never a wall. Contact is a request the other side
   accepts; no phone number and no email is ever shown. */

interface AlumniOpp { id: number; title: string; org: string; kind: string | null; section: string; description: string; closes_at: string | null; apply_url: string | null; source_url: string; status: string; alumni_id: number | null; posted_by: string | null }

/* Same list the sign-up form offers, so both places ask for the graduation year the same way. */
const GRAD_YEARS: number[] = Array.from({ length: new Date().getFullYear() - 1949 }, (_, i) => new Date().getFullYear() - i);

const emptyReg = { full_name: '', full_name_ar: '', full_name_en: '', faculty: '', department: '', dept_id: '', program_id: '', grad_year: '', job_title: '', employer: '', city: '', country: 'Egypt', linkedin_url: '', email: '', phone: '' };
const emptyOpp = { title: '', org: '', kind: '', description: '', closes_at: '', apply_url: '', section: 'jobs' };

/* عدد الخريجين المؤكدين اللي بعده الدليل بيفتح. أقل من كده الدليل مقفول
   والتاب شغال عادي: التسجيل ونشر الفرص ولوحة الفرص بتشتغل من غير الدليل. */
const DIR_MIN = 1;

export function AlumniPage() {
    useLang();
    const auth = useAuth();
    const signedIn = !!auth?.user?.id;
    const [opps, setOpps] = React.useState<AlumniOpp[] | null>(null);
    const [dir, setDir] = React.useState<AlumniPublic[] | null>(null);
    const [q, setQ] = React.useState('');
    const [facFilter, setFacFilter] = React.useState('');
    const [yearFilter, setYearFilter] = React.useState('');
    const [cityFilter, setCityFilter] = React.useState('');
    const [deptFilter, setDeptFilter] = React.useState('');
    const [err, setErr] = React.useState('');
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [purpose, setPurpose] = React.useState('mentoring');
    const [message, setMessage] = React.useState('');
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [my, setMy] = React.useState<MyAlumni | null | undefined>(undefined);
    const [sent, setSent] = React.useState<ContactRow[] | null>(null);
    const [inbox, setInbox] = React.useState<ContactRow[] | null>(null);
    const [reg, setReg] = React.useState({ ...emptyReg });
    /* إيميل الحساب بيتحط جاهز في فورم الخريجين: الطالب مش محتاج يكتبه تاني،
       والإيميل لازم يكون إيميله هو عشان تأكيد الملكية يشتغل. */
    React.useEffect(() => {
        const mail = auth?.user.email || '';
        if (mail) setReg((r) => (r.email ? r : { ...r, email: mail }));
    }, [auth?.user.email]);
    const [consent, setConsent] = React.useState(false);
    const [token, setToken] = React.useState('');
    const [pendingToken, setPendingToken] = React.useState('');
    const [mentor, setMentor] = React.useState(false);
    const [topics, setTopics] = React.useState('');
    const [oppForm, setOppForm] = React.useState({ ...emptyOpp });
    const [showOppForm, setShowOppForm] = React.useState(false);

    const loadPublic = React.useCallback(async () => {
        try {
            const [o, d] = await Promise.all([
                rest('/v_alumni_opportunities?select=id,title,org,kind,section,description,closes_at,apply_url,source_url,status,alumni_id,posted_by&limit=60'),
                rest('/v_alumni_public?select=id,full_name,faculty,department,grad_year,job_title,employer,city,country,linkedin_url,portfolio_url,open_to_mentoring,mentoring_topics,verification,visibility,dept_id,program_id,full_name_ar,full_name_en&limit=300'),
            ]);
            const oj = await o.json(); const dj = await d.json();
            setOpps(Array.isArray(oj) ? oj : []);
            setDir(Array.isArray(dj) ? dj : []);
        } catch (e) { setOpps([]); setDir([]); setErr(newTabError(e)); }
    }, []);

    const loadMine = React.useCallback(async () => {
        if (!signedIn) { setMy(null); return; }
        try {
            /* ملفي أنا بس: من غير الفلتر ده المشرف (اللي بيقرأ كل ملفات كليته) كان بيشوف أول ملف في القايمة على إنه ملفه. */
            const r = await rest('/alumni_profiles?select=id,status,full_name,faculty,department,grad_year,job_title,employer,city,country,linkedin_url,portfolio_url,email,phone,email_verified_at,visibility,open_to_mentoring,mentoring_topics,open_to_contact,review_note,dept_id,program_id,full_name_ar,full_name_en&profile_id=eq.' + auth!.user.id);
            const j = await r.json() as MyAlumni[];
            setMy(Array.isArray(j) && j.length ? j[0] : null);
            const s = await rest('/alumni_contact_requests?select=id,alumni_id,from_profile_id,purpose,message,status,decision_note,created_at,expires_at&from_profile_id=eq.' + auth!.user.id);
            const sj = await s.json();
            setSent(Array.isArray(sj) ? sj as ContactRow[] : []);
            /* الطلبات الجاية لصاحب الملف نفسه: نفس الدالة اللي اللوحة بتستخدمها، وبتسمح لصاحب الملف بس. */
            if (Array.isArray(j) && j.length && j[0].id) {
                try { setInbox((await contactList(j[0].id)) as ContactRow[]); } catch { setInbox([]); }
            } else { setInbox([]); }
        } catch { setMy(null); }
    }, [signedIn, auth]);

    React.useEffect(() => { loadPublic(); }, [loadPublic]);
    React.useEffect(() => { loadMine(); }, [loadMine]);
    React.useEffect(() => {
        if (my) { setMentor(!!my.open_to_mentoring); setTopics((my.mentoring_topics || []).join(', ')); }
    }, [my?.id, my?.open_to_mentoring, my?.mentoring_topics]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await loadMine(); await loadPublic(); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const needle = q.trim().toLowerCase();
    const shown = (dir || []).filter((a) => {
        if (facFilter && a.faculty !== facFilter) return false;
        if (deptFilter && a.dept_id !== deptFilter) return false;
        if (yearFilter && String(a.grad_year || '') !== yearFilter.trim()) return false;
        if (cityFilter && !(a.city || '').toLowerCase().includes(cityFilter.trim().toLowerCase())) return false;
        if (!needle) return true;
        const t = `${a.full_name} ${a.full_name_ar || ''} ${a.full_name_en || ''} ${a.job_title || ''} ${a.employer || ''} ${a.city || ''} ${a.department || ''} ${a.grad_year || ''}`.toLowerCase();
        return t.includes(needle);
    });

    /* اللوحة بتعرض المنشور للكل، والمسودة لصاحبها بس لحد ما الإدارة توافق. */
    const alumniPosts = (opps || []).filter((o) => o.alumni_id !== null && (o.status === 'published' || o.alumni_id === my?.id));
    const dirCount = (dir || []).length;
    const dirOpen = dirCount >= DIR_MIN;
    const isVerified = !!my && my.status === 'published';

    const submitReg = (e: React.FormEvent) => {
        e.preventDefault();
        if (!consent) { setMsg({ kind: 'err', text: L('Agree first, then we save the profile.', 'وافق الأول، وبعدها بنحفظ الملف.') }); return; }
        /* الكلية لازم تكون من اللي اختارها الخريج: السكوت عنها كان بيحطّه في علوم بنين - القاهرة. */
        const faculty = reg.faculty || auth?.user.faculty || '';
        if (!faculty) { setMsg({ kind: 'err', text: L('Choose your faculty first.', 'اختار كليتك الأول.') }); return; }
        if (reg.grad_year && (Number(reg.grad_year) < 1950 || Number(reg.grad_year) > new Date().getFullYear())) {
            setMsg({ kind: 'err', text: L('Write the graduation year as four digits, such as 2021.', 'اكتب سنة التخرج أربع أرقام، زي 2021.') }); return;
        }
        act('reg', async () => {
            const r = await alumniRegister({
                full_name: reg.full_name_ar.trim() || reg.full_name_en.trim(), faculty,
                department: reg.department || null, grad_year: reg.grad_year ? Number(reg.grad_year) : null,
                job_title: reg.job_title || null, employer: reg.employer || null, city: reg.city || null,
                country: reg.country || 'Egypt', linkedin_url: reg.linkedin_url || null,
                portfolio_url: null, email: reg.email.trim(), phone: reg.phone || null,
                consent: true, consent_version: 'v1',
            });
            if (r && r.id) {
                try { await alumniSetLinks(r.id, reg.dept_id || null, reg.program_id || null); } catch { /* الملف اتحفظ؛ الربط يتظبط من ملفي */ }
                if (reg.full_name_ar.trim() || reg.full_name_en.trim()) {
                    try { await alumniSetNames(r.id, reg.full_name_ar.trim() || null, reg.full_name_en.trim() || null); } catch { /* الأسماء تتظبط من ملفي */ }
                }
            }
            setPendingToken(r.verify_token || '');
        }, L('Profile saved. Confirm your email to send it for review.', 'الملف اتحفظ. أكّد إيميلك عشان يتبعت للمراجعة.'));
    };

    const submitOpp = (e: React.FormEvent) => {
        e.preventDefault();
        act('opp', async () => {
            await postOpportunity({
                title: oppForm.title.trim(), org: oppForm.org.trim(), kind: oppForm.kind.trim() || null,
                description: oppForm.description.trim(), section: oppForm.section,
                closes_at: oppForm.closes_at || null, apply_url: oppForm.apply_url.trim(),
            });
            setOppForm({ ...emptyOpp });
            setShowOppForm(false);
        }, L('Saved as a draft. Only you see it until an admin approves it, then it appears on the Opportunities page.', 'اتحفظت كمسودة. إنت بس اللي بتشوفها لحد ما الإدارة توافق، وبعدها بتظهر في صفحة الفرص.'));
    };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ALUMNI', 'الخريجين')}</div>
        <h2 className="azu-title">{L('After graduation', 'بعد التخرج')}</h2>
        <p className="azu-intro">{L(
            'One community for every faculty. Search the graduates, ask to get in touch and they decide, and see what other graduates posted. No phone number and no email is ever shown.',
            'مجتمع واحد لكل الكليات. دوّر في الخريجين، واطلب تواصل وهو اللي يقرر، وشوف اللي الخريجين التانيين نشروه. مفيش أرقام تليفونات ولا إيميلات بتتعرض.',
        )}</p>

        {err && <Err>{err}</Err>}
        {msg && (msg.kind === 'ok' ? <Note>{msg.text}</Note> : <Err>{msg.text}</Err>)}

        {dirOpen && dir !== null && (() => {
            const cities = new Set((dir || []).map((x) => (x.city || '').trim().toLowerCase()).filter(Boolean));
            const fields = new Set((dir || []).map((x) => (x.program_id || x.department || '').trim().toLowerCase()).filter(Boolean));
            return <p className="azu-comm-fine" role="status">{L(
                `${dir.length} graduates in ${cities.size} governorates and ${fields.size} fields.`,
                `${dir.length} خريج في ${cities.size} محافظة و${fields.size} مجال.`,
            )}</p>;
        })()}

        {dir !== null && !dirOpen && <div className="azu-comm-card is-quiet">
            <h3 className="azu-comm-h">{L('No graduate is published yet', 'لسه مفيش خريج منشور')}</h3>
            <p className="azu-comm-p">{L(
                'The directory opens with the first graduate. Each published profile shows a real name, the field, the city and the employer, and you reach someone by sending a contact request that they accept or refuse. No phone numbers and no emails are shown. As soon as a profile is approved it appears here with the search and the department filter.',
                'الدليل بيفتح بأول خريج. كل ملف بيتنشر بيوري اسم حقيقي، والمجال، والمدينة، وجهة العمل، والتواصل بيبقى بطلب بيوصله وهو اللي يقبله أو يرفضه. مفيش أرقام تليفونات ولا إيميلات بتتعرض. أول ما ملف يتوافق عليه بيظهر هنا بالبحث وفلتر القسم.',
            )}</p>
            <button type="button" className="azu-cbtn primary sm" onClick={() => { const el = document.getElementById('alumni-me'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                {L('Add yourself as a graduate', 'أضف نفسك كخريج')}
            </button>
        </div>}

        {dirOpen && <div className="azu-comm-form">
            <h4 className="azu-comm-formh">{L('Search the graduates', 'دوّر في الخريجين')}</h4>
            <div className="azu-comm-formgrid">
                <label className="azu-field">{L('Name, field or employer', 'الاسم أو المجال أو جهة العمل')}
                    <input className="azu-input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} />
                </label>
                <label className="azu-field">{L('Faculty', 'الكلية')}
                    <select className="azu-input" value={facFilter} onChange={(e) => setFacFilter(e.target.value)}>
                        <option value="">{L('All faculties', 'كل الكليات')}</option>
                        {FACULTIES.map((f) => <option key={f.id} value={f.id}>{L(f.en, f.ar)}</option>)}
                    </select>
                </label>
                <label className="azu-field">{L('Department', 'القسم')}
                    <select className="azu-input" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                        <option value="">{L('All departments', 'كل الأقسام')}</option>
                        {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{L(d.en, d.ar)}</option>)}
                    </select>
                </label>
                <label className="azu-field">{L('Graduation year', 'سنة التخرج')}
                    <input className="azu-input" dir="ltr" inputMode="numeric" value={yearFilter} onChange={(e) => setYearFilter(e.target.value.replace(/[^0-9]/g, ''))} maxLength={4} />
                </label>
                <label className="azu-field">{L('City', 'المدينة')}
                    <input className="azu-input" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} maxLength={40} />
                </label>
            </div>
            {dir === null ? <Note>{L('Loading…', 'بيحمّل…')}</Note>
                : <p className="azu-comm-fine">{graduatesMatchLabel(shown.length)}</p>}
        </div>}

        <div className="azu-comm-grid">
            {dirOpen && <div className={`azu-comm-card${shown.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Graduates', 'الخريجين')}</h3>
                {dir === null ? <Note>{L('Loading…', 'بيحمّل…')}</Note>
                    : shown.length === 0
                        ? <p className="azu-comm-p">{L('No graduate matches this search yet.', 'مفيش خريج مطابق للبحث ده لحد دلوقتي.')}</p>
                        : <ul className="azu-ticks">{shown.slice(0, 60).map((a) => <li key={a.id}>
                            <button type="button" className="azu-linkbtn" onClick={() => { setOpenId(openId === a.id ? null : a.id); setMessage(''); setMsg(null); }}>
                                {shownName(a)}{a.job_title ? ` — ${a.job_title}` : ''}
                            </button>
                            <span className="azu-comm-fine"> · {facultyLabel(a.faculty)}{a.grad_year ? ` · ${a.grad_year}` : ''}{a.city ? ` · ${a.city}` : ''}</span>
                            {a.open_to_mentoring ? <span className="azu-comm-pill is-open"> {L('Mentoring', 'إرشاد')}</span> : null}
                        </li>)}</ul>}
            </div>}

            <div className={`azu-comm-card${alumniPosts.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Posted by graduates', 'فرص من الخريجين')}</h3>
                {opps === null ? <Note>{L('Loading…', 'بيحمّل…')}</Note>
                    : alumniPosts.length === 0
                        ? <p className="azu-comm-p">{L(
                            'No opening has been posted yet. A graduate with a role at their company can post one: it stays a draft only you can see, and it moves to the Opportunities page once an admin approves it.',
                            'لسه مفيش فرصة اتنشرت. الخريج اللي عنده وظيفة في شركته يقدر ينشرها: بتفضل مسودة بيشوفها هو بس، وبتنتقل لصفحة الفرص بعد موافقة الإدارة.',
                        )}</p>
                        : <ul className="azu-ticks">{alumniPosts.slice(0, 12).map((o) => <li key={o.id}>
                            {o.apply_url ? <a className="azu-linkbtn" href={o.apply_url} target="_blank" rel="noreferrer">{o.title}</a> : <span>{o.title}</span>}
                            <span className="azu-comm-fine"> — {o.org}{o.posted_by ? ` · ${o.posted_by}` : ''}{o.closes_at ? <> · <span className="azu-date">{fmtDate(o.closes_at)}</span></> : null}</span>
                            {o.status !== 'published' && <span className="azu-comm-pill is-wait"> {L('Draft — waiting for approval', 'مسودة — بانتظار موافقة الإدارة')}</span>}
                        </li>)}</ul>}
                {isVerified && <>
                    <button type="button" className="azu-cbtn sm" onClick={() => setShowOppForm(!showOppForm)}>
                        {showOppForm ? L('Close', 'اقفل') : L('Post an opening', 'انشر فرصة')}
                    </button>
                    {showOppForm && <form className="azu-comm-form" onSubmit={submitOpp}>
                        <div className="azu-comm-formgrid">
                            <label className="azu-field">{L('Title', 'المسمى')}<input className="azu-input" value={oppForm.title} onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })} required maxLength={140} /></label>
                            <label className="azu-field">{L('Company', 'الشركة')}<input className="azu-input" value={oppForm.org} onChange={(e) => setOppForm({ ...oppForm, org: e.target.value })} required maxLength={80} /></label>
                            <label className="azu-field">{L('Type', 'النوع')}<input className="azu-input" value={oppForm.kind} onChange={(e) => setOppForm({ ...oppForm, kind: e.target.value })} placeholder={L('Full time, internship…', 'دوام كامل، تدريب…')} maxLength={40} /></label>
                            <label className="azu-field">{L('Closes on', 'يقفل في')}<input className="azu-input" dir="ltr" type="date" value={oppForm.closes_at} onChange={(e) => setOppForm({ ...oppForm, closes_at: e.target.value })} /></label>
                            <label className="azu-field">{L('Apply link (https)', 'لينك التقديم (https)')}<input className="azu-input" dir="ltr" value={oppForm.apply_url} onChange={(e) => setOppForm({ ...oppForm, apply_url: e.target.value })} required maxLength={250} /></label>
                        </div>
                        <label className="azu-field">{L('What is the role? (20 characters or more)', 'إيه الوظيفة؟ (٢٠ حرف على الأقل)')}
                            <textarea className="azu-input" rows={3} value={oppForm.description} onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })} maxLength={1200} />
                        </label>
                        <button type="submit" className="azu-cbtn primary" disabled={busy === 'opp' || oppForm.description.trim().length < 20 || !oppForm.apply_url.trim()}>
                            {busy === 'opp' ? L('Posting…', 'بيتشر…') : L('Post it', 'انشرها')}
                        </button>
                        <p className="azu-comm-fine">{L('Posting needs a reviewed graduate profile, so the board stays real. Your post appears here immediately and on the public Opportunities page after an admin approves it.',
                            'النشر محتاج ملف خريج اتراجع، عشان اللوحة تفضل حقيقية. فرصتك بتظهر هنا فورًا، وفي صفحة الفرص العامة بعد موافقة الإدارة.')}</p>
                    </form>}
                </>}
                {!isVerified && <p className="azu-comm-fine">{L(
                    'Only a graduate with a reviewed profile can post. Register your profile below.',
                    'النشر للخريج اللي ملفه اتراجع بس. سجّل ملفك تحت.',
                )}</p>}
            </div>
        </div>

        {openId !== null && (() => {
            const a = (dir || []).find((x) => x.id === openId);
            if (!a) return null;
            return <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{shownName(a)}</h4>
                <ul className="azu-ticks">
                    <li>{facultyLabel(a.faculty)}{a.department ? ` · ${a.department}` : ''}{a.grad_year ? ` · ${a.grad_year}` : ''}</li>
                    {a.job_title && <li>{a.job_title}{a.employer ? ` — ${a.employer}` : ''}</li>}
                    {a.city && <li>{a.city}{a.country ? `, ${a.country}` : ''}</li>}
                    {a.linkedin_url && <li><a href={a.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a></li>}
                    {a.mentoring_topics && a.mentoring_topics.length > 0 && <li>{L('Mentoring topics', 'مواضيع الإرشاد')}: {a.mentoring_topics.join(' · ')}</li>}
                    {a.program_id && <li>{L('Programme', 'البرنامج')}: {(() => { const pr = PROGRAMS.find((x) => x.id === a.program_id); return pr ? L(pr.en, pr.ar) : a.program_id; })()}</li>}
                </ul>
                {a.open_to_mentoring && <p className="azu-comm-fine">{L(
                    'This graduate is open to mentoring. Ask below and pick “Mentoring” as the reason.',
                    'الخريج ده متاح للإرشاد. اطلب تحت واختار "إرشاد" كسبب.',
                )}</p>}
                {a.open_to_mentoring && signedIn && <button type="button" className="azu-cbtn sm" onClick={() => { setPurpose('mentoring'); document.getElementById('alumni-ask')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
                    {L('Ask for mentoring', 'اطلب إرشاد')}
                </button>}
                {signedIn && <div className="azu-comm-inline" id="alumni-ask">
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

        {signedIn && <div className="azu-comm-block" id="alumni-me">
            <h4 className="azu-comm-formh">{L('Your graduate profile', 'ملفك كخريج')}</h4>
            {my === undefined && <Note>{L('Loading…', 'بيحمّل…')}</Note>}
            {my === null && <form className="azu-comm-form" onSubmit={submitReg}>
                <p className="azu-comm-fine">{L(
                    'Register once with the email you want graduates and students to reach you on. Your graduation year and faculty are checked before the profile shows.',
                    'سجّل مرة واحدة بالإيميل اللي تحب الخريجين والطلبة يكلّموك عليه. سنة التخرج والكلية بيتحققوا قبل ما الملف يظهر.',
                )}</p>
                <div className="azu-comm-formgrid">
                    {/* اسمين بس: عربي وإنجليزي، والاتنين إجباريين. الاسم اللي بيعرض في الدليل
                        بيتاخد من الاتنين حسب لغة الصفحة، ومفيش خانة اسم تالتة. */}
                    <label className="azu-field">{L('Name in Arabic', 'الاسم بالعربي')}<input className="azu-input" value={reg.full_name_ar} onChange={(e) => setReg({ ...reg, full_name_ar: e.target.value })} required maxLength={120} /></label>
                    <label className="azu-field">{L('Name in English', 'الاسم بالإنجليزي')}<input className="azu-input" dir="ltr" value={reg.full_name_en} onChange={(e) => setReg({ ...reg, full_name_en: e.target.value })} required maxLength={120} /></label>
                    <label className="azu-field">{L('Faculty', 'الكلية')}
                        <select className="azu-input" value={reg.faculty} onChange={(e) => setReg({ ...reg, faculty: e.target.value, dept_id: '', department: '', program_id: '' })}>
                            <option value="">{L('Choose…', 'اختار…')}</option>
                            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} - {cityLabel(f.city)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Department', 'القسم')}
                        <select className="azu-input" value={reg.dept_id} disabled={!reg.faculty} onChange={(e) => setReg({ ...reg, dept_id: e.target.value, department: DEPARTMENTS.find((d) => d.id === e.target.value)?.en || '' })}>
                            <option value="">{reg.faculty ? L('Choose…', 'اختار…') : L('Choose the faculty first', 'اختار الكلية أولًا')}</option>
                            {DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(reg.faculty)).map((d) => <option key={d.id} value={d.id}>{L(d.en, d.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Programme', 'البرنامج')}
                        <select className="azu-input" value={reg.program_id} disabled={!reg.faculty} onChange={(e) => setReg({ ...reg, program_id: e.target.value })}>
                            <option value="">{reg.faculty ? L('Choose…', 'اختار…') : L('Choose the faculty first', 'اختار الكلية أولًا')}</option>
                            {(reg.faculty ? programsFor(reg.faculty) : PROGRAMS).map((pr) => <option key={pr.id} value={pr.id}>{L(pr.en, pr.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Graduation year', 'سنة التخرج')}
                        <select className="azu-input" value={reg.grad_year} onChange={(e) => setReg({ ...reg, grad_year: e.target.value })}>
                            <option value="">{L('Choose…', 'اختار…')}</option>
                            {GRAD_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Job title', 'المسمى الوظيفي')}<input className="azu-input" value={reg.job_title} onChange={(e) => setReg({ ...reg, job_title: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('Employer', 'جهة العمل')}<input className="azu-input" value={reg.employer} onChange={(e) => setReg({ ...reg, employer: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('City', 'المدينة')}<input className="azu-input" value={reg.city} onChange={(e) => setReg({ ...reg, city: e.target.value })} maxLength={60} /></label>
                    <label className="azu-field">{L('LinkedIn (optional)', 'لينكدإن (اختياري)')}<input className="azu-input" dir="ltr" value={reg.linkedin_url} onChange={(e) => setReg({ ...reg, linkedin_url: e.target.value })} maxLength={200} /></label>
                    <label className="azu-field">{L('Email', 'الإيميل')}<input className="azu-input" dir="ltr" inputMode="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required maxLength={120} /></label>
                </div>
                <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>{L('I agree to my profile showing to other graduates and to students, with my name, field and city.',
                        'أوافق إن ملفي يظهر للخريجين والطلبة، باسمي ومجالي ومدينتي.')}</span>
                </label>
                <button type="submit" className="azu-cbtn primary" disabled={busy === 'reg' || !reg.full_name_ar.trim() || !reg.full_name_en.trim() || !reg.email.trim() || !(reg.faculty || auth?.user.faculty)}>
                    {busy === 'reg' ? L('Saving…', 'بيحفظ…') : L('Save my profile', 'احفظ ملفي')}
                </button>
            </form>}

            {my && <div className="azu-comm-row">
                <div className="azu-comm-rowhead">
                    <span className="azu-comm-label sm">{my.full_name}</span>
                    <span className={`azu-comm-pill is-${my.status === 'published' ? 'open' : my.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(my.status)}</span>
                    <h4 className="azu-comm-formh">{L('Your name in both languages', 'اسمك بالعربي والإنجليزي')}</h4>
                    <div className="azu-comm-formgrid">
                        <label className="azu-field">{L('Arabic name', 'الاسم بالعربي')}
                            <input className="azu-input" defaultValue={my.full_name_ar || ''} maxLength={120}
                                onBlur={(e) => act('names', () => alumniSetNames(my.id, e.target.value.trim() || null, my.full_name_en || null), L('Saved.', 'اتحفظ.'))} />
                        </label>
                        <label className="azu-field">{L('English name', 'الاسم بالإنجليزي')}
                            <input className="azu-input" dir="ltr" defaultValue={my.full_name_en || ''} maxLength={120}
                                onBlur={(e) => act('names', () => alumniSetNames(my.id, my.full_name_ar || null, e.target.value.trim() || null), L('Saved.', 'اتحفظ.'))} />
                        </label>
                    </div>
                    <p className="azu-comm-fine">{L('The Arabic interface shows the Arabic name, the English one shows the English name.', 'الواجهة العربية بتعرض الاسم العربي، والإنجليزية بتعرض الإنجليزي.')}</p>
                </div>
                <ul className="azu-ticks">
                    <li>{facultyLabel(my.faculty)}{my.grad_year ? ` · ${my.grad_year}` : ''} · {my.job_title || L('No job title yet', 'لسه مفيش مسمى وظيفي')}{my.employer ? ` — ${my.employer}` : ''}</li>
                    <li>{L('Email', 'الإيميل')}: <span dir="ltr">{my.email}</span>{my.email_verified_at ? L(' · confirmed', ' · متأكد') : L(' · not confirmed yet', ' · لسه متأكدش')}</li>
                    {my.review_note && <li>{L('Review note', 'ملاحظة المراجعة')}: {my.review_note}</li>}
                </ul>
                <div className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L('Your name in both languages', 'اسمك بالعربي والإنجليزي')}</h4>
                    <div className="azu-comm-formgrid">
                        <label className="azu-field">{L('Arabic name', 'الاسم بالعربي')}
                            <input className="azu-input" defaultValue={my.full_name_ar || ''} maxLength={120}
                                onBlur={(e) => act('names', () => alumniSetNames(my.id, e.target.value.trim() || null, my.full_name_en || null), L('Saved.', 'اتحفظ.'))} />
                        </label>
                        <label className="azu-field">{L('English name', 'الاسم بالإنجليزي')}
                            <input className="azu-input" dir="ltr" defaultValue={my.full_name_en || ''} maxLength={120}
                                onBlur={(e) => act('names', () => alumniSetNames(my.id, my.full_name_ar || null, e.target.value.trim() || null), L('Saved.', 'اتحفظ.'))} />
                        </label>
                    </div>
                    <p className="azu-comm-fine">{L('The Arabic interface shows the Arabic name, the English one shows the English name.', 'الواجهة العربية بتعرض الاسم العربي، والإنجليزية بتعرض الإنجليزي.')}</p>
                    <h4 className="azu-comm-formh">{L('Department and programme', 'القسم والبرنامج')}</h4>
                    <div className="azu-comm-formgrid">
                        <label className="azu-field">{L('Department', 'القسم')}
                            <select className="azu-input" value={my.dept_id || ''} onChange={(e) => act('link', () => alumniSetLinks(my.id, e.target.value || null, my.program_id || null), L('Saved.', 'اتحفظ.'))}>
                                <option value="">{L('Not set', 'مش محدد')}</option>
                                {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{L(d.en, d.ar)}</option>)}
                            </select>
                        </label>
                        <label className="azu-field">{L('Programme', 'البرنامج')}
                            <select className="azu-input" value={my.program_id || ''} onChange={(e) => act('link', () => alumniSetLinks(my.id, my.dept_id || null, e.target.value || null), L('Saved.', 'اتحفظ.'))}>
                                <option value="">{L('Not set', 'مش محدد')}</option>
                                {PROGRAMS.map((pr) => <option key={pr.id} value={pr.id}>{L(pr.en, pr.ar)}</option>)}
                            </select>
                        </label>
                    </div>
                    <p className="azu-comm-fine">{L(
                        'Picked from the platform catalogue, so students can filter by department and programme.',
                        'بتتاختار من لائحة المنصة، فالطلبة يقدروا يفلتروا بالقسم والبرنامج.',
                    )}</p>
                </div>
                <div className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L('Mentoring', 'الإرشاد')}</h4>
                    <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                        <input type="checkbox" checked={mentor} onChange={(e) => setMentor(e.target.checked)} />
                        <span>{L('I am available to mentor students', 'متاح لإرشاد الطلبة')}</span>
                    </label>
                    {mentor && <label className="azu-field">{L('In which fields? Separate with commas (up to 8)', 'في إيه؟ افصل بفاصلة (٨ كحد أقصى)')}
                        <input className="azu-input" value={topics} onChange={(e) => setTopics(e.target.value)} maxLength={200}
                            placeholder={L('Organic chemistry, lab work, CV writing…', 'كيمياء عضوية، شغل معمل، كتابة CV…')} />
                    </label>}
                    <button type="button" className="azu-cbtn sm" disabled={busy === 'mentor'}
                        onClick={() => act('mentor', () => alumniSave({
                            id: my.id, open_to_mentoring: mentor,
                            mentoring_topics: mentor ? topics.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8) : [],
                        }), L('Saved.', 'اتحفظ.'))}>
                        {busy === 'mentor' ? L('Saving…', 'بيحفظ…') : L('Save mentoring settings', 'احفظ إعدادات الإرشاد')}
                    </button>
                    <p className="azu-comm-fine">{L(
                        'Students see the fields you write on your card, and can ask to reach you from it.',
                        'الطلبة بيشوفوا المجالات اللي بتكتبها على كارتك، ويقدروا يطلبوا التواصل معاك منه.',
                    )}</p>
                </div>
                <div className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L('Contact requests waiting for you', 'طلبات تواصل مستنياك')}{inbox && inbox.filter((r) => r.status === 'pending').length > 0 ? ` (${inbox.filter((r) => r.status === 'pending').length})` : ''}</h4>
                    <p className="azu-comm-fine">{L(
                        'A student asked to reach you from the directory. Nothing of yours is shared before you approve, and you decide each request on its own.',
                        'طالب طلب يتواصل معاك من الدليل. مفيش أي حاجة منك بتظهر قبل ما توافق، وإنت اللي بتقرر كل طلب لوحده.',
                    )}</p>
                    {inbox === null && <p className="azu-comm-fine" role="status">{L('Loading…', 'بيحمّل…')}</p>}
                    {inbox !== null && inbox.filter((r) => r.status === 'pending').length === 0 && <p className="azu-comm-fine">{L('No request waiting right now.', 'مفيش طلب مستني دلوقتي.')}</p>}
                    {inbox !== null && inbox.filter((r) => r.status === 'pending').map((r) => <div key={r.id} className="azu-comm-row">
                        <div className="azu-comm-rowhead">
                            <span className="azu-comm-label sm">{r.full_name || L('A student', 'طالب')}</span>
                            <span className="azu-comm-count azu-date">{fmtDate(r.created_at)}</span>
                        </div>
                        <ul className="azu-ticks">
                            <li>{PURPOSE_LABELS.find((p) => p.id === r.purpose) ? L(PURPOSE_LABELS.find((p) => p.id === r.purpose)!.en, PURPOSE_LABELS.find((p) => p.id === r.purpose)!.ar) : r.purpose}</li>
                            {r.message && <li>{r.message}</li>}
                        </ul>
                        <div className="azu-comm-rowacts">
                            <button type="button" className="azu-cbtn sm" disabled={busy === `cd${r.id}`}
                                onClick={() => act(`cd${r.id}`, () => contactDecide(r.id, 'approved'), L('Approved. Your email shows to that student only.', 'اتوافق. إيميلك بيظهر للطالب ده بس.'))}>
                                {L('Approve', 'وافق')}
                            </button>
                            <button type="button" className="azu-cbtn sm" disabled={busy === `cd${r.id}`}
                                onClick={() => act(`cd${r.id}`, () => contactDecide(r.id, 'declined'), L('Declined.', 'اترفض.'))}>
                                {L('Decline', 'ارفض')}
                            </button>
                        </div>
                    </div>)}
                    {inbox !== null && inbox.filter((r) => r.status !== 'pending').length > 0 && <ul className="azu-comm-hist">
                        {inbox.filter((r) => r.status !== 'pending').map((r) => <li key={r.id}>
                            <span className="azu-comm-hist-when azu-date">{fmtDate(r.created_at)}</span>
                            <span className="azu-comm-hist-reason">{r.full_name || L('A student', 'طالب')}</span>
                            <span className={`azu-comm-pill is-${r.status === 'approved' ? 'open' : 'full'}`}>{contactStatusText(r.status)}</span>
                        </li>)}
                    </ul>}
                </div>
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
                    <span className="azu-comm-hist-when azu-date">{fmtDate(r.created_at)}</span>
                    <span className="azu-comm-hist-reason">{PURPOSE_LABELS.find((p) => p.id === r.purpose) ? L(PURPOSE_LABELS.find((p) => p.id === r.purpose)!.en, PURPOSE_LABELS.find((p) => p.id === r.purpose)!.ar) : r.purpose}</span>
                    <span className={`azu-comm-pill is-${r.status === 'approved' ? 'open' : r.status === 'pending' ? 'paused' : 'full'}`}>{contactStatusText(r.status)}</span>
                </li>)}</ul>
            </div>}
        </div>}
    </section>;
}
