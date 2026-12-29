import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth, getAuth, signOut, signOutAllDevices, signOutOtherDevices, uploadAvatar, removeAvatar, updateProfile, changePassword, isReauthError, sessionAal } from './auth';
import { isHeic, toDisplayable, HEIC_FAIL_EN, HEIC_FAIL_AR } from './heic';
import { pwnedCount } from './pwned';
import { bylawTracksFor } from './bylaw';
import { DEPARTMENTS, PROGRAMS, programsFor, FACULTIES, YEAR_NAMES } from './data';
import { myGrants, listRequests } from './admin';
import { rpc, rest } from './api';
import { Avatar, downscaleAvatar } from './Avatar';
import { humanErr } from './errs';
import { useLang, t, readLang } from './i18n';
import { pickLang, cityLabel } from './labels';
import { plural } from './plural';
import { MyAcademicChange } from './ProfileChange';
import { TermPointsCard } from './TermReview';
import { ACC_AR } from './ar3';
import { PW_MIN, pwOk, PasswordMeter } from './PasswordRules';

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/* Every avatar failure says what happened and what to do next, in both languages. */
function avatarErrText(ex: unknown): string {
    const code = (ex as Error)?.message || '';
    if (code === 'AVATAR_STORAGE_DOWN') return pickLang('The photo service is not answering right now. Your account is fine. Try again in a few minutes, and if it keeps failing tell us from the Contact us page.', 'خدمة حفظ الصور مش متاحة دلوقتي. حسابك سليم. جرّب تاني بعد شوية، ولو المشكلة كملت كلّمنا من صفحة اتصل بنا.');
    if (code === 'AVATAR_TOO_BIG') return pickLang('The photo is too large for storage. Choose a smaller picture.', 'الصورة كبيرة على التخزين. اختار صورة أصغر.');
    if (code === 'AVATAR_TYPE') return pickLang('That picture type is not accepted. Use JPG, PNG or WebP. An iPhone HEIC photo is converted for you automatically.', 'نوع الصورة ده مش مقبول. استخدم JPG أو PNG أو WebP. وصور الـHEIC من الآيفون بتتحول لوحدها.');
    if (code === 'AVATAR_AUTH' && sessionAal() !== 'aal2') return pickLang('Saving the photo needs two-step verification. Your session is fine. Confirm the code from your authenticator app, then try again.', 'حفظ الصورة محتاج تأكيد بخطوتين. جلستك سليمة. أكّد الكود من تطبيق المصادقة وجرّب تاني.');
    if (code === 'AVATAR_AUTH') return pickLang('Saving the photo was refused because of your session level, not because your session ended. If you are an admin, confirm the two-step code from your authenticator app and try again; otherwise sign in again and retry.', 'حفظ الصورة اترفض بسبب مستوى تأكيد الجلسة، مش لأنها خلصت. لو أنت أدمن، أكّد الكود من تطبيق المصادقة وجرّب تاني؛ غير كده سجّل دخول من جديد وجرّب.');
    if (code === 'AVATAR_SESSION') return pickLang('Your session ended. Sign in again to change your photo.', 'جلستك خلصت. ادخل تاني تغيّر صورتك.');
    return pickLang('The photo was not saved. Check your connection and try again, and if it keeps failing tell us from the Contact us page.', 'الصورة ماتحفظتش. اتأكد من النت وجرّب تاني، ولو المشكلة كملت كلّمنا من صفحة اتصل بنا.');
}

function AvatarEditor() {
    useLang();
    const session = useAuth();
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    /* الحالة دي فوق شرط الخروج: hook بعد return مبكر بيتنفّذ في رسمة ومش في التانية،
       فترتيب الـhooks بيتغيّر والصفحة بتقع لما الجلسة تظهر أو تختفي. */
    const [askRemove, setAskRemove] = React.useState(false);
    if (!session) return null;

    const pick = () => inputRef.current?.click();
    const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files?.[0];
        e.target.value = '';
        if (!picked) return;
        setErr('');
        /* A phone photo may be HEIC, which no browser can draw: convert it here first. */
        let f = picked;
        if (isHeic(picked)) {
            setBusy(true);
            try { f = await toDisplayable(picked); }
            catch { setBusy(false); setErr(pickLang(HEIC_FAIL_EN, HEIC_FAIL_AR)); return; }
        }
        if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)) { setErr(pickLang('Choose an image (JPG, PNG or WebP).', ACC_AR.errImage)); setBusy(false); return; }
        if (f.size > MAX_PHOTO_BYTES) { setErr(pickLang('The image is larger than 8 MB.', ACC_AR.errImageSize)); return; }
        setBusy(true);
        try {
            const blob = await downscaleAvatar(f);
            await uploadAvatar(blob);
        } catch (ex) {
            setErr(avatarErrText(ex));
        } finally { setBusy(false); }
    };
    const remove = async () => {
        setAskRemove(false);
        setBusy(true);
        setErr('');
        try { await removeAvatar(); } catch { setErr(pickLang('Could not remove the image. Try again.', ACC_AR.errRemove)); }
        finally { setBusy(false); }
    };

    return <div className="azu-avatar-wrap">
        <span className="azu-avatar-lg"><Avatar size={64} /></span>
        <button type="button" className="azu-avatar-edit" aria-label={pickLang('Change photo', ACC_AR.changePhoto)} disabled={busy} onClick={pick}>
            <Icon name="camera" size={13} />
        </button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,.heic,.heif" hidden onChange={onFile} />
        {session.user.avatarPath && <button type="button" className="azu-avatar-del" disabled={busy} onClick={() => setAskRemove(true)}>{pickLang('Remove', ACC_AR.remove)}</button>}
        {askRemove && <div className="azu-modal-back" role="presentation" onClick={() => setAskRemove(false)}>
            <div className="azu-modal" role="alertdialog" aria-modal="true" dir="auto" onClick={(e) => e.stopPropagation()}>
                <h3 className="azu-admin-h">{pickLang('Remove the photo?', ACC_AR.removePhoto)}</h3>
                <p className="azu-admin-note">{pickLang('Your profile photo will be deleted. You can upload a new one at any time.', ACC_AR.removePhotoNote)}</p>
                <div className="azu-modal-actions">
                    <button type="button" className="azu-btn azu-btn-danger" onClick={remove}>{pickLang('Yes, remove', ACC_AR.yesRemove)}</button>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => setAskRemove(false)}>{pickLang('Cancel', ACC_AR.cancel)}</button>
                </div>
            </div>
        </div>}
        {busy && <span className="azu-avatar-busy">{pickLang('One moment…', ACC_AR.oneMoment)}</span>}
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
    return <p><Link to="/admin" className="azu-btn azu-btn-primary"><Icon name="shield" size={15} /> {pickLang('Admin panel', 'لوحة الإدارة')}{pendingN > 0 && <span className="azu-admin-badge" style={{ marginInlineStart: 8 }} aria-label={plural(pendingN,
                        { one: '{n} request waiting for your approval', other: '{n} requests waiting for your approval' },
                        { one: 'طلب واحد مستني موافقتك', two: 'طلبين مستنيين موافقتك', few: '{n} طلبات مستنية موافقتك', many: '{n} طلب مستني موافقتك' })}>{pendingN}</span>}</Link></p>;
}


/* The account page follows the site language: it used to print the Arabic name and the
   Arabic city even in the English interface. */
const facName = (id: string) => { const f = FACULTIES.find((x) => x.id === id); return f ? `${pickLang(f.en, f.ar)} - ${cityLabel(f.city)}` : id; };
const trackLabel = (id: string) => { const d = DEPARTMENTS.find((x) => x.id === id) || PROGRAMS.find((x) => x.id === id); return d ? pickLang(d.en, d.ar) : id; };

/* Name, academic data and password, each saved on its own. */
function AccountDetails() {
    useLang();
    const session = useAuth();
    const u = session?.user;
    const [name, setName] = React.useState(u?.fullName || '');
    const [faculty, setFaculty] = React.useState(u?.faculty || '');
    const isProg = !!u?.department && PROGRAMS.some((x) => x.id === u.department);
    const [category, setCategory] = React.useState<'basic' | 'special'>(isProg ? 'special' : 'basic');
    const [dept, setDept] = React.useState(u?.department || '');
    const [year, setYear] = React.useState(u?.year ? String(u.year) : '');
    const [track, setTrack] = React.useState(u?.track || '');
    const [curPw, setCurPw] = React.useState('');
    /* Set when the server refused the change because the session is older than the
       24 hour window: the screen then offers signing out and back in as the way on. */
    const [reauth, setReauth] = React.useState(false);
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
        catch (ex) { setMsg({ k, ok: false, t: humanErr(ex, pickLang('Could not save. Try again.', ACC_AR.errSave)) }); }
        finally { setBusy(''); }
    };
    const saveName = () => {
        if (name.trim().length < 3) { setMsg({ k: 'name', ok: false, t: pickLang('Enter your full name (at least 3 characters).', ACC_AR.errNameShort) }); return; }
        run('name', () => updateProfile({ fullName: name.trim() }), pickLang('Name saved.', ACC_AR.savedName));
    };
    const saveAcademic = () => {
        if (!faculty || !dept || !year) { setMsg({ k: 'acad', ok: false, t: pickLang('Choose the faculty, the department or program, and the year.', ACC_AR.errAcad) }); return; }
        /* undefined, not null: null asks the database to clear the track and it refuses. */
        const tr = bylawTracks.some((t) => t.track === track) ? track : undefined;
        if (bylawTracks.length > 0 && !tr) { setMsg({ k: 'acad', ok: false, t: pickLang('Choose your track.', ACC_AR.errTrack) }); return; }
        run('acad', () => updateProfile({ faculty, department: dept, year: Number(year), track: tr }), pickLang('Your academic details were saved.', ACC_AR.savedAcad));
    };
    const clearAcademic = () => run('acad', async () => {
        await updateProfile({ faculty: null, department: null, year: null, track: null });
        setFaculty(''); setDept(''); setYear(''); setTrack('');
    }, pickLang('Your academic details were cleared.', 'بياناتك الدراسية اتشالت.'));
    const savePw = async () => {
        if (curPw === '') { setMsg({ k: 'pw', ok: false, t: pickLang('Enter your current password first.', ACC_AR.errPwCurrent) }); return; }
        if (!pwOk(pw)) { setMsg({ k: 'pw', ok: false, t: pickLang(`Use at least ${PW_MIN} characters with a letter and a number.`, ACC_AR.errPwPolicy) }); return; }
        if (pw !== pw2) { setMsg({ k: 'pw', ok: false, t: pickLang('The two passwords do not match.', ACC_AR.errPwMatch) }); return; }
        setReauth(false);
        setBusy('pw'); setMsg(null);
        try {
            /* Same breach check as sign-up, so a change cannot put back a password that is
               already in a public leak. The Worker repeats it on the server. */
            const seen = await pwnedCount(pw);
            if (seen > 0) { setMsg({ k: 'pw', ok: false, t: pickLang('This password has appeared in known data breaches. Choose a different one that you have not used on any other site.', 'كلمة السر دي ظهرت في تسريبات معروفة. اختار كلمة سر تانية مش مستخدمة في أي موقع تاني.') }); return; }
            await changePassword(pw, curPw);
            /* The reset flow already ends the other sessions; a change from this
               page must do the same, or a device signed in with the old password
               keeps working after the student changed it to lock it out. */
            const others = await signOutOtherDevices(getAuth()?.access_token || '');
            setPw(''); setPw2(''); setCurPw('');
            setMsg({ k: 'pw', ok: true, t: others
                ? pickLang('Password changed. Every other device signed in to this account has been signed out.', 'تم تغيير كلمة السر، وقفلنا الجلسات على أي جهاز تاني كان فاتح حسابك.')
                : pickLang('Password changed. We could not sign out the other devices, so sign out there if the old password still works.', 'تم تغيير كلمة السر. بس مش قادرين نقفل الأجهزة التانية، فاعمل خروج منها لو الباسورد القديم لسه شغال.') });
        } catch (ex) {
            if (isReauthError(ex)) { setReauth(true); return; }
            setMsg({ k: 'pw', ok: false, t: humanErr(ex, pickLang('Could not save. Try again.', ACC_AR.errSave)) });
        } finally { setBusy(''); }
    };
    const note = (k: string) => msg && msg.k === k && <div className={msg.ok ? 'azu-admin-ok' : 'azu-auth-err'} role={msg.ok ? 'status' : 'alert'}>{msg.t}</div>;
    const sel = 'azu-input';

    return <>
        <div className="azu-account-block">
            <h3 className="azu-account-h">{pickLang('My academic details', ACC_AR.myAcad)}</h3>
            {u.faculty && u.department && u.year
                ? <p className="azu-auth-note">{facName(u.faculty)} · {trackLabel(u.department)} · {YEAR_NAMES[u.year]}{u.track
                    ? (readLang() === 'en'
                        ? <bdi dir="rtl" style={{ display: 'block' }}>{u.track}</bdi>
                        : ` · ${pickLang('Track', ACC_AR.trackWord)} ${u.track}`)
                    : ''}</p>
                : <p className="azu-auth-note">{pickLang('You have not added your academic details yet. Add them to see them here.', ACC_AR.noAcad)}</p>}
            {!(u.faculty && u.department && u.year) && <>
            <label className="azu-field">{pickLang('Faculty', ACC_AR.faculty)}
                <select className={sel} value={faculty} onChange={(e) => { setFaculty(e.target.value); setDept(''); setTrack(''); }}>
                    <option value="">{pickLang('Choose…', ACC_AR.choose)}</option>
                    {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} - {cityLabel(f.city)}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Type', ACC_AR.kind)}
                <select className={sel} value={category} onChange={(e) => { setCategory(e.target.value as 'basic' | 'special'); setDept(''); setTrack(''); }}>
                    <option value="basic">{pickLang('Core department', ACC_AR.coreDept)}</option>
                    <option value="special">{pickLang('Special programme', ACC_AR.specialProg)}</option>
                </select>
            </label>
            <label className="azu-field">{category === 'special' ? pickLang('Program', ACC_AR.program) : pickLang('Department', ACC_AR.department)}
                <select className={sel} value={dept} onChange={(e) => { setDept(e.target.value); setTrack(''); }} disabled={!faculty}>
                    <option value="">{faculty ? pickLang('Choose…', ACC_AR.choose) : pickLang('Choose the faculty first', ACC_AR.chooseFacultyFirst)}</option>
                    {tracks.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Academic year', ACC_AR.year)}
                <select className={sel} value={year} onChange={(e) => { setYear(e.target.value); setTrack(''); }}>
                    <option value="">{pickLang('Choose…', ACC_AR.choose)}</option>
                    {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                </select>
            </label>
            {bylawTracks.length > 0 && <label className="azu-field">{pickLang('Track', ACC_AR.track)}
                <select className={sel} value={track} onChange={(e) => setTrack(e.target.value)}>
                    <option value="">{pickLang('Choose…', ACC_AR.choose)}</option>
                    {bylawTracks.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
                </select>
            </label>}
            {note('acad')}
            <div className="azu-account-actions">
                <button type="button" className="azu-btn azu-btn-primary" disabled={!!busy} onClick={saveAcademic}>{busy === 'acad' ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Save academic details', ACC_AR.saveAcad)}</button>
            </div>
            </>}
            {u.faculty && u.department && u.year && <p className="azu-auth-note" dir={readLang() === 'ar' ? 'rtl' : 'ltr'}>{pickLang('These details are locked. Use a change request below if something is wrong.', 'البيانات دي مقفولة. لو فيها حاجة غلط، استخدم طلب التغيير تحت.')}</p>}
        </div>
        {u.faculty && u.department && u.year && <MyAcademicChange />}
        {/* ٢٨ ديسمبر (طلب المستخدم): قسم «طالب ولا خريج؟» اتشال من الواجهة.
            بيانات الحساب زي ما هي: مفيش أي تغيير في kind ولا في الصفوف.
            profile_set_kind سايبها في القاعدة زي ما هي. */}
        <div className="azu-account-block">
            <h3 className="azu-account-h">{pickLang('Name', ACC_AR.nameHead)}</h3>
            <label className="azu-field">{pickLang('Full name', ACC_AR.fullName)}
                <input className="azu-input" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            {note('name')}
            <button type="button" className="azu-btn azu-btn-primary" disabled={!!busy || name.trim() === (u.fullName || '')} onClick={saveName}>{busy === 'name' ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Save name', ACC_AR.saveName)}</button>
        </div>
        <div className="azu-account-block">
            <h3 className="azu-account-h">{pickLang('Password', ACC_AR.pwHead)}</h3>
            <label className="azu-field">{pickLang('Current password', ACC_AR.curPw)}
                <input className="azu-input" type="password" autoComplete="current-password" dir="ltr" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
            </label>
            <label className="azu-field">{pickLang('New password', ACC_AR.newPw)}
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} minLength={PW_MIN} />
            </label>
            {pw && <PasswordMeter pw={pw} />}
            <label className="azu-field">{pickLang('Confirm new password', ACC_AR.confirmPw)}
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} minLength={8} />
            </label>
            {note('pw')}
            {reauth && <div className="azu-auth-stack">
                <div className="azu-auth-err" role="alert" dir="auto">{pickLang('Your password was not changed. For your security, sign out and sign in again, then change it.', 'كلمة السر ما اتغيّرتش. عشان أمانك، اعمل خروج وادخل تاني، وبعد كده غيّرها.')}</div>
                <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setReauth(false); setPw(''); setPw2(''); setCurPw(''); signOut(); try { window.scrollTo(0, 0); } catch { /* ignore */ } }}>{pickLang('Sign out and sign in again', 'اعمل خروج وادخل تاني')}</button>
            </div>}
            <button type="button" className="azu-btn azu-btn-outline" disabled={!!busy || !pw} onClick={savePw}>{busy === 'pw' ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Change password', ACC_AR.changePw)}</button>
        </div>
        <div className="azu-account-block">
            <h3 className="azu-account-h">{pickLang('Sessions', 'الجلسات')}</h3>
            <p className="azu-auth-note">{pickLang('Signing out of all devices ends every session on your account, including this browser. Use it if you signed in on a device that is not yours.', 'الخروج من كل الأجهزة بينهي كل الجلسات على حسابك، بما فيها المتصفح ده. استخدمه لو دخلت من جهاز مش بتاعك.')}</p>
            <button type="button" className="azu-btn azu-btn-outline" disabled={!!busy} onClick={() => run('all', async () => { await signOutAllDevices(); }, pickLang('Every device has been signed out.', 'كل الأجهزة اتعملها خروج.'))}>
                {busy === 'all' ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Sign out of all devices', 'الخروج من كل الأجهزة')}
            </button>
        </div>
    </>;
}


/* السويتش بين طالب وخريج: الخريج بيسيب سنة التخرج، والرجوع لطالب بيتأكد إن البيانات
   الدراسية كاملة. التحقق كله في الداتابيز (profile_set_kind) مش في الشاشة. */
const KIND_GRAD_YEARS: number[] = Array.from({ length: new Date().getFullYear() - 1989 }, (_, i) => new Date().getFullYear() - i);

function StudentAlumniCard() {
    useLang();
    const session = useAuth();
    const [cur, setCur] = React.useState<'student' | 'alumni' | null>(null);
    const [pick, setPick] = React.useState<'student' | 'alumni'>('student');
    const [grad, setGrad] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState<{ ok: boolean; t: string } | null>(null);

    React.useEffect(() => {
        if (!session) return;
        let on = true;
        rest(`/profiles?select=account_kind,id&id=eq.${session.user.id}`)
            .then((r) => (r.ok ? r.json() : []))
            .then((rows: { account_kind?: string | null }[]) => {
                if (!on) return;
                const k = rows?.[0]?.account_kind === 'alumni' ? 'alumni' : 'student';
                setCur(k); setPick(k);
            })
            .catch(() => { if (on) setCur('student'); });
        return () => { on = false; };
    }, [session]);

    if (!session) return null;
    const save = async () => {
        setBusy(true); setMsg(null);
        try {
            await rpc('profile_set_kind', { p_kind: pick, p_grad_year: pick === 'alumni' ? grad : null });
            setCur(pick);
            setMsg({ ok: true, t: pick === 'alumni'
                ? pickLang('Your account is now a graduate account. The graduate section and the graduate data form are open for you.', 'حسابك بقى حساب خريج. قسم الخريجين وبيانات الخريجين اتفتحوا لك.')
                : pickLang('Your account is a student account again.', 'حسابك رجع حساب طالب.') });
        } catch (ex) {
            setMsg({ ok: false, t: humanErr(ex, pickLang('The change was not saved. Try again.', 'التغيير ما اتحفظش. جرّب تاني.')) });
        } finally { setBusy(false); }
    };

    return <div className="azu-account-block">
        <h3 className="azu-account-h">{pickLang('Student or graduate', 'طالب ولا خريج؟')}</h3>
        <p className="azu-auth-note">{pickLang('Switch this when you finish your studies. A graduate account opens the graduate section and asks for your graduation year.', 'بدّل هنا لما تخلص دراستك. حساب الخريج بيفتح قسم الخريجين وبياخد سنة التخرج.')}</p>
        <div className="azu-account-actions" role="group" aria-label={pickLang('Account kind', 'نوع الحساب')}>
            <button type="button" className={`azu-btn ${pick === 'student' ? 'azu-btn-primary' : 'azu-btn-outline'}`} aria-pressed={pick === 'student'} onClick={() => setPick('student')} disabled={busy}>{pickLang('Student', 'طالب')}</button>
            <button type="button" className={`azu-btn ${pick === 'alumni' ? 'azu-btn-primary' : 'azu-btn-outline'}`} aria-pressed={pick === 'alumni'} onClick={() => setPick('alumni')} disabled={busy}>{pickLang('Graduate', 'خريج')}</button>
        </div>
        {pick === 'alumni' && <label className="azu-field">{pickLang('Graduation year', 'سنة التخرج')}
            <select className="azu-input" value={grad} onChange={(e) => setGrad(e.target.value)}>
                <option value="">{pickLang('Choose…', 'اختار…')}</option>
                {KIND_GRAD_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
        </label>}
        {msg && <div className={msg.ok ? 'azu-admin-ok' : 'azu-auth-err'} role={msg.ok ? 'status' : 'alert'}>{msg.t}</div>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy || pick === cur || (pick === 'alumni' && !grad)} onClick={save}>
            {busy ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Save', 'حفظ')}
        </button>
    </div>;
}

export function AccountPage() {
    useLang();
    const session = useAuth();
    if (!session) return null;
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{pickLang('STUDENT ACCOUNT', ACC_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('My account', ACC_AR.myAccount)}</h1>
        <div className="azu-auth-card azu-auth-stack" dir="auto">
            <div className="azu-auth-user">
                <AvatarEditor />
                <div>
                    <div className="azu-auth-name">{session.user.fullName || pickLang('Student', ACC_AR.student)}</div>
                    <div className="azu-auth-mail">{session.user.email}</div>
                </div>
                {session.user.role === 'admin' && <span className="azu-tag">{t('adm.role.super')}</span>}
            </div>
            <AdminLink />
            <TermPointsCard />
            <AccountDetails />
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => signOut()}>{pickLang('Sign out', ACC_AR.signOut)}</button>
        </div>
    </section>;
}
