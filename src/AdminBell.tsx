import React from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { humanErr } from './errs';
import { notifWhen } from './notif';
import { NotifBell } from './Notifications';
import { AdminNotifRow, AdminNotifState, adminNotifState, adminNotifFeed, adminNotifMarkRead, adminNotifMarkAll, adminNotifText, adminNotifChanged, ADMIN_NOTIF_CHANGED, cachedAdminFlag, rememberAdminFlag } from './adminNotif';

/* جرس إشعارات لوحة الإشراف.
   بيظهر للأدمنز بس (سوبر أو أي حد عنده صلاحية مسجلة) — الطالب العادي بيشوف
   جرس إشعارات الطالب زي ما هو. الضغط على إشعار بيفتح لوحة الإشراف على التاب
   اللي المفروض يتاخد منه الإجراء. */

/* ٣١ ديسمبر: إشعار «نشاط مستني مراجعتك» لازم يوديه على النشاط نفسه، مش على
   التاب بس. meta.activity_id هو اللي بيحدد النشاط. */
function notifActivityId(r: AdminNotifRow): number {
    const v = r.meta ? (r.meta as Record<string, unknown>).activity_id : null;
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

function goAdminTab(tab: string, act?: number): void {
    try { sessionStorage.setItem('azu_admin_tab', tab); } catch { /* storage blocked */ }
    /* لو اللوحة مفتوحة بالفعل، الحدث بيغيّر التاب من غير ما الصفحة تعيد التحميل. */
    try { window.dispatchEvent(new CustomEvent('azu-admin-goto', { detail: { tab, act } })); } catch { /* بيئة بلا window */ }
}

const adminUrl = (tab: string, act?: number) => `/admin?tab=${encodeURIComponent(tab)}${act ? `&act=${act}` : ''}`;

export function AdminBell({ initialUnread }: { initialUnread?: number } = {}) {
    useLang();
    const nav = useNavigate();
    const session = useAuth();
    /* الجرس بيرسم جوه الهيدر اللي أصلاً جاب الحالة، فبنبدأ بالرقم ده بدل نداء تاني فوري. */
    const [unread, setUnread] = React.useState(initialUnread ?? 0);
    const [open, setOpen] = React.useState(false);
    const [rows, setRows] = React.useState<AdminNotifRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const wrap = React.useRef<HTMLDivElement>(null);
    const panel = React.useRef<HTMLDivElement>(null);
    const [pos, setPos] = React.useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);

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
            const t = e.target as Node;
            if (wrap.current?.contains(t)) return;
            /* اللوحة بقت portal على body، فمش جوه الـwrap؛ الضغط جواها ما يقفلش. */
            if (panel.current?.contains(t)) return;
            setOpen(false);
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

    /* اللوحة بتترسم portal على body عشان تفضل مستقلة عن أي transform أو filter
       على الهيدر (الهيدر بيعمل animation على أبنائه وبيسيب transform عليهم)،
       فبنحسب مكانها من مكان زرار الجرس نفسه. */
    const placePanel = React.useCallback(() => {
        const btn = wrap.current?.querySelector('button');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const margin = 8;
        const width = Math.min(400, vw - margin * 2);
        const rtl = document.documentElement.dir === 'rtl';
        /* بنحاذي حرف اللوحة مع حرف الجرس، وبنزحلقها لو خرجت عن الشاشة. */
        const raw = rtl ? r.left : r.right - width;
        const left = Math.max(margin, Math.min(raw, vw - width - margin));
        const top = Math.max(margin, Math.min(r.bottom + 10, vh - 160));
        const cap = vw > 620 ? 560 : vh;
        const maxHeight = Math.max(180, Math.min(vh - top - margin, cap));
        setPos({ top, left, width, maxHeight });
    }, []);

    React.useEffect(() => {
        if (!open) return;
        placePanel();
        const on = () => placePanel();
        window.addEventListener('resize', on);
        window.addEventListener('scroll', on, true);
        return () => {
            window.removeEventListener('resize', on);
            window.removeEventListener('scroll', on, true);
        };
    }, [open, placePanel]);

    const openPanel = async () => {
        placePanel();
        setOpen(true);
        setErr('');
        if (rows === null) {
            try { setRows(await adminNotifFeed(40)); }
            catch (ex) { setErr(humanErr(ex, pickLang('Could not load notifications.', 'مش قادر أجيب الإشعارات.'))); }
        }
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
        const act = notifActivityId(r);
        goAdminTab(r.tab, act);
        if (!window.location.hash.startsWith('#/admin')) nav(adminUrl(r.tab, act));
    };

    if (!session) return null;

    /* جرس الإدارة لوحده: الرقم = إشعارات الإدارة بس، وجرس الطالب جنبه في الهيدر
       شايل إشعارات الطالب زي أي طالب عادي. */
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
            <span className="azu-bell-crown" aria-hidden="true"><Icon name="crown" size={13} /></span>
            {unread > 0 && <span className="azu-bell-badge">{unread > 99 ? '99+' : unread}</span>}
        </button>

        {open && pos && createPortal(<div
            className="azu-anotif-panel"
            role="dialog"
            aria-label={pickLang('Admin notifications', 'إشعارات الإدارة')}
            tabIndex={-1}
            ref={panel}
            style={{ position: 'fixed', top: pos.top, left: pos.left, right: 'auto', bottom: 'auto', width: pos.width, maxHeight: pos.maxHeight }}
        >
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
                <button type="button" className="azu-anotif-footlink" onClick={() => { setOpen(false); nav('/admin/notifications'); }}>
                    <Icon name="crown" size={14} /> {pickLang('All admin notifications', 'كل إشعارات الإدارة')}
                </button>
                <button type="button" className="azu-anotif-footlink" onClick={() => { setOpen(false); void refresh(); nav('/admin'); }}>
                    <Icon name="shield" size={14} /> {pickLang('Admin panel', 'لوحة الإشراف')}
                </button>
            </div>
        </div>, document.body)}
    </div>;
}


/* لوحة إشعارات الإدارة: نفس قايمة الجرس بس على صفحة كاملة — كل حاجة محتاجة قرار
   الأدمن في نطاقه، بفلتر «غير مقروء»، وكل سطر بيفتح التاب اللي بيتاخد منه الإجراء.
   القاعدة هي اللي بتحدد مين يشوف إيه (admin_notif_feed)، والصفحة بتعرض بس. */
export function AdminNotifsPage() {
    useLang();
    const nav = useNavigate();
    const session = useAuth();
    const [state, setState] = React.useState<AdminNotifState | null>(null);
    const [rows, setRows] = React.useState<AdminNotifRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [onlyUnread, setOnlyUnread] = React.useState(false);

    const load = React.useCallback(async () => {
        try {
            const [st, feed] = await Promise.all([adminNotifState(), adminNotifFeed(200)]);
            setState(st);
            setRows(feed);
            setErr('');
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not load the notifications.', 'مش قادر أجيب الإشعارات.')));
        }
    }, []);

    const uid = session?.user.id;
    React.useEffect(() => { if (uid) void load(); }, [uid, load]);

    const markAll = async () => {
        if (busy) return;
        setBusy(true);
        setErr('');
        try {
            await adminNotifMarkAll();
            setRows((cur) => (cur ? cur.map((x) => ({ ...x, is_read: true })) : cur));
            setState((cur) => (cur ? { ...cur, unread: 0 } : cur));
            adminNotifChanged();
        } catch (ex) {
            setErr(humanErr(ex, pickLang('Could not mark them as read.', 'مش قادر أعلّمهم كمقروء.')));
        } finally { setBusy(false); }
    };

    const openItem = (r: AdminNotifRow) => {
        if (!r.is_read) {
            setRows((cur) => (cur ? cur.map((x) => (x.notif_key === r.notif_key ? { ...x, is_read: true } : x)) : cur));
            setState((cur) => (cur ? { ...cur, unread: Math.max(0, cur.unread - 1) } : cur));
            adminNotifMarkRead([r.notif_key]).then(() => adminNotifChanged()).catch(() => { /* علامة القراءة مش حرجة */ });
        }
        const act = notifActivityId(r);
        goAdminTab(r.tab, act);
        nav(adminUrl(r.tab, act));
    };

    const head = <>
        <div className="azu-kicker">{pickLang('ADMIN NOTIFICATIONS', 'إشعارات الإدارة')}</div>
        <h1 className="azu-title">{pickLang('Admin notifications', 'إشعارات الإدارة')} <span className="azu-anotif-titlecrown" aria-hidden="true"><Icon name="crown" size={22} /></span></h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">{pickLang('This page shows the notifications that need an admin decision. Sign in with your admin account.', 'الصفحة دي بتعرض الإشعارات اللي محتاجة قرار من الأدمن. سجّل الدخول بحساب الإشراف.')}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{pickLang('Sign in', 'تسجيل الدخول')}</Link></p>
        </section>;
    }

    const isAdmin = state ? state.is_admin : true;
    const unread = state ? state.unread : (rows || []).filter((x) => !x.is_read).length;
    const shown = (rows || []).filter((x) => (onlyUnread ? !x.is_read : true));

    return <section className="azu-section azu-flow">
        {head}
        <p className="azu-notif-lead" dir="auto">{pickLang('Everything in your scope that needs a decision: pending items, join requests, removal requests and new messages. Opening one takes you straight to the tab it came from.', 'كل حاجة في نطاقك محتاجة قرار: العناصر المستنية الاعتماد، طلبات الانضمام، طلبات الإزالة، والرسائل الجديدة. فتح أي إشعار بيوديك على طول للتاب اللي جه منه.')}</p>

        {err && <p className="azu-admin-err" dir="auto" role="alert">{err}</p>}
        {!isAdmin && <p dir="auto">{pickLang('This account has no supervision role, so there are no admin notifications for it.', 'الحساب ده مالوش صلاحية إشراف، فمفيش إشعارات إدارة ليه.')}</p>}

        {isAdmin && <>
            <div className="azu-anotif-actions">
                <div className="azu-anotif-chips" role="tablist" aria-label={pickLang('Filter', 'فلتر')}>
                    <button type="button" role="tab" aria-selected={!onlyUnread} className={`azu-anotif-chip${!onlyUnread ? ' is-on' : ''}`} onClick={() => setOnlyUnread(false)}>
                        {pickLang('All', 'الكل')} ({rows ? rows.length : 0})
                    </button>
                    <button type="button" role="tab" aria-selected={onlyUnread} className={`azu-anotif-chip${onlyUnread ? ' is-on' : ''}`} onClick={() => setOnlyUnread(true)}>
                        {pickLang('Unread', 'غير مقروء')} ({unread})
                    </button>
                </div>
                <div className="azu-anotif-actions-right">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => void load()}>{pickLang('Refresh', 'تحديث')}</button>
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || unread === 0} onClick={() => void markAll()}>
                        {busy ? pickLang('One moment…', 'لحظة…') : pickLang('Mark all as read', 'تعليم الكل كمقروء')}
                    </button>
                </div>
            </div>

            {rows === null && !err && <p dir="auto">{pickLang('One moment…', 'لحظة…')}</p>}
            {rows !== null && shown.length === 0 && <p dir="auto">{onlyUnread
                ? pickLang('Nothing unread. Everything is handled.', 'مفيش حاجة غير مقروءة. كله اتظبط.')
                : pickLang('Nothing needs your decision right now.', 'مفيش حاجة محتاجة قرارك دلوقتي.')}</p>}

            {shown.length > 0 && <ul className="azu-anotif-page">
                {shown.map((r) => {
                    const t = adminNotifText(r);
                    return <li key={r.notif_key} className={`azu-anotif-pagerow${r.is_read ? '' : ' is-new'}`}>
                        <div className="azu-anotif-pagemain">
                            <span className="azu-anotif-top">
                                <span className="azu-anotif-kind"><Icon name={t.icon} size={13} /> {t.tag}</span>
                                <span className="azu-anotif-when">{notifWhen(r.created_at)}</span>
                            </span>
                            <span className="azu-anotif-name">{t.title}</span>
                            {t.body && <span className="azu-anotif-body">{t.body}</span>}
                        </div>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm azu-anotif-open" onClick={() => openItem(r)}>
                            {pickLang('Open', 'افتح')} <Icon name="arrow" size={14} />
                        </button>
                    </li>;
                })}
            </ul>}

            <p className="azu-anotif-panelfoot">
                <Link to="/admin" className="azu-anotif-footlink"><Icon name="shield" size={14} /> {pickLang('Admin panel', 'لوحة الإشراف')}</Link>
                <Link to="/notifications" className="azu-anotif-footlink"><Icon name="bell" size={14} /> {pickLang('Student notifications', 'إشعارات الطالب')}</Link>
            </p>
        </>}
    </section>;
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
    /* ٣٠ ديسمبر (تصحيح مصطفى): جرسين منفصلين. جرس الطالب زي أي طالب عادي،
       وجرس الإدارة بتاج جنبه للأدمن بأي شكل — role admin أو صف في admin_grants. */
    return <>
        <NotifBell />
        {isAdmin === true && <AdminBell initialUnread={adminUnread} />}
    </>;
}
