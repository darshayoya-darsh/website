import React from 'react';
import { useNavigate } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { humanErr } from './errs';
import { notifUnread, notifWhen } from './notif';
import { NotifBell } from './Notifications';
import { AdminNotifRow, adminNotifState, adminNotifFeed, adminNotifMarkRead, adminNotifMarkAll, adminNotifText, adminNotifChanged, ADMIN_NOTIF_CHANGED, cachedAdminFlag, rememberAdminFlag } from './adminNotif';

/* جرس إشعارات لوحة الإشراف.
   بيظهر للأدمنز بس (سوبر أو أي حد عنده صلاحية مسجلة) — الطالب العادي بيشوف
   جرس إشعارات الطالب زي ما هو. الضغط على إشعار بيفتح لوحة الإشراف على التاب
   اللي المفروض يتاخد منه الإجراء. */

function goAdminTab(tab: string): void {
    try { sessionStorage.setItem('azu_admin_tab', tab); } catch { /* storage blocked */ }
    /* لو اللوحة مفتوحة بالفعل، الحدث بيغيّر التاب من غير ما الصفحة تعيد التحميل. */
    try { window.dispatchEvent(new CustomEvent('azu-admin-goto', { detail: { tab } })); } catch { /* بيئة بلا window */ }
}

export function AdminBell({ initialUnread }: { initialUnread?: number } = {}) {
    useLang();
    const nav = useNavigate();
    const session = useAuth();
    /* الجرس بيرسم جوه الهيدر اللي أصلاً جاب الحالة، فبنبدأ بالرقم ده بدل نداء تاني فوري. */
    const [unread, setUnread] = React.useState(initialUnread ?? 0);
    const [studentUnread, setStudentUnread] = React.useState(0);
    const [open, setOpen] = React.useState(false);
    const [rows, setRows] = React.useState<AdminNotifRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const wrap = React.useRef<HTMLDivElement>(null);
    const panel = React.useRef<HTMLDivElement>(null);

    const uid = session?.user.id;

    const loadCount = React.useCallback(() => {
        adminNotifState()
            .then((s) => setUnread(s.unread))
            .catch(() => { /* الجرس بيسكت لو الشبكة وقعت، مش بيطلع خطأ */ });
    }, []);

    React.useEffect(() => {
        /* بنعتمد على هوية المستخدم مش على كائن الجلسة: تجديد التوكن بيعمل كائن جديد
           بنفس المستخدم، وكان بيخلي الجرس يعيد النداء من غير داعي. */
        if (!uid) return;
        /* لو الهيدر ما جابلناش الرقم بعد، بنجيبه مرة واحدة. */
        if (initialUnread === undefined) loadCount();
        const t = window.setInterval(loadCount, 180000);
        const on = () => loadCount();
        window.addEventListener('focus', on);
        window.addEventListener(ADMIN_NOTIF_CHANGED, on);
        return () => {
            window.clearInterval(t);
            window.removeEventListener('focus', on);
            window.removeEventListener(ADMIN_NOTIF_CHANGED, on);
        };
    }, [uid, loadCount, initialUnread]);

    /* الرقم اللي الهيدر جابه بيوصل بعد أول رندر؛ بناخده من غير نداء جديد. */
    React.useEffect(() => {
        if (typeof initialUnread === 'number') setUnread(initialUnread);
    }, [initialUnread]);

    React.useEffect(() => {
        if (!open) return;
        const onDoc = (e: MouseEvent) => {
            if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown', onKey);
        panel.current?.focus();
        return () => {
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const openPanel = async () => {
        setOpen(true);
        setErr('');
        if (rows === null) {
            try { setRows(await adminNotifFeed(40)); }
            catch (ex) { setErr(humanErr(ex, pickLang('Could not load notifications.', 'مش قادر أجيب الإشعارات.'))); }
        }
        notifUnread().then(setStudentUnread).catch(() => { /* اختياري */ });
    };

    const refresh = async () => {
        try { setRows(await adminNotifFeed(40)); }
        catch (ex) { setErr(humanErr(ex, pickLang('Could not load notifications.', 'مش قادر أجيب الإشعارات.'))); }
    };

    const markAll = async () => {
        if (busy) return;
        setBusy(true);
        setErr('');
        try {
            await adminNotifMarkAll();
            setRows((cur) => (cur ? cur.map((x) => ({ ...x, is_read: true })) : cur));
            setUnread(0);
            adminNotifChanged();
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not mark them as read.', 'مش قادر أعلّمهم كمقروء.')));
        } finally { setBusy(false); }
    };

    const openItem = (r: AdminNotifRow) => {
        setRows((cur) => (cur ? cur.map((x) => (x.notif_key === r.notif_key ? { ...x, is_read: true } : x)) : cur));
        if (!r.is_read) {
            setUnread((u) => Math.max(0, u - 1));
            adminNotifMarkRead([r.notif_key]).then(() => adminNotifChanged()).catch(() => { /* علامة القراءة مش حرجة */ });
        }
        setOpen(false);
        goAdminTab(r.tab);
        if (!window.location.hash.startsWith('#/admin')) nav(`/admin?tab=${encodeURIComponent(r.tab)}`);
    };

    if (!session) return null;

    const label = unread
        ? pickLang(`Admin notifications (${unread} new)`, `إشعارات الإدارة (${unread} جديد)`)
        : pickLang('Admin notifications', 'إشعارات الإدارة');

    return <div className="azu-anotif-wrap" ref={wrap}>
        <button
            type="button"
            className="azu-iconbtn azu-bell azu-bell-admin"
            aria-label={label}
            title={label}
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => (open ? setOpen(false) : void openPanel())}
        >
            <Icon name="bell" size={18} />
            <span className="azu-bell-crown" aria-hidden="true"><Icon name="crown" size={10} /></span>
            {unread > 0 && <span className="azu-bell-badge">{unread > 99 ? '99+' : unread}</span>}
        </button>

        {open && <div className="azu-anotif-panel" role="dialog" aria-label={pickLang('Admin notifications', 'إشعارات الإدارة')} tabIndex={-1} ref={panel}>
            <div className="azu-anotif-head">
                <span className="azu-anotif-headtitle">{pickLang('Admin notifications', 'إشعارات الإدارة')}</span>
                {unread > 0 && <button type="button" className="azu-anotif-clear" disabled={busy} onClick={() => void markAll()}>
                    {busy ? pickLang('One moment…', 'لحظة…') : pickLang('Mark all as read', 'تعليم الكل كمقروء')}
                </button>}
            </div>

            {err && <div className="azu-anotif-err" role="alert">{err}</div>}
            {rows === null && !err && <div className="azu-anotif-empty">{pickLang('Loading…', 'بيحمّل…')}</div>}
            {rows !== null && rows.length === 0 && <div className="azu-anotif-empty">
                {pickLang('Nothing needs your decision right now.', 'مفيش حاجة محتاجة قرارك دلوقتي.')}
            </div>}
            {rows !== null && rows.length > 0 && <ul className="azu-anotif-list">
                {rows.map((r) => {
                    const t = adminNotifText(r);
                    return <li key={r.notif_key} className={`azu-anotif-item${r.is_read ? '' : ' is-new'}`}>
                        <button type="button" className="azu-anotif-btn" onClick={() => openItem(r)}>
                            <span className="azu-anotif-top">
                                <span className="azu-anotif-kind"><Icon name={t.icon} size={13} /> {t.tag}</span>
                                <span className="azu-anotif-when">{notifWhen(r.created_at)}</span>
                            </span>
                            <span className="azu-anotif-name">{t.title}</span>
                            {t.body && <span className="azu-anotif-body">{t.body}</span>}
                        </button>
                    </li>;
                })}
            </ul>}

            <div className="azu-anotif-foot">
                <button type="button" className="azu-anotif-footlink" onClick={() => { setOpen(false); void refresh(); nav('/admin'); }}>
                    <Icon name="shield" size={14} /> {pickLang('Admin panel', 'لوحة الإشراف')}
                </button>
                <button type="button" className="azu-anotif-footlink" onClick={() => { setOpen(false); nav('/notifications'); }}>
                    <Icon name="bell" size={14} /> {pickLang('Student notifications', 'إشعارات الطالب')}
                    {studentUnread > 0 ? ` (${studentUnread > 99 ? '99+' : studentUnread})` : ''}
                </button>
            </div>
        </div>}
    </div>;
}

/* جرس الهيدر: للأدمن جرس الإدارة، وللطالب جرسه المعتاد. */
export function HeaderBell() {
    const session = useAuth();
    const uid = session?.user.id;
    const [isAdmin, setIsAdmin] = React.useState<boolean | null>(() => cachedAdminFlag(uid));
    const [adminUnread, setAdminUnread] = React.useState<number | undefined>(undefined);

    React.useEffect(() => {
        if (!uid) { setIsAdmin(false); return; }
        let alive = true;
        setIsAdmin(cachedAdminFlag(uid));
        adminNotifState()
            .then((s) => { if (!alive) return; rememberAdminFlag(uid, s.is_admin); setIsAdmin(s.is_admin); setAdminUnread(s.unread); })
            .catch(() => { /* نسيب الحالة اللي في الذاكرة */ });
        return () => { alive = false; };
    }, [uid]);

    if (!session) return null;
    if (isAdmin === null) return null;
    /* ٢٩ ديسمبر: الأدمن بقى عنده الجرسين — جرس الطالب وجرس الإدارة بتاج فوقه.
       الطالب العادي زي ما هو: جرس واحد. */
    return isAdmin ? <><NotifBell /><AdminBell initialUnread={adminUnread} /></> : <NotifBell />;
}
