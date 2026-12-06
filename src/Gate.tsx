import React from 'react';
import { Link } from '@app/router';

import { useAuth, updateProfile, signOut } from './auth';
import { AcademicFields, Acad, EMPTY_ACAD, acadError, acadTracks, takePending, clearPending } from './AcademicFields';
import { programsFor, CONTACT_EMAIL } from './data';
import { AuthPage } from './AuthPage';
import { humanErr } from './errs';

/* No guests: before sign-in only the welcome/sign-in page plus Contact and Report exist.
   After sign-in, a profile without full academic data sees only the complete-your-data page. */

export function Welcome() {
    return <>
        <section className="azu-section azu-flow azu-welcome" dir="auto">
            <div className="azu-kicker">AZU SCIENCE</div>
            <h1 className="azu-title">Welcome to AZU Science</h1>
            <p className="azu-intro">A student platform for the Faculties of Science at Al-Azhar University. Sign in or create an account with your email to open the content for your faculty, department and year.</p>
        </section>
        <AuthPage />
        <p className="azu-welcome-links" dir="auto"><Link to="/contact">Contact us</Link> · <Link to="/report">Report a problem</Link></p>
    </>;
}

export function CompleteProfile() {
    const s = useAuth();
    const u = s?.user;
    const [a, setA] = React.useState<Acad>(EMPTY_ACAD);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const tried = React.useRef(false);
    const save = React.useCallback(async (v: Acad) => {
        const e = acadError(v);
        if (e) { setErr(e); return false; }
        setBusy(true); setErr('');
        try {
            const tr = acadTracks(v).some((t) => t.track === v.track) ? v.track : null;
            await updateProfile({ faculty: v.faculty, department: v.dept, year: Number(v.year), track: tr });
            clearPending();
            return true;
        } catch (ex) { setErr(humanErr(ex, 'Could not save. Try again.')); return false; }
        finally { setBusy(false); }
    }, []);
    /* Data typed at sign-up is applied once, right after the email is confirmed. */
    React.useEffect(() => {
        if (!u || tried.current) return;
        tried.current = true;
        const p = takePending(u.email);
        if (p) { setA(p); if (!acadError(p)) void save(p); }
        else if (u.faculty) {
            const isProg = !!u.department && programsFor(u.faculty).some((x) => x.id === u.department);
            setA({ faculty: u.faculty, category: isProg ? 'special' : 'basic', dept: u.department || '', year: u.year ? String(u.year) : '', track: u.track || '' });
        }
    }, [u, save]);
    if (!u) return null;
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">COMPLETE YOUR DATA</div>
        <h1 className="azu-title">Complete your academic details</h1>
        <div className="azu-auth-card" dir="auto">
            <p className="azu-auth-note">Platform content is shown according to your faculty, department and year. Choose your details to continue.</p>
            <div className="azu-form">
                <AcademicFields v={a} set={setA} />
                {err && <div className="azu-auth-err" role="alert">{err}</div>}
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => save(a)}>{busy ? 'One moment…' : 'Save and continue'}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => signOut()}>Sign out</button>
            </div>
        </div>
    </section>;
}



export function Suspended() {
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">ACCOUNT</div>
        <h1 className="azu-title">Account suspended</h1>
        <div className="azu-auth-card" dir="auto">
            <p className="azu-auth-note">This account has been suspended. If you think this is a mistake, contact the platform team at <bdi>{CONTACT_EMAIL}</bdi>.</p>
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => signOut()}>Sign out</button>
        </div>
    </section>;
}
