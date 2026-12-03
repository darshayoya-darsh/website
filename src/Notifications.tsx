import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { NotifRow, notifFeed, notifUnread, notifMarkRead, notifEventAr, notifWhen, NOTIF_CHANGED, notifChanged } from './notif';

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
    return <Link to="/notifications" className="azu-iconbtn azu-bell" aria-label={n ? `الإشعارات (${n} جديد)` : 'الإشعارات'} title="الإشعارات">
        <Icon name="bell" size={18} />
        {n > 0 && <span className="azu-bell-badge">{n > 99 ? '99+' : n}</span>}
    </Link>;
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
            setErr(ex instanceof Error ? ex.message : 'تعذر تحميل الإشعارات.');
        }
    }, []);

    React.useEffect(() => { if (session) load(); }, [session, load]);

    const head = <>
        <div className="azu-kicker">NOTIFICATIONS</div>
        <h1 className="azu-title">الإشعارات</h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="rtl">الإشعارات تظهر بعد تسجيل الدخول.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">تسجيل الدخول</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">
        {head}
        <p className="azu-notif-lead" dir="rtl">كل ما يُضاف إلى قسمك الدراسي، وتعديلات الجدول، والإشعارات الإدارية. {marking ? 'جارٍ تعليمها كمقروءة…' : ''}</p>
        {err && <p className="azu-admin-err" dir="rtl">{err}</p>}
        {rows === null && !err && <p dir="rtl">لحظات…</p>}
        {rows && rows.length === 0 && <p dir="rtl">لا توجد إشعارات بعد.</p>}
        {rows && rows.length > 0 && <ul className="azu-notif-list">
            {rows.map((r) => <li key={r.id} className={`azu-notif-item${r.is_read ? '' : ' is-new'}`}>
                <div className="azu-notif-top">
                    <span className="azu-notif-tag">{notifEventAr(r.event_key)}</span>
                    <span className="azu-notif-when">{notifWhen(r.created_at)}</span>
                </div>
                <div className="azu-notif-title" dir="rtl">{r.title}</div>
                {r.body && <div className="azu-notif-body" dir="rtl">{r.body}</div>}
                {r.link && (r.link.startsWith('/')
                    ? <Link to={r.link} className="azu-notif-link">فتح <Icon name="arrow" size={14} /></Link>
                    : <a href={r.link} target="_blank" rel="noreferrer" className="azu-notif-link">فتح <Icon name="extlink" size={14} /></a>)}
            </li>)}
        </ul>}
    </section>;
}
