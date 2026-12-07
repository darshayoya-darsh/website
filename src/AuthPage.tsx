import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth, signIn, signUp, signOut, resendConfirmation, requestPasswordReset, verifyResetCode, setNewPasswordWithToken, verifyCode, hasAccountFlag, uploadAvatar, removeAvatar, updateProfile, changePassword } from './auth';
import { bylawTracksFor } from './bylaw';
import { AcademicFields, Acad, EMPTY_ACAD, acadError, savePending } from './AcademicFields';
import { DEPARTMENTS, PROGRAMS, programsFor, FACULTIES, YEAR_NAMES } from './data';
import { myGrants, listRequests } from './admin';
import { Avatar, downscaleAvatar } from './Avatar';
import { humanErr } from './errs';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { ACC_AR } from './ar3';

/* Student sign-in / sign-up page (replaces the قريبًا placeholder at /signin). */

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function AvatarEditor() {
    useLang();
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
        if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)) { setErr(pickLang('Choose an image (JPG, PNG or WebP).', ACC_AR.errImage)); return; }
        if (f.size > MAX_PHOTO_BYTES) { setErr(pickLang('The image is larger than 8 MB.', ACC_AR.errImageSize)); return; }
        setBusy(true);
        try {
            const blob = await downscaleAvatar(f);
            await uploadAvatar(blob);
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not upload the image. Try again.', ACC_AR.errUpload)));
        } finally { setBusy(false); }
    };
    const [askRemove, setAskRemove] = React.useState(false);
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
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" hidden onChange={onFile} />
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
    return <p><Link to="/admin" className="azu-btn azu-btn-primary"><Icon name="shield" size={15} /> Admin panel{pendingN > 0 && <span className="azu-admin-badge" style={{ marginInlineStart: 8 }} aria-label={`${pendingN} requests waiting for your approval`}>{pendingN}</span>}</Link></p>;
}


const facName = (id: string) => { const f = FACULTIES.find((x) => x.id === id); return f ? `${f.ar} - ${f.city}` : id; };
const trackLabel = (id: string) => DEPARTMENTS.find((d) => d.id === id)?.ar || PROGRAMS.find((d) => d.id === id)?.ar || id;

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
        const tr = bylawTracks.some((t) => t.track === track) ? track : null;
        if (bylawTracks.length > 0 && !tr) { setMsg({ k: 'acad', ok: false, t: pickLang('Choose your track.', ACC_AR.errTrack) }); return; }
        run('acad', () => updateProfile({ faculty, department: dept, year: Number(year), track: tr }), pickLang('Your academic details were saved.', ACC_AR.savedAcad));
    };
    const clearAcademic = () => run('acad', async () => {
        await updateProfile({ faculty: null, department: null, year: null, track: null });
        setFaculty(''); setDept(''); setYear(''); setTrack('');
    }, pickLang('Your academic details were cleared.', 'بياناتك الدراسية اتشالت.'));
    const savePw = () => {
        if (pw.length < 8) { setMsg({ k: 'pw', ok: false, t: pickLang('The password must be at least 8 characters.', ACC_AR.errPwShort) }); return; }
        if (pw !== pw2) { setMsg({ k: 'pw', ok: false, t: pickLang('The two passwords do not match.', ACC_AR.errPwMatch) }); return; }
        run('pw', async () => { await changePassword(pw); setPw(''); setPw2(''); }, pickLang('Password changed.', ACC_AR.savedPw));
    };
    const note = (k: string) => msg && msg.k === k && <div className={msg.ok ? 'azu-admin-ok' : 'azu-auth-err'} role={msg.ok ? 'status' : 'alert'}>{msg.t}</div>;
    const sel = 'azu-input';

    return <>
        <div className="azu-account-block">
            <h3 className="azu-account-h">{pickLang('My academic details', ACC_AR.myAcad)}</h3>
            {u.faculty && u.department && u.year
                ? <p className="azu-auth-note">{facName(u.faculty)} · {trackLabel(u.department)} · {YEAR_NAMES[u.year]}{u.track ? ` · ${pickLang('Track', ACC_AR.trackWord)} ${u.track}` : ''}</p>
                : <p className="azu-auth-note">{pickLang('You have not added your academic details yet. Add them to see them here.', ACC_AR.noAcad)}</p>}
            <label className="azu-field">{pickLang('Faculty', ACC_AR.faculty)}
                <select className={sel} value={faculty} onChange={(e) => { setFaculty(e.target.value); setDept(''); setTrack(''); }}>
                    <option value="">{pickLang('Choose…', ACC_AR.choose)}</option>
                    {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} - {f.city}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Type', ACC_AR.kind)}
                <select className={sel} value={category} onChange={(e) => { setCategory(e.target.value as 'basic' | 'special'); setDept(''); setTrack(''); }}>
                    <option value="basic">{pickLang('Core department', ACC_AR.coreDept)}</option>
                    <option value="special">{pickLang('Distinguished program', ACC_AR.specialProg)}</option>
                </select>
            </label>
            <label className="azu-field">{category === 'special' ? pickLang('Program', ACC_AR.program) : pickLang('Department', ACC_AR.department)}
                <select className={sel} value={dept} onChange={(e) => { setDept(e.target.value); setTrack(''); }} disabled={!faculty}>
                    <option value="">{faculty ? pickLang('Choose…', ACC_AR.choose) : pickLang('Choose the faculty first', ACC_AR.chooseFacultyFirst)}</option>
                    {tracks.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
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
        </div>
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
            <label className="azu-field">{pickLang('New password', ACC_AR.newPw)}
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} />
            </label>
            <label className="azu-field">{pickLang('Confirm new password', ACC_AR.confirmPw)}
                <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} minLength={8} />
            </label>
            {note('pw')}
            <button type="button" className="azu-btn azu-btn-outline" disabled={!!busy || !pw} onClick={savePw}>{busy === 'pw' ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Change password', ACC_AR.changePw)}</button>
        </div>
    </>;
}

/* Turn on only after the Supabase Recovery email template sends a numeric code ({{ .Token }}). */
const FORGOT_ENABLED = true;

export function AuthPage() {
    useLang();
    const session = useAuth();
    // The page opens on "Sign in" for everyone; "New account" is one tap away.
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
            <div className="azu-kicker">{pickLang('STUDENT ACCOUNT', ACC_AR.kicker)}</div>
            <h1 className="azu-title">{pickLang('My account', ACC_AR.myAccount)}</h1>
            <div className="azu-auth-card" dir="auto">
                <div className="azu-auth-user">
                    <AvatarEditor />
                    <div>
                        <div className="azu-auth-name">{session.user.fullName || pickLang('Student', ACC_AR.student)}</div>
                        <div className="azu-auth-mail">{session.user.email}</div>
                    </div>
                    {session.user.role === 'admin' && <span className="azu-tag">{pickLang('Moderator', ACC_AR.moderator)}</span>}
                </div>
                <AdminLink />
                <AccountDetails />
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => signOut()}>{pickLang('Sign out', ACC_AR.signOut)}</button>
            </div>
        </section>;
    }

    if (reset) {
        const back = () => { setReset(null); setErr(''); setCodeMsg(''); setCode(''); setPw(''); setPw2(''); setRTok(null); setMode('in'); };
        const sendCode = async (first: boolean) => {
            setErr(''); setCodeMsg('');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr(pickLang('Enter a valid email address, such as name@gmail.com.', ACC_AR.errEmail)); return; }
            setBusy(true);
            try {
                await requestPasswordReset(email.trim());
                setWait(60); setReset('code');
                setCodeMsg(first ? pickLang('If this email is registered with us, a code will reach you within a minute. Check your Spam folder too.', ACC_AR.codeIfRegistered) : pickLang('If this email is registered with us, a new code will reach you. Check your Spam folder too.', ACC_AR.codeIfRegisteredNew));
            } catch (ex) { setWait(60); setErr(ex instanceof Error && ex.message ? ex.message : pickLang('Could not send right now. Try again in a moment.', ACC_AR.errSend)); }
            finally { setBusy(false); }
        };
        const checkCode = async () => {
            setErr(''); setCodeMsg('');
            if (code.replace(/\D/g, '').length < 6) { setErr(pickLang('Enter the numeric code sent to your email.', ACC_AR.errCode)); return; }
            setBusy(true);
            try { setRTok(await verifyResetCode(email.trim(), code)); setReset('new'); setPw(''); setPw2(''); }
            catch (ex) { setErr(humanErr(ex, pickLang('Could not complete the request. Try again.', ACC_AR.errReset))); }
            finally { setBusy(false); }
        };
        const saveNew = async () => {
            setErr('');
            if (pw.length < 8) { setErr(pickLang('The password must be at least 8 characters.', ACC_AR.errPwShort)); return; }
            if (pw !== pw2) { setErr(pickLang('The two passwords do not match.', ACC_AR.errPwMatch)); return; }
            if (!rTok) { setErr(pickLang('The session expired. Start again.', ACC_AR.errSession)); return; }
            setBusy(true);
            try { await setNewPasswordWithToken(rTok, pw); setReset(null); setPw(''); setPw2(''); setCode(''); setRTok(null); }
            catch (ex) { setErr(humanErr(ex, pickLang('Could not save the password. Try again.', ACC_AR.errSavePw))); }
            finally { setBusy(false); }
        };
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">{pickLang('STUDENT ACCOUNT', ACC_AR.kicker)}</div>
            <h1 className="azu-title">{reset === 'new' ? pickLang('New password', ACC_AR.newPwTitle) : pickLang('Reset password', ACC_AR.resetTitle)}</h1>
            <div className="azu-auth-card" dir="auto">
                {reset === 'email' && <>
                    <p className="azu-auth-note">{pickLang('Enter your email and we will send you a numeric code to change your password.', ACC_AR.resetIntro)}</p>
                    <label className="azu-field">{pickLang('Email', ACC_AR.email)}
                        <input className="azu-input" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); sendCode(true); } }} placeholder={pickLang('name@example.com', ACC_AR.emailPh)} />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => sendCode(true)}>{busy ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Send code', ACC_AR.sendCode)}</button>
                </>}
                {reset === 'code' && <>
                    <p className="azu-auth-note">{pickLang('Enter the code sent to ', ACC_AR.codeSentTo + ' ')}<bdi>{email}</bdi>.</p>
                    <label className="azu-field">{pickLang('Code', ACC_AR.code)}
                        <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); checkCode(); } }} />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    {codeMsg && <p className="azu-auth-note">{codeMsg}</p>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={checkCode}>{busy ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Confirm code', ACC_AR.confirmCode)}</button>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={busy || wait > 0} onClick={() => sendCode(false)}>{wait > 0 ? pickLang(`Send a new code in ${wait} s`, ACC_AR.sendNewCodeIn.replace('{n}', String(wait))) : pickLang('Send a new code', ACC_AR.sendNewCode)}</button>
                </>}
                {reset === 'new' && <>
                    <label className="azu-field">{pickLang('New password', ACC_AR.newPw)}
                        <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} />
                    </label>
                    <label className="azu-field">{pickLang('Confirm password', ACC_AR.confirmPassword)}
                        <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveNew(); } }} minLength={8} />
                    </label>
                    {err && <div className="azu-auth-err" role="alert">{err}</div>}
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={saveNew}>{busy ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Save password', ACC_AR.savePw)}</button>
                </>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={back}>{pickLang('Back to sign in', ACC_AR.backToSignIn)}</button>
            </div>
        </section>;
    }

    if (confirmSent) {
        const doVerify = async () => {
            setErr('');
            if (code.replace(/\D/g, '').length < 6) { setErr(pickLang('Enter the numeric code sent to your email.', ACC_AR.errCode)); return; }
            setBusy(true);
            try { await verifyCode(email.trim(), code); }
            catch (ex) { setErr(humanErr(ex, 'Could not complete the request. Try again, and if it keeps happening, contact us from the Contact us page.')); }
            finally { setBusy(false); }
        };
        const doResend = async () => {
            setErr(''); setCodeMsg(''); setBusy(true);
            try { await resendConfirmation(email.trim()); setCodeMsg(pickLang('We sent a new code to your email. Check your Spam folder too.', ACC_AR.resendNew)); setWait(60); }
            catch (ex) { setWait(60); setErr(`${ex instanceof Error && ex.message ? ex.message : pickLang('Could not send right now.', ACC_AR.errSend)} ${pickLang('The first code you received is still valid, and check your Spam folder.', ACC_AR.resendErr)}`); }
            finally { setBusy(false); }
        };
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">{pickLang('STUDENT ACCOUNT', ACC_AR.kicker)}</div>
            <h1 className="azu-title">{pickLang('Enter the confirmation code', ACC_AR.confirmTitle)}</h1>
            <div className="azu-auth-card" dir="auto">
                <p className="azu-auth-note">{pickLang('We sent a numeric code to ', ACC_AR.confirmIntro + ' ')}<bdi>{email}</bdi>{pickLang('. Enter it here to activate your account.', ACC_AR.confirmIntro2)}</p>
                <label className="azu-field">{pickLang('Confirmation code', ACC_AR.confirmCodeField)}
                    <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={10} value={code}
                        onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doVerify(); } }} />
                </label>
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                {codeMsg && <p className="azu-auth-note">{codeMsg}</p>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={doVerify}>{busy ? pickLang('One moment…', ACC_AR.oneMoment) : pickLang('Confirm', ACC_AR.confirm)}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy || wait > 0} onClick={doResend}>{wait > 0 ? pickLang(`Send a new code in ${wait} s`, ACC_AR.sendNewCodeIn.replace('{n}', String(wait))) : pickLang('Send a new code', ACC_AR.sendNewCode)}</button>
                <p className="azu-auth-note">{pickLang('If the code did not arrive, wait a minute and check your Spam or Promotions folder before asking for a new code.', ACC_AR.codeAdvice)}</p>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => { setConfirmSent(false); setCode(''); setErr(''); setCodeMsg(''); setPw(''); setPw2(''); setMode('up'); }}>{pickLang('Typed the wrong email? Edit it', ACC_AR.wrongEmail)}</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setConfirmSent(false); setCode(''); setErr(''); setMode('in'); }}>{pickLang('Back to sign in', ACC_AR.backToSignIn)}</button>
            </div>
        </section>;
    }

    /* NOTE: the File viewer iframe sandbox blocks form submit events
       (no allow-forms), so the button is type=button + onClick and Enter
       is handled via onKeyDown — never rely on <form> submission. */
    const submit = async () => {
        setErr('');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr(pickLang('Enter a valid email address, such as name@gmail.com.', ACC_AR.errEmail)); return; }
        if (!pw) { setErr(pickLang('Enter your password.', ACC_AR.errPwEmpty)); return; }
        if (mode === 'up') {
            if (name.trim().length < 3) { setErr(pickLang('Enter your full name.', ACC_AR.errNameEmpty)); return; }
            if (pw.length < 8) { setErr(pickLang('The password must be at least 8 characters.', ACC_AR.errPwShort)); return; }
            if (pw !== pw2) { setErr(pickLang('The two passwords do not match.', ACC_AR.errPwMatch)); return; }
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
                else if (r === 'exists') { setMode('in'); setPw(''); setPw2(''); setErr(FORGOT_ENABLED ? pickLang('This email is already registered. Sign in, or press "Forgot password?" if you forgot it.', ACC_AR.errExists) : pickLang('This email is already registered. Sign in instead of creating a new account.', ACC_AR.errExistsNoReset)); }
            }
        } catch (ex) {
            const e = ex as Error & { code?: string };
            setErr(humanErr(e, pickLang('Could not complete the request. Try again, and if it keeps happening, contact us from the Contact us page.', ACC_AR.errGeneric)));
            const notConfirmed = (e.code || '').includes('email_not_confirmed');
            setUnconfirmed(notConfirmed);
            if (notConfirmed && mode === 'in') { setErr(''); setCodeMsg(pickLang('Your account is not confirmed yet. Enter the code sent to your email, or press "New code".', ACC_AR.notConfirmed)); setConfirmSent(true); }
            setResent(false);
        } finally { setBusy(false); }
    };
    const onEnter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{pickLang('STUDENT ACCOUNT', ACC_AR.kicker)}</div>
        <h1 className="azu-title">{mode === 'in' ? pickLang('Sign in', ACC_AR.signInTitle) : pickLang('New account', ACC_AR.signUpTitle)}</h1>
        <div className="azu-auth-card" dir="auto">
            <div className="azu-auth-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'in'} className={`azu-auth-tab${mode === 'in' ? ' is-on' : ''}`} onClick={() => { setMode('in'); setErr(''); }}>{pickLang('Sign in', ACC_AR.signInTitle)}</button>
                <button type="button" role="tab" aria-selected={mode === 'up'} className={`azu-auth-tab${mode === 'up' ? ' is-on' : ''}`} onClick={() => { setMode('up'); setErr(''); }}>{pickLang('New account', ACC_AR.signUpTitle)}</button>
            </div>
            <form className="azu-form" onSubmit={(e) => e.preventDefault()}>
                {mode === 'up' && <label className="azu-field">{pickLang('Full name', ACC_AR.fullName)}
                    <input className="azu-input" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter} placeholder={pickLang('e.g. Ahmed Mohamed Ali', ACC_AR.namePh)} required />
                </label>}
                <label className="azu-field">{pickLang('Email', ACC_AR.email)}
                    <input className="azu-input" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={onEnter} placeholder={pickLang('name@example.com', ACC_AR.emailPh)} required />
                </label>
                <label className="azu-field">{pickLang('Password', ACC_AR.pwHead)}
                    <input className="azu-input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={onEnter} required minLength={8} />
                </label>
                {mode === 'up' && <label className="azu-field">{pickLang('Confirm password', ACC_AR.confirmPassword)}
                    <input className="azu-input" type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} onKeyDown={onEnter} required minLength={8} />
                </label>}
                {mode === 'up' && <AcademicFields v={acad} set={setAcad} />}
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                {unconfirmed && !resent && <button type="button" className="azu-btn azu-btn-outline" disabled={busy}
                    onClick={async () => { setBusy(true); try { await resendConfirmation(email.trim()); setErr(''); setUnconfirmed(false); setConfirmSent(true); } catch { setErr(pickLang('Could not send right now. Try again in a moment.', ACC_AR.errSend)); } finally { setBusy(false); } }}>
                    {pickLang('Resend the confirmation email', ACC_AR.resendEmail)}
                </button>}
                {unconfirmed && resent && <p className="azu-auth-note">{pickLang('The confirmation email was sent again to ', ACC_AR.resentNote + ' ')}<bdi>{email}</bdi>{pickLang('. Open it, take the confirmation code, enter it here, then sign in.', ACC_AR.resentNote2)}</p>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>
                    {busy ? pickLang('One moment…', ACC_AR.oneMoment) : mode === 'in' ? pickLang('Sign in', ACC_AR.signInTitle) : pickLang('Create account', ACC_AR.createAccount)}
                </button>
                {FORGOT_ENABLED && mode === 'in' && <button type="button" className="azu-auth-link" onClick={() => { setErr(''); setCodeMsg(''); setCode(''); setReset('email'); }}>{pickLang('Forgot password?', ACC_AR.forgot)}</button>}
            </form>
            <p className="azu-auth-fine">{pickLang('By signing up you agree that your email is used only to create your account on the platform.', ACC_AR.fine)}</p>
        </div>
        
    </section>;
}
