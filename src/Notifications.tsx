import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { NotifRow, notifFeed, notifUnread, notifMarkRead, notifEventAr, notifWhen, NOTIF_CHANGED, notifChanged, pushCurrent, pushOn, pushOff, pushSupported, isIOS, isStandalone, isBrave } from './notif';
import { humanErr } from './errs';

/* جرس الإشعارات في الشريط العلوي: يظهر للمسجلين فقط، وعدد غير المقروء. */
export function NotifBell() {
    const session = useAuth();
    const [n, setN] = React.useState(0);
    React.useEffect(() => {
        if (!session) { setN(0); return; }
        let alive = true;
        const load = () => { notifUnread().then((c) => { if (alive) setN(c); }).catch(() => { /* صامت */ }); };
        load();
        const t = window.setInterval(load, 180000);
        const onFocus = () => load();
        window.addEventListener('focus', onFocus);
        window.addEventListener(NOTIF_CHANGED, onFocus);
        return () => { alive = false; window.clearInterval(t); window.removeEventListener('focus', onFocus); window.removeEventListener(NOTIF_CHANGED, onFocus); };
    }, [session]);
    if (!session) return null;
    return <Link to="/notifications" className="azu-iconbtn azu-bell" aria-label={n ? `Notifications (${n} new)` : 'Notifications'} title="Notifications">
        <Icon name="bell" size={18} />
        {n > 0 && <span className="azu-bell-badge">{n > 99 ? '99+' : n}</span>}
    </Link>;
}


/* بطاقة إشعارات الموبايل: تشغيل/إيقاف بموافقة الطالب. */
function PushCard() {
    const [state, setState] = React.useState<'loading' | 'off' | 'on' | 'blocked' | 'unsupported' | 'noservice' | 'error'>('loading');
    const [brave, setBrave] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [phase, setPhase] = React.useState('');
    const [err, setErr] = React.useState('');
    React.useEffect(() => { setBrave(isBrave()); pushCurrent().then(setState).catch(() => setState('off')); }, []);
    const turn = async (on: boolean) => {
        setBusy(true); setErr(''); setPhase(on ? 'Asking for notification permission…' : '');
        try {
            if (on) {
                const res = await pushOn((ph) => setPhase(ph === 'worker' ? 'Preparing the browser…' : ph === 'subscribe' ? 'Creating the subscription…' : ph === 'save' ? 'Saving the subscription…' : 'Asking for notification permission…'));
                setState(res);
                /* لازم يبان رد على الضغطة في كل الحالات، حتى لو الإذن مرفوض من قبل. */
                if (res === 'blocked') setErr('Notifications are still blocked for this site in the browser. Allow them from the lock icon next to the address, then press "Turn on notifications" again.');
                else if (res === 'noservice') setErr('The browser refused to create a notification subscription. Try Chrome, or turn on "Use Google services for push messaging" in Brave settings.');
            }
            else { await pushOff(); setState('off'); }
        } catch { setState('error'); }
        finally { setBusy(false); setPhase(''); }
    };
    if (state === 'loading') return null;
    if (!pushSupported()) return null;
    const iosNote = isIOS() && !isStandalone();
    return <div className="azu-push-card" dir="auto">
        <div className="azu-push-text">
            <div className="azu-push-title">Mobile notifications</div>
            <div className="azu-push-sub">{state === 'on' ? 'Turned on for this device. You will receive them on your phone even when the site is closed.' : 'Turn them on to get a phone alert when something new is posted for your department.'}</div>
            {iosNote && <div className="azu-push-note">On iPhone: first add the site to your Home Screen (Share button, then Add to Home Screen), then turn on notifications from here.</div>}
            {state === 'blocked' && <div className="azu-push-note">The browser is blocking notifications for this site. Click the lock icon next to the site address, then Notifications, then Allow, and try again.</div>}
            {state === 'noservice' && (brave
                ? <div className="azu-push-note">Brave turns off the notification service by default. Open Brave settings, then Privacy and security, turn on "Use Google services for push messaging", then come back here and try again. Or open the site in Chrome.</div>
                : <div className="azu-push-note">The browser cannot reach the notification service on this device. Try Chrome, and make sure Google services are enabled on your phone.</div>)}
            {state === 'error' && <div className="azu-push-note">An unexpected error happened while turning on notifications. Try again, and if it continues, try from Chrome.</div>}
            {busy && phase && <div className="azu-push-phase">{phase}</div>}
            {err && <div className="azu-admin-err">{err}</div>}
        </div>
        <button type="button" className={`azu-btn ${state === 'on' ? 'azu-btn-outline' : 'azu-btn-primary'}`} disabled={busy} onClick={() => turn(state !== 'on')}>
            {busy ? 'One moment…' : state === 'on' ? 'Turn off notifications' : 'Turn on notifications'}
        </button>
    </div>;
}

export function NotificationsPage() {
    const session = useAuth();
    const [rows, setRows] = React.useState<NotifRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [marking, setMarking] = React.useState(false);

    const load = React.useCallback(async () => {
        try {
            const d = await notifFeed(100);
            setRows(d);
            const unread = d.filter((x) => !x.is_read).map((x) => x.id);
            if (unread.length) { setMarking(true); notifMarkRead(unread).then(() => notifChanged()).catch(() => { /* صامت */ }).finally(() => setMarking(false)); }
        } catch (ex) {
            setErr(humanErr(ex, 'Could not load notifications.'));
        }
    }, []);

    React.useEffect(() => { if (session) load(); }, [session, load]);

    const head = <>
        <div className="azu-kicker">NOTIFICATIONS</div>
        <h1 className="azu-title">Notifications</h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">Notifications appear after you sign in.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">Sign in</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">
        {head}
        <PushCard />
        <p className="azu-notif-lead" dir="auto">Everything added to your department, schedule changes, and admin notices. {marking ? 'Marking as read…' : ''}</p>
        {err && <p className="azu-admin-err" dir="auto">{err}</p>}
        {rows === null && !err && <p dir="auto">One moment…</p>}
        {rows && rows.length === 0 && <p dir="auto">No notifications yet.</p>}
        {rows && rows.length > 0 && <ul className="azu-notif-list">
            {rows.map((r) => <li key={r.id} className={`azu-notif-item${r.is_read ? '' : ' is-new'}`}>
                <div className="azu-notif-top">
                    <span className="azu-notif-tag">{notifEventAr(r.event_key)}</span>
                    <span className="azu-notif-when">{notifWhen(r.created_at)}</span>
                </div>
                <div className="azu-notif-title" dir="auto">{r.title}</div>
                {r.body && <div className="azu-notif-body" dir="auto">{r.body}</div>}
                {r.link && (r.link.startsWith('/')
                    ? <Link to={r.link} className="azu-notif-link">Open <Icon name="arrow" size={14} /></Link>
                    : <a href={r.link} target="_blank" rel="noreferrer" className="azu-notif-link">Open <Icon name="extlink" size={14} /></a>)}
            </li>)}
        </ul>}
    </section>;
}
