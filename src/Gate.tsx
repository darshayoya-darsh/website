import React from 'react';
import { Link } from '@app/router';

import { useAuth, updateProfile, signOut } from './auth';
import { AcademicFields, Acad, EMPTY_ACAD, acadCoreError, acadTracks, takePending, clearPending } from './AcademicFields';
import { programsFor, CONTACT_EMAIL } from './data';
import { useSite, siteText } from './siteStore';
import { AuthPage } from './AuthPage';
import { humanErr } from './errs';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { ACC_AR } from './ar3';

/* No guests: before sign-in only the welcome/sign-in page plus Contact and Report exist.
   After sign-in, a profile without full academic data sees only the complete-your-data page. */

export function Welcome() {
    return <>
        <section className="azu-section azu-flow azu-welcome" dir="auto">
            <div className="azu-kicker">{t('gate.welcome_kicker')}</div>
            <h1 className="azu-title">{t('gate.welcome_title')}</h1>
            <p className="azu-intro">{t('gate.welcome_text')}</p>
        </section>
        <AuthPage />
        <p className="azu-welcome-links" dir="auto"><Link to="/contact">{t('nav.contact')}</Link> · <Link to="/report">{t('nav.report')}</Link></p>
    </>;
}

export function CompleteProfile() {
    const s = useAuth();
    const u = s?.user;
    const [a, setA] = React.useState<Acad>(EMPTY_ACAD);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const tried = React.useRef(false);
    /* Faculty, department and year are what the gate needs; the track stays a choice. */
    const save = React.useCallback(async (v: Acad) => {
        const e = acadCoreError(v);
        if (e) { setErr(e); return false; }
        setBusy(true); setErr('');
        try {
            const picked = acadTracks(v).some((t) => t.track === v.track) ? v.track : null;
            /* No track picked means "leave mine alone", not "clear it": the database refuses
               to empty a track the student already has. */
            /* Passing null would ask the database to clear the track, and it refuses that.
               undefined means "send no track at all", which is what a student with none needs. */
            const tr = picked ?? (u?.track || undefined);
            await updateProfile({ faculty: v.faculty, department: v.dept, year: Number(v.year), track: tr });
            clearPending();
            return true;
        } catch (ex) { setErr(humanErr(ex, 'Could not save. Try again.')); return false; }
        finally { setBusy(false); }
    }, [u]);
    /* Data typed at sign-up is applied once, right after the email is confirmed. */
    React.useEffect(() => {
        if (!u || tried.current) return;
        tried.current = true;
        const p = takePending(u.email);
        if (p) { setA(p); if (!acadCoreError(p)) void save(p); }
        else if (!u.faculty && u.signupAcad) {
            /* The email was confirmed on a device that never saw the sign-up form: the choice
               travelled with the account, so it is applied here instead of asking again. */
            const isProg = programsFor(u.signupAcad.faculty).some((x) => x.id === u.signupAcad!.dept);
            const m: Acad = { faculty: u.signupAcad.faculty, category: isProg ? 'special' : 'basic', dept: u.signupAcad.dept, year: u.signupAcad.year, track: u.signupAcad.track };
            setA(m); if (!acadCoreError(m)) void save(m);
        }
        else if (u.faculty) {
            const isProg = !!u.department && programsFor(u.faculty).some((x) => x.id === u.department);
            setA({ faculty: u.faculty, category: isProg ? 'special' : 'basic', dept: u.department || '', year: u.year ? String(u.year) : '', track: u.track || '' });
        }
    }, [u, save]);
    if (!u) return null;
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{t('gate.complete_kicker')}</div>
        <h1 className="azu-title">{t('gate.complete_title')}</h1>
        <div className="azu-auth-card" dir="auto">
            <p className="azu-auth-note">{t('gate.complete_note')}</p>
            <div className="azu-form">
                <AcademicFields v={a} set={setA} />
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => save(a)}>{busy ? t('gate.one_moment') : t('gate.save_continue')}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => signOut()}>{t('gate.signout')}</button>
            </div>
        </div>
    </section>;
}



export function Suspended() {
    useLang();
    const session = useAuth();
    const site = useSite();
    /* The support address is the one the admins keep in Site content (contact.email);
       the constant is only the fallback when nothing is saved yet. */
    const support = siteText(site, 'contact.email').trim() || CONTACT_EMAIL;
    const mail = session?.user.email || '';
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{pickLang('ACCOUNT', ACC_AR.suspendedKicker)}</div>
        <h1 className="azu-title">{pickLang('Account suspended', ACC_AR.suspendedTitle)}</h1>
        <div className="azu-auth-card" dir="auto">
            <p className="azu-auth-note">{pickLang('This account has been suspended. If you think this is a mistake, contact the platform team at ', ACC_AR.suspendedNote + ' ')}<bdi>{support}</bdi>.</p>
            <p className="azu-auth-note">{pickLang('While the account is suspended you cannot sign in, open course content or download files. Your data is left exactly as it is.', ACC_AR.suspendedWhat)}</p>
            {mail && <p className="azu-auth-mail"><span>{pickLang('Your account email', ACC_AR.suspendedAs)}</span> <bdi>{mail}</bdi></p>}
            <a className="azu-btn azu-btn-primary" href={`mailto:${support}?subject=${encodeURIComponent('Account suspension appeal' + (mail ? ` - ${mail}` : ''))}`}>{pickLang('Email the platform team', ACC_AR.suspendedContact)}</a>
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => signOut()}>{t('gate.signout')}</button>
        </div>
    </section>;
}
