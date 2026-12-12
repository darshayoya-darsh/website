import React from 'react';
import { Link, NavLink } from '@app/router';
import { Icon } from './Icon';
import { searchAll, SEARCH_GROUP_ORDER } from './search';
import { useAuth } from './auth';
import { useAcad } from './acadStore';
import { Avatar } from './Avatar';
import { useSite, switchOn } from './siteStore';
import { t, useLang } from './i18n';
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

const NAV_ITEMS: { to: string; k: string; end?: boolean }[] = [
    { to: '/', k: 'nav.home', end: true },
    { to: '/academic', k: 'nav.academic' },
    { to: '/tools', k: 'nav.tools' },
    { to: '/research', k: 'nav.research' },
    { to: '/scholarships', k: 'nav.scholarships' },
    { to: '/experiences', k: 'nav.experiences' },
    { to: '/opportunities', k: 'nav.opportunities' },
    { to: '/news', k: 'nav.news' },
    { to: '/community', k: 'nav.community' },
    { to: '/about', k: 'nav.about' },
];

export function SignInLink({ className = 'azu-signin', onNavigate }: { className?: string; onNavigate?: () => void }) {
    const session = useAuth();
    return <Link to="/signin" className={className} onClick={onNavigate} aria-label={session ? (session.user.fullName || t('header.account')) : t('header.signin')}>
        {session ? <Avatar size={22} /> : <Icon name="user" size={16} />} <span className="azu-signin-label" title={session ? (session.user.fullName || t('header.account')) : t('header.signin')}>{session ? (session.user.fullName || t('header.account')) : t('header.signin')}</span>
    </Link>;
}

/* Menu links that a section switch can hide (panel: أقسام الموقع). */
const SWITCH_OF: Record<string, string> = { '/community': 'community', '/opportunities': 'opportunities', '/experiences': 'experiences' };

export function TopNavLinks({ onNavigate }: { onNavigate?: () => void }) {
    const site = useSite();
    useLang();
    return <>{NAV_ITEMS.filter(n => { const k = SWITCH_OF[n.to]; return !k || switchOn(site, k); })
        .map((n) => <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}>{t(n.k)}</NavLink>)}</>;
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
            <TopNavLinks onNavigate={onClose} />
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
    const results = searchAll(q, acadVer, me?.user.faculty);
    const byGroup: Record<string, typeof results> = {};
    for (const r of results) (byGroup[r.g] ??= []).push(r);
    return <dialog ref={ref} className="azu-searchdlg" aria-label={t('header.search')} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
        <div className="azu-search-panel">
            <div className="azu-search-bar">
                <Icon name="search" size={18} />
                <input ref={inputRef} className="azu-search-input" dir="auto"
                    placeholder={t('search.placeholder')}
                    value={q} onChange={(e) => setQ(e.target.value)} />
                <button type="button" className="azu-iconbtn" aria-label={t('search.close')} onClick={onClose}><Icon name="close" size={17} /></button>
            </div>
            <div className="azu-search-results">
                {q.trim() !== '' && results.length === 0 && <div className="azu-search-empty" dir="auto">{t('search.empty')}</div>}
                {SEARCH_GROUP_ORDER.filter(g => byGroup[g]?.length).map(g => <div key={g} className="azu-search-group">
                    <div className="azu-search-group-name" dir="auto">{g}</div>
                    {byGroup[g].slice(0, 8).map((r, i) => <Link key={`${r.to}-${i}`} to={r.to} className="azu-search-item" onClick={onClose} dir="auto">
                        <span className="azu-search-item-t">{r.t}</span>
                        {r.s && <span className="azu-search-item-s">{r.s}</span>}
                    </Link>)}
                </div>)}
            </div>
        </div>
    </dialog>;
}
