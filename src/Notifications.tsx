import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { NotifRow, notifFeed, notifUnread, notifMarkRead, notifEventAr, notifWhen, NOTIF_CHANGED, notifChanged, pushCurrent, pushOn, pushOff, pushSupported, isIOS, isStandalone, isBrave } from './notif';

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


/* بطاقة إشعارات الموبايل: تشغيل/إيقاف بموافقة الطالب. */
function PushCard() {
    const [state, setState] = React.useState<'loading' | 'off' | 'on' | 'blocked' | 'unsupported' | 'noservice' | 'error'>('loading');
    const [brave, setBrave] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [phase, setPhase] = React.useState('');
    const [err, setErr] = React.useState('');
    React.useEffect(() => { setBrave(isBrave()); pushCurrent().then(setState).catch(() => setState('off')); }, []);
    const turn = async (on: boolean) => {
        setBusy(true); setErr(''); setPhase(on ? 'بنطلب إذن الإشعارات…' : '');
        try {
            if (on) {
                const res = await pushOn((ph) => setPhase(ph === 'worker' ? 'بنجهّز المتصفح…' : ph === 'subscribe' ? 'بنعمل الاشتراك…' : ph === 'save' ? 'بنحفظ الاشتراك…' : 'بنطلب إذن الإشعارات…'));
                setState(res);
                /* لازم يبان رد على الضغطة في كل الحالات، حتى لو الإذن مرفوض من قبل. */
                if (res === 'blocked') setErr('الإشعارات لسه ممنوعة للموقع ده في المتصفح. اسمح بها من علامة القفل جنب العنوان، وبعدها اضغط «تشغيل الإشعارات» تاني.');
                else if (res === 'noservice') setErr('المتصفح رفض يعمل اشتراك إشعارات. جرّب Chrome، أو فعّل «Use Google services for push messaging» في إعدادات Brave.');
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
            <div className="azu-push-title">إشعارات الموبايل</div>
            <div className="azu-push-sub">{state === 'on' ? 'مفعّلة على الجهاز ده — هتوصلك على الموبايل حتى لو الموقع مقفول.' : 'فعّلها ليوصلك تنبيه على الموبايل لما ينزل جديد في قسمك.'}</div>
            {iosNote && <div className="azu-push-note">على الآيفون: لازم تضيف الموقع للشاشة الرئيسية الأول (زر المشاركة ← إضافة إلى الشاشة الرئيسية)، وبعدها فعّل الإشعارات من هنا.</div>}
            {state === 'blocked' && <div className="azu-push-note">المتصفح مانع الإشعارات لهذا الموقع. اضغط على علامة القفل جنب عنوان الموقع ← الإشعارات ← السماح، وبعدها أعد المحاولة.</div>}
            {state === 'noservice' && (brave
                ? <div className="azu-push-note">متصفح Brave بيوقف خدمة الإشعارات افتراضيًا. افتح: إعدادات Brave ← الخصوصية وأمان ← شغّل «Use Google services for push messaging»، وبعدها ارجع هنا وأعد المحاولة. أو افتح الموقع من متصفح Chrome.</div>
                : <div className="azu-push-note">المتصفح مش قادر يوصل لخدمة الإشعارات على الجهاز ده. جرّب متصفح Chrome، وتأكد إن خدمات Google مفعّلة على الموبايل.</div>)}
            {state === 'error' && <div className="azu-push-note">حصل خطأ غير متوقع أثناء تشغيل الإشعارات. أعد المحاولة، ولو استمر جرّب من متصفح Chrome.</div>}
            {busy && phase && <div className="azu-push-phase">{phase}</div>}
            {err && <div className="azu-admin-err">{err}</div>}
        </div>
        <button type="button" className={`azu-btn ${state === 'on' ? 'azu-btn-outline' : 'azu-btn-primary'}`} disabled={busy} onClick={() => turn(state !== 'on')}>
            {busy ? 'لحظات…' : state === 'on' ? 'إيقاف الإشعارات' : 'تشغيل الإشعارات'}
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
            <p dir="auto">الإشعارات تظهر بعد تسجيل الدخول.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">تسجيل الدخول</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">
        {head}
        <PushCard />
        <p className="azu-notif-lead" dir="auto">كل ما يُضاف إلى قسمك الدراسي، وتعديلات الجدول، والإشعارات الإدارية. {marking ? 'جارٍ تعليمها كمقروءة…' : ''}</p>
        {err && <p className="azu-admin-err" dir="auto">{err}</p>}
        {rows === null && !err && <p dir="auto">لحظات…</p>}
        {rows && rows.length === 0 && <p dir="auto">لا توجد إشعارات بعد.</p>}
        {rows && rows.length > 0 && <ul className="azu-notif-list">
            {rows.map((r) => <li key={r.id} className={`azu-notif-item${r.is_read ? '' : ' is-new'}`}>
                <div className="azu-notif-top">
                    <span className="azu-notif-tag">{notifEventAr(r.event_key)}</span>
                    <span className="azu-notif-when">{notifWhen(r.created_at)}</span>
                </div>
                <div className="azu-notif-title" dir="auto">{r.title}</div>
                {r.body && <div className="azu-notif-body" dir="auto">{r.body}</div>}
                {r.link && (r.link.startsWith('/')
                    ? <Link to={r.link} className="azu-notif-link">فتح <Icon name="arrow" size={14} /></Link>
                    : <a href={r.link} target="_blank" rel="noreferrer" className="azu-notif-link">فتح <Icon name="extlink" size={14} /></a>)}
            </li>)}
        </ul>}
    </section>;
}
