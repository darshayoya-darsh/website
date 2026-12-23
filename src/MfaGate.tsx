import React from 'react';
import { useAuth, needsMfa, mfaStatus, mfaEnroll, mfaVerify, signOut } from './auth';
import { humanErr } from './errs';
import { t } from './i18n';

/* Full-screen step shown to the super admin on every entry: enroll an
   authenticator app the first time, then a 6-digit code every time. */
export function MfaGate() {
    const session = useAuth();
    const [, tick] = React.useReducer((n: number) => n + 1, 0);
    const [factor, setFactor] = React.useState<string | null | undefined>(undefined);
    const [enroll, setEnroll] = React.useState<{ id: string; qr: string; secret: string } | null>(null);
    const [code, setCode] = React.useState('');
    const [err, setErr] = React.useState('');
    /* A failure to load the factor itself is not a wrong code: it needs its own
       message and its own way out, otherwise the gate is a dead end. */
    const [loadErr, setLoadErr] = React.useState('');
    const [attempt, setAttempt] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    React.useEffect(() => { const i = setInterval(tick, 30000); return () => clearInterval(i); }, []);
    /* راوت الدخول: مفيش أي تحقق مطلوب هناك. مودال تحقق فوق صفحة دخول = باب مسدود. */
    const [route, setRoute] = React.useState(() => { try { return window.location.hash; } catch { return ''; } });
    React.useEffect(() => {
        const onHash = () => { try { setRoute(window.location.hash); } catch { /* SSR */ } };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);
    const onSignInRoute = route.startsWith('#/signin');
    const gated = needsMfa(session) && !onSignInRoute;
    React.useEffect(() => {
        if (!gated) { setFactor(undefined); setEnroll(null); setCode(''); return; }
        let live = true;
        setLoadErr('');
        mfaStatus().then(async (m) => {
            if (!live) return;
            if (m.factorId) setFactor(m.factorId);
            else { setFactor(null); setEnroll(await mfaEnroll()); }
        }).catch((e) => live && setLoadErr(humanErr(e, t('auth.err.mfa'))));
        return () => { live = false; };
    }, [gated, attempt]);
    const retry = () => { setErr(''); setLoadErr(''); setFactor(undefined); setEnroll(null); setAttempt((n) => n + 1); };
    /* الخروج من البوابة لازم يودّي على صفحة الدخول، مش على الصفحة الرئيسية:
       اللي واقف قصاد البوابة عايز يدخل، مش يتفرّج على الموقع. */
    const exitToSignIn = () => {
        signOut();
        try { window.location.hash = '#/signin'; } catch { /* no router: the state change alone is enough */ }
    };
    if (!gated) return null;
    const fid = enroll?.id || factor;
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fid || !/^\d{6}$/.test(code.trim())) { setErr(t('mfa.err_six')); return; }
        setBusy(true); setErr('');
        try { await mfaVerify(fid, code, { signIn: true }); setCode(''); } catch (x) { setErr(humanErr(x, t('auth.err.mfa'))); }
        setBusy(false);
    };
    return <div className="azu-modal-back" dir="auto" style={{ zIndex: 200, background: 'rgba(8,74,83,.92)' }}>
        <form className="azu-modal" onSubmit={submit}>
            <h3 className="azu-account-h">{t('mfa.title')}</h3>
            {enroll
                ? <>
                    <p>{t('mfa.enroll_note')}</p>
                    {enroll.qr && <img src={enroll.qr} alt={t('mfa.qr_alt')} width={180} height={180} style={{ display: 'block', margin: '0 auto', background: '#f9f2dd' }} />}
                    <p dir="ltr" style={{ wordBreak: 'break-all', fontFamily: 'monospace', textAlign: 'center' }}>{enroll.secret}</p>
                </>
                : <p>{t('mfa.code_note')}</p>}
            {/* خانة الكود بتظهر دايمًا في خطوة الكود، حتى لو الحالة لسه بتتحمّل:
                شاشة بتطلب كود من غير خانة كود بتبان مكسورة ومفيش منها مخرج. */}
            <input className="azu-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" autoFocus disabled={!fid} />
            {!fid && !loadErr && <p>{t('mfa.preparing')}</p>}
            {loadErr && <div role="alert">
                <p style={{ color: '#255e63' }}>{loadErr}</p>
                <p style={{ fontSize: 13 }}>{t('mfa.expired_note')}</p>
                <button type="button" className="azu-btn" onClick={exitToSignIn}>{t('mfa.signin_again')}</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={retry}>{t('mfa.retry')}</button>
            </div>}
            {err && <p role="alert" style={{ color: '#255e63' }}>{err}</p>}
            <div className="azu-modal-actions">
                <button type="submit" className="azu-btn" disabled={busy || !fid}>{t('mfa.verify')}</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={exitToSignIn}>{t('gate.signout')}</button>
            </div>
        </form>
    </div>;
}
