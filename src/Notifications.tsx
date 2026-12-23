import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { NotifRow, notifFeed, notifUnread, notifMarkRead, notifEventAr, notifText, notifWhen, NOTIF_CHANGED, notifChanged, pushCurrent, pushOn, pushOff, pushSupported, isIOS, isStandalone, isBrave } from './notif';
import { humanErr } from './errs';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { NTF_AR } from './ar3';

/* جرس الإشعارات في الشريط العلوي: يظهر للمسجلين فقط، وعدد غير المقروء. */
export function NotifBell() {
    useLang();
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
    return <Link to="/notifications" className="azu-iconbtn azu-bell" aria-label={n ? pickLang(`Notifications (${n} new)`, NTF_AR.bellNew.replace('{n}', String(n))) : pickLang('Notifications', NTF_AR.bell)} title={pickLang('Notifications', NTF_AR.bell)}>
        <Icon name="bell" size={18} />
        {n > 0 && <span className="azu-bell-badge">{n > 99 ? '99+' : n}</span>}
    </Link>;
}


/* بطاقة إشعارات الموبايل: تشغيل/إيقاف بموافقة الطالب. */
function PushCard() {
    useLang();
    const [state, setState] = React.useState<'loading' | 'off' | 'on' | 'blocked' | 'unsupported' | 'noservice' | 'error'>('loading');
    const [brave, setBrave] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [phase, setPhase] = React.useState('');
    const [err, setErr] = React.useState('');
    React.useEffect(() => { setBrave(isBrave()); pushCurrent().then(setState).catch(() => setState('off')); }, []);
    const turn = async (on: boolean) => {
        setBusy(true); setErr(''); setPhase(on ? pickLang('Asking for notification permission…', NTF_AR.pushAsk) : '');
        try {
            if (on) {
                const res = await pushOn((ph) => setPhase(ph === 'worker' ? pickLang('Preparing the browser…', NTF_AR.pushWorker) : ph === 'subscribe' ? pickLang('Creating the subscription…', NTF_AR.pushSubscribe) : ph === 'save' ? pickLang('Saving the subscription…', NTF_AR.pushSave) : pickLang('Asking for notification permission…', NTF_AR.pushAsk)));
                setState(res);
                /* لازم يبان رد على الضغطة في كل الحالات، حتى لو الإذن مرفوض من قبل. */
                if (res === 'blocked') setErr(pickLang('Notifications are still blocked for this site in the browser. Allow them from the lock icon next to the address, then press "Turn on notifications" again.', NTF_AR.errBlocked));
                else if (res === 'noservice') setErr(pickLang('The browser refused to create a notification subscription. Try Chrome, or turn on "Use Google services for push messaging" in Brave settings.', NTF_AR.errNoService));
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
            <div className="azu-push-title">{pickLang('Mobile notifications', NTF_AR.pushTitle)}</div>
            <div className="azu-push-sub">{state === 'on' ? pickLang('Turned on for this device. You will receive them on your phone even when the site is closed.', NTF_AR.pushOn) : pickLang('Turn them on to get a phone alert when something new is posted for your department.', NTF_AR.pushOff)}</div>
            {iosNote && <div className="azu-push-note">{pickLang('On iPhone: first add the site to your Home Screen (Share button, then Add to Home Screen), then turn on notifications from here.', NTF_AR.pushIos)}</div>}
            {state === 'blocked' && <div className="azu-push-note">{pickLang('The browser is blocking notifications for this site. Click the lock icon next to the site address, then Notifications, then Allow, and try again.', NTF_AR.pushBlocked)}</div>}
            {state === 'noservice' && (brave
                ? <div className="azu-push-note">{pickLang('Brave turns off the notification service by default. Open Brave settings, then Privacy and security, turn on "Use Google services for push messaging", then come back here and try again. Or open the site in Chrome.', NTF_AR.pushBrave)}</div>
                : <div className="azu-push-note">{pickLang('The browser cannot reach the notification service on this device. Try Chrome, and make sure Google services are enabled on your phone.', NTF_AR.pushNoService)}</div>)}
            {state === 'error' && <div className="azu-push-note">{pickLang('An unexpected error happened while turning on notifications. Try again, and if it continues, try from Chrome.', NTF_AR.pushError)}</div>}
            {busy && phase && <div className="azu-push-phase">{phase}</div>}
            {err && <div className="azu-admin-err" role="alert">{err}</div>}
        </div>
        <button type="button" className={`azu-btn ${state === 'on' ? 'azu-btn-outline' : 'azu-btn-primary'}`} disabled={busy} onClick={() => turn(state !== 'on')}>
            {busy ? pickLang('One moment…', NTF_AR.busy) : state === 'on' ? pickLang('Turn off notifications', NTF_AR.turnOff) : pickLang('Turn on notifications', NTF_AR.turnOn)}
        </button>
    </div>;
}

export function NotificationsPage() {
    useLang();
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
            setErr(humanErr(ex, pickLang('Could not load notifications.', NTF_AR.loadErr)));
        }
    }, []);

    React.useEffect(() => { if (session) load(); }, [session, load]);

    const head = <>
        <div className="azu-kicker">{pickLang('NOTIFICATIONS', NTF_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('Notifications', NTF_AR.title)}</h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">{pickLang('Notifications appear after you sign in.', NTF_AR.signedOut)}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{pickLang('Sign in', NTF_AR.signIn)}</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">
        {head}
        <PushCard />
        <p className="azu-notif-lead" dir="auto">{pickLang('Everything added to your department, schedule changes, and admin notices.', NTF_AR.lead)} {marking ? pickLang('Marking as read…', NTF_AR.marking) : ''}</p>
        {err && <p className="azu-admin-err" dir="auto" role="alert">{err}</p>}
        {rows === null && !err && <p dir="auto">{pickLang('One moment…', NTF_AR.loading)}</p>}
        {rows && rows.length === 0 && <p dir="auto">{pickLang('No notifications yet.', NTF_AR.empty)}</p>}
        {rows && rows.length > 0 && <ul className="azu-notif-list">
            {rows.map((r) => <li key={r.id} className={`azu-notif-item${r.is_read ? '' : ' is-new'}`}>
                <div className="azu-notif-top">
                    <span className="azu-notif-tag">{notifEventAr(r.event_key)}</span>
                    <span className="azu-notif-when">{notifWhen(r.created_at)}</span>
                </div>
                {/* نص الإشعارات المولّدة بيتحسب وقت العرض من مفتاحه، فيتبع لغة الواجهة
                    حتى لو الطالب غيّرها بعد ما الإشعار وصل. */}
                <div className="azu-notif-title" dir="auto">{notifText(r.event_key, 'title', r.title)}</div>
                {r.body && <div className="azu-notif-body" dir="auto">{notifText(r.event_key, 'body', r.body)}</div>}
                {r.link && (r.link.startsWith('/')
                    ? <Link to={r.link} className="azu-notif-link">{pickLang('Open', NTF_AR.open)} <Icon name="arrow" size={14} /></Link>
                    : <a href={r.link} target="_blank" rel="noreferrer" className="azu-notif-link">{pickLang('Open', NTF_AR.open)} <Icon name="extlink" size={14} /></a>)}
            </li>)}
        </ul>}
    </section>;
}
