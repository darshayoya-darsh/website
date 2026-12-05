import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth, signIn, signUp, signOut, resendConfirmation, requestPasswordReset, verifyResetCode, setNewPasswordWithToken, verifyCode, hasAccountFlag, uploadAvatar, removeAvatar, updateProfile, changePassword } from './auth';
import { bylawTracksFor } from './bylaw';
import { AcademicFields, Acad, EMPTY_ACAD, acadError, savePending } from './AcademicFields';
import { DEPARTMENTS, PROGRAMS, programsFor, FACULTIES, YEAR_NAMES } from './data';
import { myGrants, listRequests } from './admin';
import { Avatar, downscaleAvatar } from './Avatar';

/* Student sign-in / sign-up page (replaces the قريبًا placeholder at /signin). */

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function AvatarEditor() {
    const session = useAuth();
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    if (!session) return null;

    const pick = () => inputRef.current?.click();
    const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setErr('');
        if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)) { setErr('اختار صورة (JPG أو PNG أو WebP).'); return; }
        if (f.size > MAX_PHOTO_BYTES) { setErr('الصورة أكبر من ٨ ميجابايت.'); return; }
        setBusy(true);
        try {
            const blob = await downscaleAvatar(f);
            await uploadAvatar(blob);
        } catch (ex) {
            setErr(ex instanceof Error ? ex.message : 'تعذر رفع الصورة. أعد المحاولة.');
        } finally { setBusy(false); }
    };
    const [askRemove, setAskRemove] = React.useState(false);
    const remove = async () => {
        setAskRemove(false);
        setBusy(true);
        setErr('');
        try { await removeAvatar(); } catch { setErr('تعذر حذف الصورة. أعد المحاولة.'); }
        finally { setBusy(false); }
    };

    return <div className="azu-avatar-wrap">
        <span className="azu-avatar-lg"><Avatar size={64} /></span>
        <button type="button" className="azu-avatar-edit" aria-label="تغيير الصورة" disabled={busy} onClick={pick}>
            <Icon name="camera" size={13} />
        </button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" hidden onChange={onFile} />
        {session.user.avatarPath && <button type="button" className="azu-avatar-del" disabled={busy} onClick={() => setAskRemove(true)}>إزالة</button>}
        {askRemove && <div className="azu-modal-back" role="presentation" onClick={() => setAskRemove(false)}>
            <div className="azu-modal" role="alertdialog" aria-modal="true" dir="auto" onClick={(e) => e.stopPropagation()}>
                <h3 className="azu-admin-h">إزالة الصورة؟</h3>
                <p className="azu-admin-note">ستُحذف صورتك الشخصية. يمكنك رفع صورة جديدة في أي وقت.</p>
                <div className="azu-modal-actions">
                    <button type="button" className="azu-btn azu-btn-danger" onClick={remove}>نعم، إزالة</button>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => setAskRemove(false)}>إلغاء</button>
                </div>
            </div>
        </div>}
        {busy && <span className="azu-avatar-busy">لحظات…</span>}
        {err && <span className="azu-avatar-err" role="alert">{err}</span>}
    </div>;
}

/* Scoped admins carry role 'student' plus a grant row; check lazily so the
   portal link appears for both scoped and super admins. */
function AdminLink() {
    const session = useAuth();
    const [isAdmin, setIsAdmin] = React.useState(session?.user.role === 'admin');
    React.useEffect(() => {
        if (session?.user.role === 'admin') { setIsAdmin(true); return; }
        let live = true;
        myGrants().then((g) => { if (live && g.length > 0) setIsAdmin(true); }).catch(() => {});
        return () => { live = false; };
    }, [session]);
    const [pendingN, setPendingN] = React.useState(0);
    React.useEffect(() => {
        if (session?.user.role !== 'admin') { setPendingN(0); return; }
        let live = true;
        listRequests().then((r) => { if (live) setPendingN(r.filter((x) => x.status === 'pending').length); }).catch(() => {});
        return () => { live = false; };
    }, [session]);
    if (!isAdmin) return null;
    return <p><Link to="/admin" className="azu-btn azu-btn-primary"><Icon name="shield" size={15} /> لوحة المشرفين{pendingN > 0 && <span className="azu-admin-badge" style={{ marginInlineStart: 8 }} aria-label={`${pendingN} طلب بانتظار موافقتك`}>{pendingN}</span>}</Link></p>;
}


const facName = (id: string) => { const f = FACULTIES.find((x) => x.id === id); return f ? `${f.ar} - ${f.city}` : id; };
const trackLabel = (id: string) => DEPARTMENTS.find((d) => d.id === id)?.ar || PROGRAMS.find((d) => d.id === id)?.ar || id;

/* Name, academic data and password, each saved on its own. */
function AccountDetails() {
    const session = useAuth();
    const u = session?.user;
    const [name, setName] = React.useState(u?.fullName || '');
    const [faculty, setFaculty] = React.useState(u?.faculty || '');
    const isProg = !!u?.department && PROGRAMS.some((x) => x.id === u.department);
    const [category, setCategory] = React.useState<'basic' | 'special'>(isProg ? 'special' : 'basic');
    const [dept, setDept] = React.useState(u?.department || '');
    const [year, setYear] = React.useState(u?.year ? String(u.year) : '');
    const [track, setTrack] = React.useState(u?.track || '');
    const [pw, setPw] = React.useState('');
    const [pw2, setPw2] = React.useState('');
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ k: string; ok: boolean; t: string } | null>(null);
    if (!u) return null;

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? programsFor(faculty) : depts;
    /* Tracks (شعب) come only from the bylaw for the chosen department and year. */
    const bylawTracks = category === 'basic' && dept && year
        ? bylawTracksFor(faculty, dept, Number(year))
        : [];
    const run = async (k: string, fn: () => Promise<void>, done: string) => {
        setBusy(k); setMsg(null);
        try { await fn(); setMsg({ k, ok: true, t: done }); }
        catch (ex) { setMsg({ k, ok: false, t: ex instanceof Error ? ex.message : 'تعذر الحفظ. أعد المحاولة.' }); }
        finally { setBusy(''); }
    };
    const saveName = () => {
        if (name.trim().length < 3) { setMsg({ k: 'name', ok: false, t: 'اكتب اسمك الكامل (٣ أحرف على الأقل).' }); return; }
        run('name', () => updateProfile({ fullName: name.trim() }), 'تم حفظ الاسم.');
    };
    const saveAcademic = () => {
        if (!faculty || !dept || !year) { setMsg({ k: 'acad', ok: false, t: 'اختر الكلية والقسم أو البرنامج والسنة.' }); return; }
        const tr = bylawTracks.some((t) => t.track === track) ? track : null;
        if (bylawTracks.length > 0 && !tr) { setMsg({ k: 'acad', ok: false, t: 'اختر شعبتك.' }); return; }
        run('acad', () => updateProfile({ faculty, department: dept, year: Number(year), track: tr }), 'تم حفظ بياناتك الدراسية.');
    };
    const clearAcademic = () => run('acad', async () => {
        await updateProfile({ faculty: null, department: null, year: null, track: null });
        setFaculty(''); setDept(''); setYear(''); setTrack('');
    }, 'تم مسح بياناتك الدراسية.');
    const savePw = () => {
        if (pw.length < 8) { setMsg({ k: 'pw', ok: false, t: 'كلمة المرور ٨ أحرف على الأقل.' }); return; }
        if (pw !== pw2) { setMsg({ k: 'pw', ok: false, t: 'كلمتا المرور غير متطابقتين.' }); return; }
        run('pw', async () => { await changePassword(pw); setPw(''); setPw2(''); }, 'تم تغيير كلمة المرور.');
    };
    const note = (k: string) => msg && msg.k === k && <div className={msg.ok ? 'azu-admin-ok' : 'azu-auth-err'} role={msg.ok ? 'status' : 'alert'}>{msg.t}</div>;
    const sel = 'azu-input';

    return <>
        <div className="azu-account-block">
            <h3 className="azu-account-h">بياناتي الدراسية</h3>
            {u.faculty && u.department && u.year
                ? <p className="azu-auth-note">{facName(u.faculty)} · {trackLabel(u.department)} · {YEAR_NAMES[u.year]}{u.track ? ` · شعبة ${u.track}` : ''}</p>
                : <p className="azu-auth-note">لم تُضف بياناتك الدراسية بعد. أضفها لتظهر هنا.</p>}
            <label className="azu-field">الكلية
                <select className={sel} value={faculty} onChange={(e) => { setFaculty(e.target.value); setDept(''); setTrack(''); }}>
                    <option value="">اختر…</option>
                    {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} - {f.city}</option>)}
                </select>
            </label>
            <label className="azu-field">النوع
                <select className={sel} value={category} onChange={(e) => { setCategory(e.target.value as 'basic' | 'special'); setDept(''); setTrack(''); }}>
                    <option value="basic">قسم أساسي</option>
                    <option value="special">برنامج متميز</option>
                </select>
            </label>
            <label className="azu-field">{category === 'special' ? 'البرنامج' : 'القسم'}
                <select className={sel} value={dept} onChange={(e) => { setDept(e.target.value); setTrack(''); }} disabled={!faculty}>
                    <option value="">{faculty ? 'اختر…' : 'اختر الكلية أولًا'}</option>
                    {tracks.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
                </select>
            </label>
            <label className="azu-field">السنة الدراسية
                <select className={sel} value={year} onChange={(e) => { setYear(e.target.value); setTrack(''); }}>
                    <option value="">اختر…</option>
                    {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                </select>
            </label>
            {bylawTracks.length > 0 && <label className="azu-field">الشعبة
                <select className={sel} value={track} onChange={(e) => setTrack(e.target.value)}>
                    <option value="">اختر…</option>
                    {bylawTracks.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
                </select>
            </label>}
            {note('acad')}
            <div className="azu-account-actions">
                <button type="button" className="azu-btn azu-btn-primary" disabled={!!busy} onClick={saveAcademic}>{busy === 'acad' ? 'لحظات…' : 'حفظ البيانات الدراسية'}</button>
                
            </div>
        </div>
        <div className="azu-account-block">
            <h3 className="azu-account-h">الاسم</h3>
            <label className="azu-field">الاسم الكامل
                <input className="azu-input" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            {note('name')}
            <button type="button" className="azu-btn azu-btn-primary" disabled={!!busy || name.trim() === (u.fullName || '')} onClick={saveName}>{busy === 'name' ? 'لحظات…' : 'حفظ الاسم'}</button>
        </div>
        <div className="azu-account-block">
            <h3 className="azu-account-h">كلمة المرور</h3>
            <label className="azu-field">كلمة المرور الجديدة
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} />
            </label>
            <label className="azu-field">تأكيد كلمة المرور الجديدة
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} minLength={8} />
            </label>
            {note('pw')}
            <button type="button" className="azu-btn azu-btn-outline" disabled={!!busy || !pw} onClick={savePw}>{busy === 'pw' ? 'لحظات…' : 'تغيير كلمة المرور'}</button>
        </div>
    </>;
}

/* Turn on only after the Supabase Recovery email template sends a numeric code ({{ .Token }}). */
const FORGOT_ENABLED = true;

export function AuthPage() {
    const session = useAuth();
    // The page opens on "دخول" for everyone; "حساب جديد" is one tap away.
    const [mode, setMode] = React.useState<'in' | 'up'>('in');
    const [name, setName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [pw, setPw] = React.useState('');
    const [pw2, setPw2] = React.useState('');
    const [acad, setAcad] = React.useState<Acad>(EMPTY_ACAD);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [unconfirmed, setUnconfirmed] = React.useState(false);
    const [resent, setResent] = React.useState(false);
    const [confirmSent, setConfirmSent] = React.useState(false);
    const [code, setCode] = React.useState('');
    const [codeMsg, setCodeMsg] = React.useState('');
    /* Supabase allows one code per account every 60 seconds, so the resend button waits too. */
    const [wait, setWait] = React.useState(0);
    React.useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
    React.useEffect(() => { if (confirmSent) setWait(60); }, [confirmSent]);
    /* Forgot password: 'email' -> 'code' -> 'new'. */
    const [reset, setReset] = React.useState<null | 'email' | 'code' | 'new'>(null);
    const [rTok, setRTok] = React.useState<{ at: string; rt: string } | null>(null);

    if (session) {
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">STUDENT ACCOUNT</div>
            <h1 className="azu-title">حسابي</h1>
            <div className="azu-auth-card" dir="auto">
                <div className="azu-auth-user">
                    <AvatarEditor />
                    <div>
                        <div className="azu-auth-name">{session.user.fullName || 'طالب'}</div>
                        <div className="azu-auth-mail">{session.user.email}</div>
                    </div>
                    {session.user.role === 'admin' && <span className="azu-tag">مشرف</span>}
                </div>
                <AdminLink />
                <AccountDetails />
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => signOut()}>تسجيل الخروج</button>
            </div>
        </section>;
    }

    if (reset) {
        const back = () => { setReset(null); setErr(''); setCodeMsg(''); setCode(''); setPw(''); setPw2(''); setRTok(null); setMode('in'); };
        const sendCode = async (first: boolean) => {
            setErr(''); setCodeMsg('');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr('اكتب بريدًا إلكترونيًا صحيحًا، مثل name@gmail.com.'); return; }
            setBusy(true);
            try {
                await requestPasswordReset(email.trim());
                setWait(60); setReset('code');
                setCodeMsg(first ? 'لو البريد مسجل عندنا هيوصلك كود خلال دقيقة. راجع صندوق Spam أيضًا.' : 'لو البريد مسجل عندنا هيوصلك كود جديد. راجع صندوق Spam أيضًا.');
            } catch (ex) { setWait(60); setErr(ex instanceof Error && ex.message ? ex.message : 'تعذر الإرسال الآن. أعد المحاولة بعد قليل.'); }
            finally { setBusy(false); }
        };
        const checkCode = async () => {
            setErr(''); setCodeMsg('');
            if (code.replace(/\D/g, '').length < 6) { setErr('اكتب الكود المكوّن من الأرقام المرسل إلى بريدك.'); return; }
            setBusy(true);
            try { setRTok(await verifyResetCode(email.trim(), code)); setReset('new'); setPw(''); setPw2(''); }
            catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر إتمام العملية. أعد المحاولة.'); }
            finally { setBusy(false); }
        };
        const saveNew = async () => {
            setErr('');
            if (pw.length < 8) { setErr('كلمة المرور ٨ أحرف على الأقل.'); return; }
            if (pw !== pw2) { setErr('كلمتا المرور غير متطابقتين.'); return; }
            if (!rTok) { setErr('انتهت الجلسة. ابدأ من جديد.'); return; }
            setBusy(true);
            try { await setNewPasswordWithToken(rTok, pw); setReset(null); setPw(''); setPw2(''); setCode(''); setRTok(null); }
            catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر حفظ كلمة المرور. أعد المحاولة.'); }
            finally { setBusy(false); }
        };
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">STUDENT ACCOUNT</div>
            <h1 className="azu-title">{reset === 'new' ? 'كلمة مرور جديدة' : 'استعادة كلمة المرور'}</h1>
            <div className="azu-auth-card" dir="auto">
                {reset === 'email' && <>
                    <p className="azu-auth-note">اكتب بريدك وهنبعتلك كود مكوّن من أرقام لتغيير كلمة المرور.</p>
                    <label className="azu-field">البريد الإلكتروني
                        <input className="azu-input" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); sendCode(true); } }} placeholder="name@example.com" />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => sendCode(true)}>{busy ? 'لحظات…' : 'إرسال الكود'}</button>
                </>}
                {reset === 'code' && <>
                    <p className="azu-auth-note">اكتب الكود المرسل إلى <bdi>{email}</bdi>.</p>
                    <label className="azu-field">الكود
                        <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); checkCode(); } }} />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    {codeMsg && <p className="azu-auth-note">{codeMsg}</p>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={checkCode}>{busy ? 'لحظات…' : 'تأكيد الكود'}</button>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={busy || wait > 0} onClick={() => sendCode(false)}>{wait > 0 ? `إرسال كود جديد بعد ${wait} ثانية` : 'إرسال كود جديد'}</button>
                </>}
                {reset === 'new' && <>
                    <label className="azu-field">كلمة المرور الجديدة
                        <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} />
                    </label>
                    <label className="azu-field">تأكيد كلمة المرور
                        <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveNew(); } }} minLength={8} />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={saveNew}>{busy ? 'لحظات…' : 'حفظ كلمة المرور'}</button>
                </>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={back}>العودة لتسجيل الدخول</button>
            </div>
        </section>;
    }

    if (confirmSent) {
        const doVerify = async () => {
            setErr('');
            if (code.replace(/\D/g, '').length < 6) { setErr('اكتب الكود المكوّن من الأرقام المرسل إلى بريدك.'); return; }
            setBusy(true);
            try { await verifyCode(email.trim(), code); }
            catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر إتمام العملية. أعد المحاولة، وإن تكرر ذلك تواصل معنا من صفحة اتصل بنا.'); }
            finally { setBusy(false); }
        };
        const doResend = async () => {
            setErr(''); setCodeMsg(''); setBusy(true);
            try { await resendConfirmation(email.trim()); setCodeMsg('أرسلنا كودًا جديدًا إلى بريدك. راجع صندوق Spam أيضًا.'); setWait(60); }
            catch (ex) { setWait(60); setErr(`${ex instanceof Error && ex.message ? ex.message : 'تعذر الإرسال الآن.'} الكود الأول اللي وصلك لسه صالح، وراجع صندوق Spam.`); }
            finally { setBusy(false); }
        };
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">STUDENT ACCOUNT</div>
            <h1 className="azu-title">أدخل كود التأكيد</h1>
            <div className="azu-auth-card" dir="auto">
                <p className="azu-auth-note">أرسلنا كودًا من الأرقام إلى <bdi>{email}</bdi>. اكتبه هنا لتفعيل حسابك.</p>
                <label className="azu-field">كود التأكيد
                    <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={10} value={code}
                        onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doVerify(); } }} />
                </label>
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                {codeMsg && <p className="azu-auth-note">{codeMsg}</p>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={doVerify}>{busy ? 'لحظات…' : 'تأكيد'}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy || wait > 0} onClick={doResend}>{wait > 0 ? `إرسال كود جديد بعد ${wait} ثانية` : 'إرسال كود جديد'}</button>
                <p className="azu-auth-note">لو الكود ما وصلش، استنى دقيقة وراجع صندوق Spam أو الترويجات قبل ما تطلب كودًا جديدًا.</p>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => { setConfirmSent(false); setCode(''); setErr(''); setCodeMsg(''); setPw(''); setPw2(''); setMode('up'); }}>كتبت بريدي غلط؟ عدّله</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setConfirmSent(false); setCode(''); setErr(''); setMode('in'); }}>العودة لتسجيل الدخول</button>
            </div>
        </section>;
    }

    /* NOTE: the File viewer iframe sandbox blocks form submit events
       (no allow-forms), so the button is type=button + onClick and Enter
       is handled via onKeyDown — never rely on <form> submission. */
    const submit = async () => {
        setErr('');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr('اكتب بريدًا إلكترونيًا صحيحًا، مثل name@gmail.com.'); return; }
        if (!pw) { setErr('اكتب كلمة المرور.'); return; }
        if (mode === 'up') {
            if (name.trim().length < 3) { setErr('اكتب اسمك الكامل.'); return; }
            if (pw.length < 8) { setErr('كلمة المرور ٨ أحرف على الأقل.'); return; }
            if (pw !== pw2) { setErr('كلمتا المرور غير متطابقتين.'); return; }
            const ae = acadError(acad);
            if (ae) { setErr(ae); return; }
        }
        setBusy(true);
        try {
            if (mode === 'in') await signIn(email.trim(), pw);
            else {
                savePending(email.trim(), acad);
                const r = await signUp(name.trim(), email.trim(), pw);
                if (r === 'confirm') setConfirmSent(true);
                else if (r === 'exists') { setMode('in'); setPw(''); setPw2(''); setErr(FORGOT_ENABLED ? 'هذا البريد مسجل بالفعل. سجّل دخولك، أو اضغط "نسيت كلمة المرور؟" لو نسيتها.' : 'هذا البريد مسجل بالفعل. سجّل دخولك بدل إنشاء حساب جديد.'); }
            }
        } catch (ex) {
            const e = ex as Error & { code?: string };
            setErr(e instanceof Error ? e.message : 'تعذر إتمام العملية. أعد المحاولة، وإن تكرر ذلك تواصل معنا من صفحة اتصل بنا.');
            const notConfirmed = (e.code || '').includes('email_not_confirmed');
            setUnconfirmed(notConfirmed);
            if (notConfirmed && mode === 'in') { setErr(''); setCodeMsg('حسابك لسه ما اتأكدش. اكتب الكود اللي وصلك على بريدك، أو اضغط "كود جديد".'); setConfirmSent(true); }
            setResent(false);
        } finally { setBusy(false); }
    };
    const onEnter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">STUDENT ACCOUNT</div>
        <h1 className="azu-title">{mode === 'in' ? 'تسجيل الدخول' : 'حساب جديد'}</h1>
        <div className="azu-auth-card" dir="auto">
            <div className="azu-auth-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'in'} className={`azu-auth-tab${mode === 'in' ? ' is-on' : ''}`} onClick={() => { setMode('in'); setErr(''); }}>دخول</button>
                <button type="button" role="tab" aria-selected={mode === 'up'} className={`azu-auth-tab${mode === 'up' ? ' is-on' : ''}`} onClick={() => { setMode('up'); setErr(''); }}>حساب جديد</button>
            </div>
            <form className="azu-form" onSubmit={(e) => e.preventDefault()}>
                {mode === 'up' && <label className="azu-field">الاسم الكامل
                    <input className="azu-input" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter} placeholder="مثال: أحمد محمد علي" required />
                </label>}
                <label className="azu-field">البريد الإلكتروني
                    <input className="azu-input" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={onEnter} placeholder="name@example.com" required />
                </label>
                <label className="azu-field">كلمة المرور
                    <input className="azu-input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={onEnter} required minLength={8} />
                </label>
                {mode === 'up' && <label className="azu-field">تأكيد كلمة المرور
                    <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} onKeyDown={onEnter} required minLength={8} />
                </label>}
                {mode === 'up' && <AcademicFields v={acad} set={setAcad} />}
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                {unconfirmed && !resent && <button type="button" className="azu-btn azu-btn-outline" disabled={busy}
                    onClick={async () => { setBusy(true); try { await resendConfirmation(email.trim()); setErr(''); setUnconfirmed(false); setConfirmSent(true); } catch { setErr('تعذر الإرسال الآن؛ أعد المحاولة بعد قليل.'); } finally { setBusy(false); } }}>
                    إعادة إرسال بريد التأكيد
                </button>}
                {unconfirmed && resent && <p className="azu-auth-note">تم إرسال بريد التأكيد مرة أخرى إلى <bdi>{email}</bdi>. افتحه وخد منه رمز التأكيد وادخله هنا، وبعدها سجّل دخولك.</p>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>
                    {busy ? 'لحظات…' : mode === 'in' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
                </button>
                {FORGOT_ENABLED && mode === 'in' && <button type="button" className="azu-auth-link" onClick={() => { setErr(''); setCodeMsg(''); setCode(''); setReset('email'); }}>نسيت كلمة المرور؟</button>}
            </form>
            <p className="azu-auth-fine">بالتسجيل أنت توافق على استخدام بريدك لإنشاء حسابك على المنصة فقط.</p>
        </div>
        
    </section>;
}
