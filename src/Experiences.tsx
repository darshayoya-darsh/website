import React from 'react';
import { Link } from '@instinct/files';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Crumb } from './ui';

/* "تجارب وخبرات": students and graduates share real experience (training, skills, work).
   Entries are published only after the super admin approves them (table experiences, RLS). */

type Exp = { id: number; created_at: string; title: string; field: string; place: string; body: string; author_name: string | null; author_kind: 'student' | 'graduate'; status: 'pending' | 'published' | 'rejected' };
const COLS = 'id,created_at,title,field,place,body,author_name,author_kind,status';
const FIELDS = ['تدريب', 'مهارة', 'عمل', 'بحث علمي', 'برمجة', 'تحليل بيانات', 'معمل', 'لغات', 'دراسة وامتحانات'];
const PLACES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الغربية', 'الدقهلية', 'الشرقية', 'المنوفية', 'كفر الشيخ', 'البحيرة', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح', 'شمال سيناء', 'جنوب سيناء', 'أونلاين'];
const KIND_AR = { student: 'طالب', graduate: 'خريج' };

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...init, headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(r.status === 403 || d.code === '42501' ? (d.message && /تجارب/.test(d.message) ? d.message : 'ليس لديك صلاحية لهذا الإجراء.') : (d.message || 'حدث خطأ. أعد المحاولة.'));
    }
    return r;
}

function ExpCard({ e, children }: { e: Exp; children?: React.ReactNode }) {
    const [open, setOpen] = React.useState(false);
    const long = e.body.length > 260;
    return <article className="azu-exp" dir="rtl">
        <div className="azu-exp-tags"><span className="azu-tag">{e.field}</span><span className="azu-exp-place">{e.place}</span></div>
        <h3 className="azu-exp-title">{e.title}</h3>
        <p className="azu-exp-body">{open || !long ? e.body : e.body.slice(0, 260) + '…'}</p>
        {long && <button type="button" className="azu-exp-more" onClick={() => setOpen(!open)}>{open ? 'عرض أقل' : 'اقرأ المزيد'}</button>}
        <div className="azu-exp-by">{e.author_name ? `${e.author_name} · ` : ''}{KIND_AR[e.author_kind]}</div>
        {children}
    </article>;
}

function ShareForm({ onDone }: { onDone: () => void }) {
    const session = useAuth();
    const [f, setF] = React.useState({ title: '', field: '', place: '', body: '', author_name: '', author_kind: 'student' as 'student' | 'graduate' });
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
    if (!session) return <div className="azu-notice"><span className="azu-tag">شارك تجربتك</span>
        <p dir="rtl">سجّل دخولك الأول عشان تقدر تشارك تجربتك. <Link to="/signin">تسجيل الدخول</Link></p></div>;
    const submit = async () => {
        setErr(''); setOk('');
        if (f.title.trim().length < 4) return setErr('اكتب عنوانا لا يقل عن 4 حروف.');
        if (!f.field.trim()) return setErr('اختار أو اكتب المجال.');
        if (!f.place.trim()) return setErr('اكتب المكان أو المحافظة اللي اتعلمت فيها.');
        if (f.body.trim().length < 40) return setErr('اشرح تجربتك في 40 حرف على الأقل.');
        setBusy(true);
        try {
            await call('/experiences', { method: 'POST', body: JSON.stringify({ title: f.title.trim(), field: f.field.trim(), place: f.place.trim(), body: f.body.trim(), author_name: f.author_name.trim() || null, author_kind: f.author_kind }), headers: { Prefer: 'return=minimal' } }, true);
            setOk('وصلت تجربتك. هتتراجع قبل ما تظهر في الصفحة.');
            setF({ title: '', field: '', place: '', body: '', author_name: '', author_kind: f.author_kind });
            onDone();
        } catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">شارك تجربتك</h3>
        <p className="azu-admin-note">اكتب تجربة حقيقية من تدريب أو مهارة أو شغل اتعلمت منه. التجارب بتتراجع قبل النشر، والإعلانات والترويج بيتم رفضهم.</p>
        <div className="azu-admin-grid">
            <label className="azu-field">عنوان التجربة<input className="azu-input" maxLength={120} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
            <label className="azu-field">المجال<input className="azu-input" list="exp-fields" maxLength={60} value={f.field} onChange={(e) => set('field', e.target.value)} /></label>
            <label className="azu-field">المكان / المحافظة اللي اتعلمت فيها<input className="azu-input" list="exp-places" maxLength={80} value={f.place} onChange={(e) => set('place', e.target.value)} /></label>
            <label className="azu-field">أنت<select className="azu-input" value={f.author_kind} onChange={(e) => set('author_kind', e.target.value)}><option value="student">طالب</option><option value="graduate">خريج</option></select></label>
        </div>
        <label className="azu-field">شرح التجربة<textarea className="azu-input" rows={6} maxLength={4000} value={f.body} onChange={(e) => set('body', e.target.value)} placeholder="إيه اللي عملته؟ إيه اللي اتعلمته؟ إيه نصيحتك لزملائك؟" /></label>
        <label className="azu-field">الاسم اللي يظهر (اختياري، سيبه فاضي لو عاوز تفضل مجهول)<input className="azu-input" maxLength={60} value={f.author_name} onChange={(e) => set('author_name', e.target.value)} /></label>
        <datalist id="exp-fields">{FIELDS.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="exp-places">{PLACES.map((x) => <option key={x} value={x} />)}</datalist>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? 'جارٍ الإرسال…' : 'إرسال للمراجعة'}</button>
    </div>;
}

function Review({ onChange }: { onChange: () => void }) {
    const [rows, setRows] = React.useState<Exp[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try { setRows(await (await call(`/experiences?select=${COLS}&status=eq.pending&order=created_at.asc&limit=100`, {}, true)).json()); }
        catch (e) { setMsg(e instanceof Error ? e.message : 'تعذر التحميل.'); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const act = async (e: Exp, status: 'published' | 'rejected') => {
        setMsg('');
        try {
            await call(`/experiences?id=eq.${e.id}`, { method: 'PATCH', body: JSON.stringify({ status, reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(status === 'published' ? 'اتنشرت التجربة.' : 'اتم الرفض.'); await load(); onChange();
        } catch (er) { setMsg(er instanceof Error ? er.message : 'حدث خطأ.'); }
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">مراجعة التجارب ({rows.length})</h3>
        <p className="azu-admin-note">للسوبر أدمن فقط. الموافقة بتنشرها فورا لكل الزوار.</p>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {rows.length === 0 && <p className="azu-sched-empty">مفيش تجارب معلقة.</p>}
        {rows.map((e) => <ExpCard key={e.id} e={e}>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary" onClick={() => act(e, 'published')}>نشر</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => act(e, 'rejected')}>رفض</button>
            </div>
        </ExpCard>)}
    </div>;
}

export function ExperiencesPage() {
    const session = useAuth();
    const [rows, setRows] = React.useState<Exp[] | null>(null);
    const [err, setErr] = React.useState('');
    const [field, setField] = React.useState('');
    const [place, setPlace] = React.useState('');
    const load = React.useCallback(() => {
        call(`/experiences?select=${COLS}&status=eq.published&order=created_at.desc&limit=200`).then((r) => r.json()).then(setRows).catch(() => setErr('تعذر تحميل التجارب الآن. جرّب بعد قليل.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const fields = [...new Set((rows || []).map((r) => r.field))];
    const places = [...new Set((rows || []).map((r) => r.place))];
    const shown = (rows || []).filter((r) => (!field || r.field === field) && (!place || r.place === place));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Experiences' }]} />
        <div className="azu-kicker">EXPERIENCES</div>
        <h2 className="azu-title">تجارب وخبرات</h2>
        <p className="azu-intro" dir="rtl">تجارب حقيقية من طلاب وخريجين في التدريب والمهارات والشغل. بتتراجع كلها قبل النشر.</p>
        {session?.user.role === 'admin' && <Review onChange={load} />}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {rows && fields.length > 1 && <div className="azu-filters" dir="rtl">
            <button type="button" className={`azu-filter${!field ? ' is-on' : ''}`} onClick={() => setField('')}>كل المجالات</button>
            {fields.map((x) => <button key={x} type="button" className={`azu-filter${field === x ? ' is-on' : ''}`} onClick={() => setField(x)}>{x}</button>)}
        </div>}
        {rows && places.length > 1 && <div className="azu-filters" dir="rtl">
            <button type="button" className={`azu-filter${!place ? ' is-on' : ''}`} onClick={() => setPlace('')}>كل الأماكن</button>
            {places.map((x) => <button key={x} type="button" className={`azu-filter${place === x ? ' is-on' : ''}`} onClick={() => setPlace(x)}>{x}</button>)}
        </div>}
        {!rows && !err && <p className="azu-admin-note" dir="rtl">لحظات…</p>}
        {rows && rows.length === 0 && <p className="azu-sched-empty" dir="rtl">لسه مفيش تجارب منشورة. التجارب الأولى جاية قريب، وتقدر تشارك تجربتك من تحت.</p>}
        {rows && rows.length > 0 && shown.length === 0 && <p className="azu-sched-empty" dir="rtl">مفيش تجارب بالاختيار ده.</p>}
        <div className="azu-exp-grid">{shown.map((e) => <ExpCard key={e.id} e={e} />)}</div>
        <ShareForm onDone={() => undefined} />
    </section>;
}
