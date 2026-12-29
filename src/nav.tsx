import React from 'react';
import { Link, NavLink } from '@app/router';
import { Icon } from './Icon';
import { searchAll, SEARCH_GROUP_ORDER, logSearchMiss, normAr, type SearchItem } from './search';
import { call } from './api';
import { useAuth } from './auth';
import { useAcad } from './acadStore';
import { Avatar } from './Avatar';
import { useSite, switchOn } from './siteStore';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { useHeaderStagger } from './headerStagger';

/* Native <dialog> modals: they live in the browser top layer, so they stay
   pinned to the screen even inside the full-height File viewer iframe. */

function useModal(onClose: () => void) {
    const ref = React.useRef<HTMLDialogElement>(null);
    React.useEffect(() => {
        const d = ref.current;
        if (d && !d.open) d.showModal();
    }, []);
    React.useEffect(() => {
        const d = ref.current;
        if (!d) return;
        const h = () => onClose();
        d.addEventListener('close', h);
        d.addEventListener('cancel', h);
        return () => { d.removeEventListener('close', h); d.removeEventListener('cancel', h); };
    }, [onClose]);
    return ref;
}

/* Two rows on desktop: the seven a student uses every day, then the rest.
   Three extra tabs in one row is what breaks a header, so the split follows use. */
type NavItem = { to: string; k: string; end?: boolean };
const NAV_PRIMARY: NavItem[] = [
    { to: '/', k: 'nav.home', end: true },
    { to: '/academic', k: 'nav.academic' },
    { to: '/tools', k: 'nav.tools' },
    { to: '/research', k: 'nav.research' },
    { to: '/activities', k: 'nav.activities' },
    { to: '/community', k: 'nav.community' },
    { to: '/alumni', k: 'nav.alumni' },
];
const NAV_SECONDARY: NavItem[] = [
    { to: '/scholarships', k: 'nav.scholarships' },
    { to: '/experiences', k: 'nav.experiences' },
    { to: '/opportunities', k: 'nav.opportunities' },
    { to: '/news', k: 'nav.news' },
    { to: '/about', k: 'nav.about' },
];
/* The drawer keeps the same items under three headings, so a phone gets a short
   grouped list instead of thirteen links in one column. */
const NAV_GROUPS: { key: string; items: NavItem[] }[] = [
    { key: 'STUDY', items: [
        { to: '/', k: 'nav.home', end: true }, { to: '/academic', k: 'nav.academic' },
        { to: '/tools', k: 'nav.tools' }, { to: '/research', k: 'nav.research' },
        { to: '/scholarships', k: 'nav.scholarships' }, { to: '/news', k: 'nav.news' },
    ] },
    { key: 'COMMUNITY', items: [
        { to: '/activities', k: 'nav.activities' }, { to: '/community', k: 'nav.community' },
        { to: '/alumni', k: 'nav.alumni' }, { to: '/experiences', k: 'nav.experiences' },
        { to: '/opportunities', k: 'nav.opportunities' },
    ] },
    { key: 'ABOUT', items: [{ to: '/about', k: 'nav.about' }] },
];

export function SignInLink({ className = 'azu-signin', onNavigate }: { className?: string; onNavigate?: () => void }) {
    const session = useAuth();
    return <Link to="/signin" className={className} onClick={onNavigate} aria-label={session ? (session.user.fullName || t('header.account')) : t('header.signin')}>
        {session ? <Avatar size={22} /> : <Icon name="user" size={16} />} <span className="azu-signin-label" title={session ? (session.user.fullName || t('header.account')) : t('header.signin')}>{session ? (session.user.fullName || t('header.account')) : t('header.signin')}</span>
    </Link>;
}

/* Menu links that a section switch can hide (panel: أقسام الموقع). */
const SWITCH_OF: Record<string, string> = { '/activities': 'activities', '/community': 'community', '/alumni': 'alumni', '/opportunities': 'opportunities', '/experiences': 'experiences' };

export function TopNavLinks({ onNavigate, variant = 'bar' }: { onNavigate?: () => void; variant?: 'bar' | 'list' }) {
    const site = useSite();
    useLang();
    const show = (n: NavItem) => { const k = SWITCH_OF[n.to]; return !k || switchOn(site, k); };
    const link = (n: NavItem) => <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}>{t(n.k)}</NavLink>;
    if (variant === 'list') {
        return <>{NAV_GROUPS.map((gr) => {
            const items = gr.items.filter(show);
            if (!items.length) return null;
            return <div className="azu-navgroup" key={gr.key}>
                <span className="azu-navgroup-label">{t('nav.group.' + gr.key.toLowerCase())}</span>
                {items.map(link)}
            </div>;
        })}</>;
    }
    return <div className="azu-navrows">
        <div className="azu-navrow is-main">{NAV_PRIMARY.filter(show).map(link)}</div>
        <div className="azu-navrow is-more">{NAV_SECONDARY.filter(show).map(link)}</div>
    </div>;
}

export function MobileNav({ onClose, onSearch }: { onClose: () => void; onSearch?: () => void }) {
    const ref = useModal(onClose);
    const navRef = React.useRef<HTMLDivElement | null>(null);
    useHeaderStagger(navRef);
    return <dialog ref={ref} className="azu-drawer" aria-label={t('header.menu')}>
        <div className="azu-drawer-head">
            <span className="azu-drawer-title">AZU Science</span>
            <button type="button" className="azu-iconbtn" aria-label={t('header.close_menu')} onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        {onSearch && <button type="button" className="azu-drawer-search" onClick={() => { onClose(); onSearch(); }}>
            <Icon name="search" size={17} /><span>{t('header.search')}</span>
        </button>}
        <div ref={navRef} style={{ display: 'contents' }}>
        <nav className="azu-drawer-nav" aria-label={t('nav.home')}>
            <TopNavLinks onNavigate={onClose} variant="list" />
        </nav>
        </div>
        <div className="azu-drawer-support">
            <Link to="/faq" onClick={onClose}>{t('nav.faq')}</Link>
            <Link to="/contact" onClick={onClose}>{t('nav.contact')}</Link>
            <Link to="/report" onClick={onClose}>{t('nav.report')}</Link>
        </div>
        <SignInLink className="azu-signin azu-drawer-signin" onNavigate={onClose} />
    </dialog>;
}

export function SearchOverlay({ initial = '', onClose }: { initial?: string; onClose: () => void }) {
    const ref = useModal(onClose);
    const [q, setQ] = React.useState(initial);
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useEffect(() => { window.setTimeout(() => inputRef.current?.focus(), 60); }, []);
    const acadVer = useAcad();
    const me = useAuth();
    const site = useSite();
    /* نتيجة البحث بتختفي مع القسم المقفول، زي رابطه في الهيدر والفوتر. */
    const results = searchAll(q, acadVer, me?.user.faculty)
        .filter((r) => { const k = SWITCH_OF[r.to]; return !k || switchOn(site, k); });
    /* كلمة مفيش عليها نتيجة بتتسجل بعد وقفة قصيرة، عشان مانسجّلش كل حرف بيكتبه الطالب. */
    const missTerm = q.trim().toLowerCase();
    React.useEffect(() => {
        if (missTerm.length < 3 || results.length > 0) return;
        const id = window.setTimeout(() => logSearchMiss(missTerm, document.documentElement.lang || 'ar', me?.user.faculty), 1500);
        return () => window.clearTimeout(id);
    }, [missTerm, results.length, me?.user.faculty]);
    /* ٢٩ ديسمبر (برنامج التطوير، البند ٢): البحث كان بيلف على الأقسام والصفحات
       والمقررات المعروفة بس. المحتوى اللي في القاعدة (مصطلحات المعجم، مصادر البحث،
       الملفات المرفوعة) مكانش بيتلاقى. ده بيضيفه كمجموعة زيادة — قراءة بس. */
    const [live, setLive] = React.useState<SearchItem[]>([]);
    /* بننادي الدالة من نفس onChange بدل ما نعتمد على effect بيراقب الحالة:
       الـeffect كان بيتبني صح بس الطلب مكانش بيطلع أصلًا في الأوفرلاي. */
    const liveTimer = React.useRef<number | null>(null);
    const runLive = React.useCallback((raw: string) => {
        if (liveTimer.current) window.clearTimeout(liveTimer.current);
        const term = raw.trim();
        if (term.length < 3) { setLive([]); return; }
        liveTimer.current = window.setTimeout(() => {
            const enc = `*${encodeURIComponent(term)}*`;
            Promise.all([
                call(`/site_dict?select=en,ar,def&or=(en.ilike.${enc},ar.ilike.${enc})&limit=6`).then((r) => r.json()).catch(() => []),
                call(`/research_resources?select=name,ar,about&or=(name.ilike.${enc},ar.ilike.${enc})&limit=6`).then((r) => r.json()).catch(() => []),
                call(`/files?select=title,kind&title=ilike.${enc}&deleted_at=is.null&limit=6`).then((r) => r.json()).catch(() => []),
            ]).then(([dict, res, files]) => {
                const out: SearchItem[] = [];
                for (const d of Array.isArray(dict) ? dict : []) out.push({ g: pickLang('Platform content', 'محتوى المنصة'), t: `${d.en || ''} — ${d.ar || ''}`, s: (d.def || '').slice(0, 90), to: `/tools/dictionary?q=${encodeURIComponent(d.en || d.ar || '')}`, k: normAr(`${d.en || ''} ${d.ar || ''} ${d.def || ''}`) });
                for (const r of Array.isArray(res) ? res : []) out.push({ g: pickLang('Platform content', 'محتوى المنصة'), t: r.name || r.ar || '', s: (r.about || '').slice(0, 90), to: '/research', k: normAr(`${r.name || ''} ${r.ar || ''} ${r.about || ''}`) });
                for (const f of Array.isArray(files) ? files : []) out.push({ g: pickLang('Files', 'ملفات'), t: f.title || '', to: '/academic', k: normAr(f.title || '') });
                setLive(out.slice(0, 12));
            });
        }, 300);
    }, []);
    React.useEffect(() => { if (initial.trim()) runLive(initial); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
    const all = [...results, ...live];
    const byGroup: Record<string, typeof all> = {};
    for (const r of all) (byGroup[r.g] ??= []).push(r);
    return <dialog ref={ref} className="azu-searchdlg" aria-label={t('header.search')} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
        <div className="azu-search-panel">
            <div className="azu-search-bar">
                <Icon name="search" size={18} />
                <input ref={inputRef} className="azu-search-input" dir="auto"
                    placeholder={t('search.placeholder')}
                    value={q} onChange={(e) => { setQ(e.target.value); runLive(e.target.value); }} />
                <button type="button" className="azu-iconbtn" aria-label={t('search.close')} onClick={onClose}><Icon name="close" size={17} /></button>
            </div>
            <div className="azu-search-results">
                {q.trim() !== '' && all.length === 0 && <div className="azu-search-empty" dir="auto">{t('search.empty')}</div>}
                {[...SEARCH_GROUP_ORDER, pickLang('Platform content', 'محتوى المنصة'), pickLang('Files', 'ملفات')].filter(g => byGroup[g]?.length).map(g => <div key={g} className="azu-search-group">
                    <div className="azu-search-group-name" dir="auto">{g}</div>
                    {byGroup[g].slice(0, 8).map((r, i) => <Link key={`${r.to}-${i}`} to={r.to} className="azu-search-item" onClick={onClose} dir="auto">
                        <span className="azu-search-item-t">{pickLang(r.t, r.ta ?? r.t)}</span>
                        {r.s && <span className="azu-search-item-s">{r.s}</span>}
                    </Link>)}
                </div>)}
            </div>
        </div>
    </dialog>;
}
