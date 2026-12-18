import React from 'react';
import { FileCard, Link, NavLink, Navigate, Route, Routes, useLocation } from '@app/router';
import { STATIC_NEWS } from './newsStatic';
import heroPhoto from './photos/hero-building.webp';
import { NewsItem, useLiveNews, mergeNews, newsView } from './news';
import logo64 from './photos/azu-logo-64.webp';
import logo128 from './photos/azu-logo-128.webp';
import logo256 from './photos/azu-logo-256.webp';
import aboutPhoto from './photos/founder-mustafa.jpg';
const AboutHeart = lazyChunk(() => import('./AboutHeart').then(m => ({ default: m.AboutHeart })));
import { DayCard } from './DayCard';
import { TrackNotice, YearStatusPage } from './YearTransfer';
import { OfficialName } from './Official';
import { ThemeSwitch } from './ThemeSwitch';
import { useHeaderStagger } from './headerStagger';
const PortfolioPage = lazyChunk(() => import('./Portfolio').then(m => ({ default: m.PortfolioPage })));
const CvPage = lazyChunk(() => import('./Portfolio').then(m => ({ default: m.CvPage })));
const RoadmapPage = lazyChunk(() => import('./Roadmap').then(m => ({ default: m.RoadmapPage })));
const RecommendationsPage = lazyChunk(() => import('./Recommendations').then(m => ({ default: m.RecommendationsPage })));
const JourneyPage = lazyChunk(() => import('./Journey').then(m => ({ default: m.JourneyPage })));
const AboutComments = lazyChunk(() => import('./AboutComments').then(m => ({ default: m.AboutComments })));

/* ---------- Data ---------- */

import { DEPARTMENTS, PROGRAMS, programsFor, COMPARE_PROGRAMS, GRADES, ACTIVE_GRADES, setActiveGrades, gradeFromPercent, gradeFromGPA, CALC_NOTE, SOFTWARE, SOFTWARE_DISCIPLINES, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { useAcad } from './acadStore';
import { acadLine } from './acadLine';
import { normAr } from './search';
import { bylawTracksFor, COURSE_FILES } from './bylaw';
import type { BylawTrack, BylawCourse } from './bylaw';
import { AgentChat, AGENT_OPEN_EVENT } from './AgentChat';
import SessionExpired from './SessionExpired';
import { createPortal } from 'react-dom';
import { rpc, call } from './api';
/* الشاشات التقيلة بتتحمّل عند فتحها بس، مش مع أول صفحة: لوحة الإدارة وصفحات
   الدخول والقانونية وصانع العرض. أسماء التصدير زي ما هي، فالاستخدام تحت مش اتغير. */
const PrivacyPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.TermsPage })));
const AuthPage = lazyChunk(() => import('./AuthPage').then(m => ({ default: m.AuthPage })));
const AdminPage = lazyChunk(() => import('./AdminPage').then(m => ({ default: m.AdminPage })));
import { MfaGate } from './MfaGate';
const ScheduleTool = lazyChunk(() => import('./ScheduleTool').then(m => ({ default: m.ScheduleTool })));
const DeckMakerPage = lazyChunk(() => import('./DeckMaker').then(m => ({ default: m.DeckMakerPage })));
const LabPage = lazyChunk(() => import('./Lab').then(m => ({ default: m.LabPage })));
const DictionaryPage = lazyChunk(() => import('./Dictionary').then(m => ({ default: m.DictionaryPage })));
import { Icon, BrandIcon } from './Icon';

/* The official Facebook page has no username; this numeric id is its canonical address. */
export const FB_PAGE = 'https://www.facebook.com/61575270810573/';
/* Mustafa's own profile, used only where the site gives his personal contact details. */
export const FB_PERSONAL = 'https://www.facebook.com/da.r.sh.415963/';
import { loadBatchLinks } from './batchLinks';
import type { BatchLinks } from './batchLinks';
import { MobileNav, SearchOverlay, TopNavLinks, SignInLink } from './nav';
const CommunityPage = lazyChunk(() => import('./Community').then(m => ({ default: m.CommunityPage })));
const ActivitiesPage = lazyChunk(() => import('./NewTabs').then(m => ({ default: m.ActivitiesPage })));
const AlumniPage = lazyChunk(() => import('./NewTabs').then(m => ({ default: m.AlumniPage })));
import { useSite, siteText, switchOn, progCfg, faqView, newsSeeded } from './siteStore';
import { Welcome, CompleteProfile, Suspended } from './Gate';
import { profileComplete } from './AcademicFields';
import { t, useLang, readLang } from './i18n';
import { LangSwitch } from './LangSwitch';
import { lazyChunk, ChunkBoundary } from './chunk';
import { cityLabel, pickLang, pickList, hoursLabel, langLabel } from './labels';
import { SW_AR } from './softwareAr';

/* English and Arabic names for the software fields, and the Arabic for each grade band. */
const SW_DISC_EN: Record<string, string> = { physics: 'sw.d_physics', astronomy: 'sw.d_astronomy', 'math-cs': 'sw.d_mathcs', chemistry: 'sw.d_chemistry', geology: 'sw.d_geology', biology: 'sw.d_biology' };
const swDisc = (id: string, ar: string) => pickLang(t(SW_DISC_EN[id] || ''), ar);
const GRADE_KEY: Record<string, string> = { Excellent: 'calc.g_excellent', 'Very good': 'calc.g_verygood', Good: 'calc.g_good', Pass: 'calc.g_pass', Fail: 'calc.g_fail' };
import { PROGRAM_AR } from './programAr';
import { msgSend } from './msg';
import { clearJustConfirmed, useAuth, getAuth, SUPA_URL, SUPA_KEY, WORKER_BASE, sendVerifyCode, verifyEmailCode } from './auth';
import { CaptchaBox, captchaOn } from './captcha';
import { Reveal, Crumb, onVp, inView, vp } from './ui';
const ExperiencesPage = lazyChunk(() => import('./Experiences').then(m => ({ default: m.ExperiencesPage })));
const SuggestionsPage = lazyChunk(() => import('./Suggestions').then(m => ({ default: m.SuggestionsPage })));
const NotificationsPage = lazyChunk(() => import('./Notifications').then(m => ({ default: m.NotificationsPage })));
import { HeaderBell } from './AdminBell';
const OpportunitiesPage = lazyChunk(() => import('./Opportunities').then(m => ({ default: m.OpportunitiesPage })));
const ResearchHub = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchHub })));
const ResearchAcademy = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchAcademy })));
const ResearchLibrary = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchLibrary })));
const ResearchTools = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchTools })));
const SkyTool = lazyChunk(() => import('./sky/Sky').then(m => ({ default: m.SkyTool })));
const MicroscopeTool = lazyChunk(() => import('./sky/Microscope').then(m => ({ default: m.MicroscopeTool })));
const HaemoTool = lazyChunk(() => import('./sky/Haemo').then(m => ({ default: m.HaemoTool })));
const ResearchJournals = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchJournals })));
const ResearchDisciplineById = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchDisciplineById })));
const ScholarshipsHub = lazyChunk(() => import('./Scholarships').then(m => ({ default: m.ScholarshipsHub })));
const ScholarshipSectionById = lazyChunk(() => import('./Scholarships').then(m => ({ default: m.ScholarshipSectionById })));
import { FAQ_AR, FAQ_UI_AR, ACC_AR } from './ar3';
import { useScholarships } from './schStore';
const WORKER_URL = WORKER_BASE;
const PeriodicTablePage = lazyChunk(() => import('./PeriodicTable').then(m => ({ default: m.PeriodicTablePage })));
const Models3DPage = lazyChunk(() => import('./Models3D').then(m => ({ default: m.Models3DPage })));
const GrapherPage = lazyChunk(() => import('./Grapher').then(m => ({ default: m.GrapherPage })));
const LabReportPage = lazyChunk(() => import('./LabReport').then(m => ({ default: m.LabReportPage })));
const PlannerPage = lazyChunk(() => import('./Planner').then(m => ({ default: m.PlannerPage })));
import { StudyHelperPage, STUDY_ENABLED } from './StudyHelper';
import { fileUrl, FILE_KINDS, fmtSize, courseLabel, chipLabel, listGradeScale } from './admin';
import { ItemViewer, VIEWABLE, ViewItem } from './ItemViewer';
import { loadSubject, type Term as DictTerm } from './dictData';
import { useResCats, catLabel } from './resStore';
import type { FileRow } from './admin';
import type { Dept, Program, SpecDetail, Track, Term, ListSection, Software, Faculty } from './data';
import { humanErr } from './errs';

const ASTRO_TRACKS = ['فلك وأرصاد', 'فلك خاص', 'أرصاد خاص'];

/* Live course files uploaded through the admin portal. Metadata reads run
   under the publishable key (RLS files_read_live is public); downloading
   needs a signed-in student (worker validates the session). */
function LiveFiles({ faculty, track, ar }: { faculty: string; track: string; ar: string }) {
    useLang();
    const [rows, setRows] = React.useState<FileRow[] | null>(null);
    const [needSignIn, setNeedSignIn] = React.useState(false);
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        let on = true;
        setRows(null);
        const q = `${SUPA_URL}/rest/v1/files?select=id,faculty,category,department,year,course_code,title,kind,size_bytes,status,created_at&faculty=eq.${faculty}&department=eq.${track}&status=eq.live&order=year.asc,created_at.desc&limit=200`;
        /* Cached listing from the Worker (60 s); falls back to Supabase directly. */
        fetch(`${WORKER_URL}/files-list?faculty=${encodeURIComponent(faculty)}&dept=${encodeURIComponent(track)}`)
            .then((r) => { if (!r.ok) throw new Error('x'); return r; })
            .catch(() => fetch(q, { headers: { apikey: SUPA_KEY } }))
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error('x'))))
            .then((d) => { if (on) setRows(Array.isArray(d) ? d : []); })
            .catch(() => { if (on) { setRows([]); setErr(t('files.load_err')); } });
        return () => { on = false; };
    }, [faculty, track]);

    const open = async (id: number) => {
        setErr(''); setNeedSignIn(false);
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { window.open(await fileUrl(id), '_blank'); }
        catch (ex) { setErr(humanErr(ex, t('files.open_err'))); }
    };

    const kindAr = (id: string) => FILE_KINDS.find((k) => k.id === id)?.ar || id;
    return <div className="azu-block" dir="auto">
        <div className="azu-minihead">{t('files.heading')}: {ar}</div>
        {rows === null && <p className="azu-admin-note">{t('files.loading')}</p>}
        {rows !== null && rows.length === 0 && <p className="azu-admin-note">{t('files.empty')}</p>}
        {rows !== null && rows.length > 0 && <div>
            {rows.map((f) => <div key={f.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{f.title}</span>
                    <span className="azu-admin-row-meta">{kindAr(f.kind)} · {f.course_code} · {YEAR_NAMES[f.year] || f.year} · {fmtSize(f.size_bytes)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(f.id)}>{t('files.open')}</button>
                </div>
            </div>)}
        </div>}
        {needSignIn && <p className="azu-admin-note">{t('files.need_account')} <Link to="/signin">{t('files.signin_link')}</Link> {t('files.try_again')}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
    </div>;
}
const deptsFor = (facultyId: string) => DEPARTMENTS.filter(d => !d.onlyFaculties || d.onlyFaculties.includes(facultyId));


/* Counters come from the platform's own data, so every number is verifiable
   (no unsourced claims about student or staff counts). */
/* أربعة أرقام: الكليات والأقسام والبرامج من بيانات المنصة نفسها،
   وعدد الطلاب من القاعدة (عدد بس، من غير أي بيانات شخصية). لو الطلب فشل
   بيظهر شرطة مكان الرقم، والشكل بيفضل زي ما هو من غير أي رسالة خطأ. */
/* The four numbers come from public.home_stats() so they always agree with the content.
   The constants in the code stay only as the fallback for a failed call. */
type HomeStats = { faculties: number; departments: number; programs: number; students: number; alumni?: number };
const statsFor = (stats: HomeStats | null) => [
    { icon: 'landmark', to: '/academic', value: stats ? String(stats.faculties) : String(FACULTIES.length), label: t('home.stat.faculties') },
    { icon: 'cap', to: '/academic', value: stats ? String(stats.departments) : String(DEPARTMENTS.length), label: t('home.stat.departments') },
    { icon: 'spark', to: '/academic', value: stats ? String(stats.programs) : String(PROGRAMS.length), label: t('home.stat.programs') },
    { icon: 'users', to: '/academic', value: stats ? String(stats.students) : '—', label: t('home.stat.students') },
    { icon: 'cap', to: '/alumni', value: stats && typeof stats.alumni === 'number' ? String(stats.alumni) : '—', label: t('home.stat.alumni') },
];

/* ---------- Count-up stat ---------- */

function CountUp({ value }: { value: string }) {
    const ref = React.useRef<HTMLSpanElement>(null);
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const m = value.match(/^\+?([\d,]+)(.*)$/);
        if (!m) { el.textContent = value; return; }
        const target = parseInt(m[1].replace(/,/g, ''), 10);
        const suffix = m[2] || '';
        const lead = value.startsWith('+') ? '+' : '';
        const fmt = (n: number) => lead + String(n) + suffix;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(target); return; }
        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            const t0 = performance.now();
            const dur = 1600;
            const tick = (t: number) => {
                const pr = Math.min((t - t0) / dur, 1);
                const eased = 1 - Math.pow(1 - pr, 3);
                el.textContent = fmt(Math.round(target * eased));
                if (pr < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };
        /* الأرقام بتظهر بقيمتها الحقيقية من أول لحظة: العدّ من الصفر كان بيخلي
           شريط الإحصائيات يبان كله أصفار لأول ثانية. */
        el.textContent = fmt(target);
        const off = onVp(() => { if (inView(el, 0.85)) start(); });
        const fallback = window.setTimeout(() => { if (!started) { started = true; el.textContent = fmt(target); } }, 8000);
        return () => { off(); window.clearTimeout(fallback); };
    }, [value]);
    return <span ref={ref}>{value}</span>;
}

/* ---------- Building blocks ---------- */

function TopBar() {
    useLang();
    const [scrolled, setScrolled] = React.useState(false);
    const qs = React.useMemo(() => new URLSearchParams(window.location.search), []);
    const [menuOpen, setMenuOpen] = React.useState(() => qs.has('menu'));
    const [searchOpen, setSearchOpen] = React.useState(() => qs.has('search'));
    React.useEffect(() => {
        return onVp(() => setScrolled(vp.top > 40));
    }, []);
    const headerRef = React.useRef<HTMLElement | null>(null);
    useHeaderStagger(headerRef);
    return <>
        <header ref={headerRef} className={`azu-topbar${scrolled ? ' is-scrolled' : ''}`}>
            <button type="button" className="azu-iconbtn azu-menu-btn" aria-label={t('header.menu')} title={t('header.menu')}
                onClick={() => setMenuOpen(true)}>
                <Icon name="menu" size={19} />
            </button>
            <Link to="/" className="azu-brand">
                <img src={logo128} srcSet={`${logo64} 64w, ${logo128} 128w, ${logo256} 256w`} sizes="(max-width: 640px) 38px, 46px" alt="AZU Science logo" className="azu-brand-logo" width={46} height={46} />
                <span className="azu-brand-text">
                    <span className="azu-brand-name">AZU Science</span>
                    <span className="azu-brand-sub">{t('header.brand_sub')}</span>
                </span>
            </Link>
            <nav className="azu-nav" aria-label={t('header.main_nav')}>
                <TopNavLinks />
            </nav>
            <button type="button" className="azu-agent-entry azu-hdr-search" aria-label={t('header.search')} title={t('header.search')}
                onClick={() => setSearchOpen(true)}>
                <Icon name="search" size={16} />
            </button>
            <button type="button" className="azu-agent-entry azu-hdr-agent" aria-label={t('header.assistant')} title={t('header.assistant')}
                onClick={() => window.dispatchEvent(new CustomEvent(AGENT_OPEN_EVENT))}>
                <Icon name="spark" size={16} />
            </button>
            <ThemeSwitch />
            <LangSwitch />
            <HeaderBell />
            <SignInLink />
        </header>
        {menuOpen && <MobileNav onClose={() => setMenuOpen(false)} onSearch={() => setSearchOpen(true)} />}
        {searchOpen && <SearchOverlay initial={qs.get('search') ?? ''} onClose={() => setSearchOpen(false)} />}
    </>;
}

function Footer() {
    useLang();
    /* روابط الأقسام في الفوتر بتمشي على نفس مفاتيح التشغيل، مش روابط ثابتة. */
    const site = useSite();
    return <footer className="azu-footer">
        <div className="azu-footer-grid">
            <div className="azu-footer-brand">
                <img src={logo128} srcSet={`${logo64} 64w, ${logo128} 128w, ${logo256} 256w`} sizes="60px" alt="AZU Science logo" className="azu-footer-logo" width={60} height={60} />
                <div>
                    <div className="azu-footer-name">AZU Science</div>
                    <div className="azu-footer-tag">{t('footer.tag')}</div>
                </div>
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">{t('footer.quick')}</div>
                <Link to="/academic">{t('nav.academic')}</Link>
                <Link to="/tools">{t('nav.tools')}</Link>
                <Link to="/research">{t('nav.research')}</Link>
                <Link to="/scholarships">{t('nav.scholarships')}</Link>
                <Link to="/opportunities">{t('nav.opportunities')}</Link>
                <Link to="/news">{t('nav.news')}</Link>
                {switchOn(site, 'activities') ? <Link to="/activities">{t('nav.activities')}</Link> : null}
                {switchOn(site, 'community') ? <Link to="/community">{t('nav.community')}</Link> : null}
                {switchOn(site, 'alumni') ? <Link to="/alumni">{t('nav.alumni')}</Link> : null}
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">{t('footer.support')}</div>
                <Link to="/about">{t('nav.about')}</Link>
                <Link to="/faq">{t('nav.faq')}</Link>
                <Link to="/contact">{t('nav.contact')}</Link>
                <Link to="/suggestions">{t('nav.suggestions')}</Link>
                <Link to="/privacy">{pickLang('Privacy policy','سياسة الخصوصية')}</Link>
                <Link to="/terms">{pickLang('Terms of use','شروط الاستخدام')}</Link>
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">{t('footer.follow')}</div>
                <div className="azu-social">
                    <a className="azu-social-link" href={FB_PAGE} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><BrandIcon name="facebook" size={20} /></a>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="Instagram"><BrandIcon name="instagram" size={20} /></span><em>{t('footer.soon')}</em></span>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="LinkedIn"><BrandIcon name="linkedin" size={20} /></span><em>{t('footer.soon')}</em></span>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="YouTube"><BrandIcon name="youtube" size={20} /></span><em>{t('footer.soon')}</em></span>
                </div>
                <span className="azu-footer-line">{t('footer.line')}</span>
            </div>
        </div>
        <div className="azu-footer-bar">
            <RightsLine />
            <span>{t('footer.motto')}</span>
        </div>
    </footer>;
}

function PhotoSlot({ label, ratio }: { label: string; ratio?: string }) {
    return <div className="azu-photoslot" style={ratio ? { aspectRatio: ratio } : undefined}>
        <Icon name="camera" size={22} />
        <span>{label}</span>
    </div>;
}

/* ---------- Home ---------- */

const CATEGORIES = [
    { to: '/academic', icon: 'books', k: 'home.cat.academic' },
    { to: '/research', icon: 'microscope', k: 'home.cat.research' },
    { to: '/scholarships', icon: 'cap', k: 'home.cat.scholarships' },
    { to: '/opportunities', icon: 'briefcase', k: 'home.cat.opportunities' },
    { to: '/news', icon: 'megaphone', k: 'home.cat.news' },
    { to: '/tools', icon: 'calc', k: 'home.cat.tools' },
];

/* لوحة الطالب: أول حاجة بيقابلها الطالب المسجّل — هويته الأكاديمية وطريق سريع لمقرراته
   وأدواته. من غير تسجيل دخول مفيش حاجة بتتعرض والصفحة زي ما هي. */
function MyPanel() {
    const session = useAuth();
    if (!session) return null;
    const u = session.user;
    const name = (u.fullName || '').trim();
    const ready = !!(u.faculty && u.department && u.year);
    const line = acadLine(u, 'facultyFirst');
    return <section className="azu-section azu-mypanel">
        <div className="azu-mypanel-card">
            <div className="azu-kicker">{pickLang('My dashboard', 'لوحتي')}</div>
            <h2 className="azu-mypanel-hello">{name ? pickLang(`Welcome, ${name}`, `أهلًا، ${name}`) : pickLang('Welcome back', 'أهلًا بيك تاني')}</h2>
            {ready
                ? <p className="azu-mypanel-line" dir="auto">{line}</p>
                : <p className="azu-mypanel-line">{pickLang('You have not picked your department yet. Pick it from the Study page so your courses and files show up here.', 'لسه مختارتش شعبتك. اختارها من صفحة الدراسة عشان مقرراتك وملفاتك تظهر هنا.')}</p>}
            <div className="azu-mypanel-actions">
                <Link to="/academic" className="azu-btn azu-btn-primary">{pickLang('My courses', 'مقرراتي')} <Icon name="arrow" size={15} /></Link>
                <Link to="/tools" className="azu-btn azu-btn-outline">{pickLang('Tools', 'الأدوات')}</Link>
                <Link to="/tools/dictionary" className="azu-btn azu-btn-outline">{pickLang('Dictionary', 'المعجم')}</Link>
            </div>
        </div>
    </section>;
}

function Home() {
    const lang = useLang();
    const schList = useScholarships();
    const [stats, setStats] = React.useState<HomeStats | null>(null);
    React.useEffect(() => {
        let dead = false;
        rpc<HomeStats>('home_stats')
            .then((v) => { if (!dead && v && typeof v.faculties === 'number') setStats(v); })
            .catch(() => { /* الشبكة أو الصلاحية: الأرقام ترجع لثوابت الكود، مفيش رسالة للمستخدم */ });
        return () => { dead = true; };
    }, []);
    const site = useSite();
    /* «مقرراتي»: آخر مقرر فتحه + دفعة الطالب من حسابه. */
    const authHome = useAuth();
    const [lastCourse] = React.useState<{ to: string; label: string } | null>(() => {
        try { const v = JSON.parse(localStorage.getItem('azu_last_course') || 'null'); return v && v.to ? v : null; } catch { return null; }
    });
    const myCohort = authHome?.user?.faculty && authHome.user.department && authHome.user.year
        ? `/academic/${authHome.user.faculty}/basic/${authHome.user.department}/year/${authHome.user.year}/term/1`
        : '';
    const newsV = newsView(useLiveNews(), STATIC_NEWS, newsSeeded(site, lang));
    const NEWS = newsV.items;
    const bgRef = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const el = bgRef.current;
        if (!el) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let raf = 0;
        return onVp(() => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const y = vp.top;
                if (y > 820) return;
                if (y > 8) {
                    el.style.animation = 'none';
                    el.style.transform = `scale(1.07) translate3d(0, ${Math.min(y * 0.22, 170)}px, 0)`;
                }
            });
        });
    }, []);
    return <>
        {(lastCourse || myCohort) && <section className="azu-section azu-mycourses" dir="auto">
            <div className="azu-minihead">{pickLang('My courses', 'مقرراتي')}</div>
            <div className="azu-mycourses-row">
                {myCohort && <Link to={myCohort} className="azu-btn azu-btn-primary">{pickLang('My cohort\'s courses', 'مقررات دفعتي')}</Link>}
                {lastCourse && <Link to={lastCourse.to} className="azu-btn azu-btn-outline">{pickLang(`Continue: ${lastCourse.label}`, `كمّل: ${lastCourse.label}`)}</Link>}
            </div>
        </section>}
        <section className="azu-hero">
            <div className="azu-hero-bg" ref={bgRef} style={{ backgroundImage: `url(${heroPhoto})` }} aria-hidden="true" />
            <div className="azu-hero-inner">
                <div className="azu-eyebrow">{t('home.eyebrow')}</div>
                <h1 className="azu-hero-title">AZU <span>Science</span></h1>
                <div className="azu-hero-sub">{t('home.sub')}</div>
                <p className="azu-hero-text">{t('home.text')}</p>
                <div className="azu-hero-actions">
                    <Link to="/academic" className="azu-btn azu-btn-primary">{t('home.explore')} <Icon name="arrow" size={16} /></Link>
                    <Link to="/signin" className="azu-btn azu-btn-ghost">{t('home.login')}</Link>
                </div>
                <div className="azu-scroll"><Icon name="down" size={16} /> {t('home.scroll')}</div>
            </div>
            <div className="azu-hero-quote">{t('home.quote_hero')}</div>
        </section>

        <MyPanel />

        <DayCard />

        <section className="azu-section">
            <div className="azu-section-head">
                <div>
                    <div className="azu-kicker">{t('home.explore_kicker')}</div>
                    <h2 className="azu-title">{t('home.explore_title')}</h2>
                    <p className="azu-lead">{t('home.explore_lead')}</p>
                </div>
                <div className="azu-words">{t('home.words')}</div>
            </div>
            <Reveal stagger className="azu-cards">
                {CATEGORIES.map(c => <Link key={c.to} to={c.to} className="azu-card">
                    <div className="azu-card-icon"><Icon name={c.icon} size={26} /></div>
                    <div className="azu-card-title">{t(c.k + '.title')}</div>
                    <p className="azu-card-text">{t(c.k + '.text')}</p>
                    <span className="azu-card-water" aria-hidden="true"><Icon name={c.icon} size={110} /></span>
                    <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
                </Link>)}
            </Reveal>
        </section>

        <Reveal stagger className="azu-stats">
            {statsFor(stats).filter(s => s.to !== '/alumni' || switchOn(site, 'alumni')).map(s => <Link key={s.label} to={s.to} className="azu-stat" aria-label={s.label}>
                <Icon name={s.icon} size={26} />
                <div className="azu-stat-value"><CountUp value={s.value} /></div>
                <div className="azu-stat-label">{s.label}</div>
            </Link>)}
        </Reveal>

        <section className="azu-section">
            <div className="azu-section-head">
                <div>
                    <div className="azu-kicker">{t('home.news_kicker')}</div>
                    <h2 className="azu-title">{t('home.news_title')}</h2>
                    <p className="azu-lead">{t('home.news_lead')}</p>
                </div>
                <Link to="/news" className="azu-btn azu-btn-outline">{t('home.view_all')} <Icon name="arrow" size={15} /></Link>
            </div>
            {NEWS.length === 0 && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('No news has been published yet. Official platform announcements will appear here as soon as they are posted.', 'مفيش أخبار منشورة لسه. إعلانات المنصة الرسمية هتظهر هنا أول ما تتنشر.')}</p></div>}
            <Reveal stagger className="azu-news-grid">
                {NEWS.map(n => <article key={n.title} className="azu-news-card">
                    {n.image ? <img className="azu-news-img" src={n.image} alt={pickLang(n.imageAlt || '', n.imageAltAr)} loading="lazy" /> : <PhotoSlot label={pickLang('News image, coming soon', 'صورة الخبر، قريبًا')} ratio="16 / 9" />}
                    <div className="azu-news-body">
                        <div className="azu-news-meta"><span className="azu-chip">{pickLang(chipLabel(n.chip), n.chipAr)}</span><span className="azu-news-date" dir="auto">{pickLang(n.date, n.dateAr)}</span></div>
                        <div className="azu-news-title" dir="auto">{pickLang(n.title, n.titleAr)}</div>
                        {n.subtitle && <div className="azu-news-sub" lang="ar" dir="rtl">{n.subtitle}</div>}
                        <p className="azu-news-text" dir="auto">{pickLang(n.text, n.textAr)}</p>
                        <Link to="/news" className="azu-news-more">{t('home.read_more')} <Icon name="arrow" size={14} /></Link>
                    </div>
                </article>)}
            </Reveal>
        </section>

        <Reveal className="azu-about">
            <div className="azu-about-left">
                <div className="azu-kicker azu-kicker-light">{t('home.about_kicker')}</div>
                <h2 className="azu-about-title">{t('home.about_title')}</h2>
            </div>
            <div className="azu-about-right">
                <p>{t('home.about_text')}</p>
                <Link to="/about" className="azu-btn azu-btn-ghost">{t('home.about_cta')} <Icon name="arrow" size={15} /></Link>
            </div>
            <div className="azu-about-quote">{t('home.quote_about')}</div>
        </Reveal>
    </>;
}

/* ---------- Academic flow ---------- */

/* ---------- دخول «الدراسة» ----------
   الطالب بيدخل على طول على شعبته: كلية → قسم → سنة → شعبة → ترم.
   لو بياناته ناقصة بيروح على أول خطوة ناقصة برسالة واضحة، مش صفحة فاضية.
   التصفح الحر لأي دفعة/شعبة تانية زي ما هو: كل المسارات شغالة.
   الأدمن والمشرف والزائر مالهمش دعوة بالتحويل ده. */
function studyTarget(u: { role?: string; faculty?: string | null; department?: string | null; year?: number | null; track?: string | null }): { to: string; notice: string } {
    const fac = FACULTIES.find((f) => f.id === u.faculty);
    if (!fac) return { to: '', notice: t('study.notice.faculty') };
    const prog = programsFor(fac.id).find((x) => x.id === u.department);
    if (prog) return { to: `/academic/${fac.id}/special/${prog.id}`, notice: '' };
    const dept = DEPARTMENTS.find((d) => d.id === u.department && (!d.onlyFaculties || d.onlyFaculties.includes(fac.id)));
    if (!dept) return { to: `/academic/${fac.id}`, notice: t('study.notice.dept') };
    if (!u.year) return { to: `/academic/${fac.id}/basic/${dept.id}`, notice: t('study.notice.year') };
    const base = `/academic/${fac.id}/basic/${dept.id}/year/${u.year}`;
    const tracks = bylawTracks(fac.id, dept.id, u.year);
    if (tracks.length > 1) {
        const ti = tracks.findIndex((x) => x.track === u.track);
        if (ti < 0) return { to: base, notice: t('study.notice.track') };
        /* بنوقّفه عند اختيار الترم: الترم الأول ولا التاني، هو اللي يختار. */
        return { to: `${base}/track/${ti}`, notice: '' };
    }
    return { to: base, notice: '' };
}

/* بانر قصير: أول خطوة ناقصة، مع لينك لصفحة الحساب. */
function StudyNotice({ text }: { text?: string }) {
    useLang();
    const loc = useLocation();
    const msg = text ?? (loc.state as { studyNotice?: string } | null)?.studyNotice;
    if (!msg) return null;
    return <div className="azu-study-notice" role="status">
        <Icon name="spark" size={16} />
        <span>{msg}</span>
        <Link to="/account" className="azu-study-notice-link">{t('study.notice.update')}</Link>
    </div>;
}

/* زرار «تصفح كليات تانية»: بيودي على شبكة الكليات مع ?browse=1 عشان مانحوّلش
   الطالب على شعبته تاني، ويكمّل تصفح عادي لأي كلية/دفعة. */
function BrowseFaculties() {
    useLang();
    return <div className="azu-browse-fac">
        <Link to="/academic?browse=1" className="azu-browse-fac-btn"><Icon name="globe" size={18} /> {t('study.browse_faculties')}</Link>
    </div>;
}

/* مدخل /academic: بيحوّل الطالب على شعبته، ويسيب الأدمن والزائر على شبكة الكليات. */
function AcademicEntry() {
    const session = useAuth();
    useLang();
    const loc = useLocation();
    const u = session?.user;
    const browse = new URLSearchParams(loc.search).has('browse');
    if (u && u.role === 'student' && !browse) {
        const { to, notice } = studyTarget(u);
        if (to) return <Navigate to={to} replace state={notice ? { studyNotice: notice } : undefined} />;
        return <Academic notice={notice} />;
    }
    return <Academic />;
}

function Academic({ notice }: { notice?: string }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic') }]} />
        {notice ? <StudyNotice text={notice} /> : null}
        <div className="azu-kicker">{t('acad.kicker')}</div>
        <h1 className="azu-title">{t('acad.title')}</h1>
        <p className="azu-lead">{t('acad.lead')}</p>
        <Reveal stagger className="azu-faculty-grid">
            {FACULTIES.map(f => <Link key={f.id} to={`/academic/${f.id}`} className="azu-faculty-card">
                <span className="azu-faculty-icon"><Icon name="cap" size={26} /></span>
                {readLang() === 'ar'
                    ? <span className="azu-faculty-ar" dir="auto">كلية العلوم — {f.ar.split(' ')[1]}</span>
                    : <span className="azu-faculty-ar" dir="ltr">{f.en} — {f.city}</span>}
                <span className="azu-faculty-en">{pickLang(f.en, f.ar)}</span>
                <span className="azu-faculty-city">{cityLabel(f.city)}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
    </section>;
}

/* Until the other faculties' bylaws (لوائح) arrive, the platform shows the
   Science Boys Cairo structure and data everywhere; this note says so. */
function CairoDataNote({ faculty }: { faculty: Faculty }) {
    useLang();
    if (faculty.id === 'boys-cairo') return null;
    return <>
        <p className="azu-admin-note">{t('acad.cairo_note')}</p>
        <div className="azu-offnames"><OfficialName label={t('acad.official')} ar={faculty.ar} /></div>
    </>;
}

function FacultyPage({ faculty }: { faculty: Faculty }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}` }]} />
        <StudyNotice />
        <div className="azu-kicker">{pickLang(`${faculty.en.toUpperCase()} — ${faculty.city.toUpperCase()}`, `علوم ${faculty.ar.split(' ')[1]} — ${cityLabel(faculty.city)}`)}</div>
        <h1 className="azu-title"><bdi dir="auto">{pickLang(`${faculty.en} — ${cityLabel(faculty.city)}`, `علوم ${faculty.ar.split(' ')[1]} — ${cityLabel(faculty.city)}`)}</bdi></h1>
        <p className="azu-lead">{t('acad.choose_type')}</p>
        <CairoDataNote faculty={faculty} />
        <Reveal stagger className="azu-choice-grid">
            <Link to={`/academic/${faculty.id}/basic`} className="azu-choice">
                <span className="azu-choice-icon"><Icon name="books" size={28} /></span>
                <span className="azu-choice-title">{t('acad.core_depts')}</span>
                <span className="azu-choice-text">{t('acad.core_depts_text')}<span className="azu-choice-names" dir="rtl">{deptsFor(faculty.id).map(d => d.ar).join('، ')}</span></span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>
            <Link to={`/academic/${faculty.id}/special`} className="azu-choice">
                <span className="azu-choice-icon"><Icon name="spark" size={28} /></span>
                <span className="azu-choice-title">{t('acad.special_depts')}</span>
                <span className="azu-choice-text">{PREMIUM_SOON.includes(faculty.id) ? t('acad.coming_soon') : t('acad.special_count', { n: programsFor(faculty.id).length })}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>
        </Reveal>
        <BrowseFaculties />
    </section>;
}

function BasicDepartments({ faculty }: { faculty: Faculty }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: t('acad.core_depts') }]} />
        <StudyNotice />
        <div className="azu-kicker">{t('acad.basic_kicker')}</div>
        <h1 className="azu-title">{t('acad.core_depts')}</h1>
        <p className="azu-lead">{t('acad.choose_dept')}</p>
        <CairoDataNote faculty={faculty} />
        <Reveal stagger className="azu-dept-list">
            {deptsFor(faculty.id).map(d => <Link key={d.id} to={`/academic/${faculty.id}/basic/${d.id}`} className="azu-dept">
                <span className="azu-dept-icon"><Icon name={d.icon} size={24} /></span>
                <span className="azu-dept-names">
                    <span className="azu-dept-ar" dir="auto">{d.ar}</span>
                    <span className="azu-dept-en">{d.en}</span>
                </span>
                {d.provisional && <span className="azu-tag">{t('acad.provisional')}</span>}
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
        <BrowseFaculties />
    </section>;
}

/* Program detail pages are closed (Mustafa, Dec 1). The page code stays for recovery; flip to true to reopen. */
const PROGRAM_PAGES_OPEN = false;
/* Comparison of programming/software specialisations is hidden (Mustafa, Dec 1); flip to true to bring it back. */
const COMPARE_OPEN = false;
const PREMIUM_SOON = ['girls-assiut'];

/* Footer copyright line, editable from the panel. */
function RightsLine() {
    const site = useSite();
    return <span>{siteText(site, 'footer.rights')}</span>;
}

/* Per-program open/close from the panel. A program with no panel row follows PROGRAM_PAGES_OPEN. */
function ProgramGate({ faculty, program }: { faculty: Faculty; program: Program }) {
    const site = useSite();
    const session = useAuth();
    const c = progCfg(site, program.id);
    const open = c?.is_open === true || (c?.is_open == null && PROGRAM_PAGES_OPEN);
    /* الطالب المسجل في البرنامج بيدخل صفحة برنامجه حتى لو الصفحة مقفولة على الزوار:
       كان بيتحوّل على «قريبًا»، وده كان بيخلي صفحة الدراسة بتاعته فاضية تمامًا. */
    const enrolled = !!session && session.user.department === program.id && session.user.faculty === faculty.id;
    if (!enrolled && (!open || PREMIUM_SOON.includes(faculty.id))) return <ProgramSoon faculty={faculty} program={program} />;
    return <ProgramPage faculty={faculty} program={program} />;
}

/* صفحات للطلبة المسجلين بس: الزائر بيتحوّل للرئيسية زي باقي الصفحات الداخلية. */
function SignedInGate({ children }: { children: React.ReactNode }) {
    const session = useAuth();
    if (!session) return <Navigate to="/" replace />;
    return <>{children}</>;
}

/* Section switches from the panel: a hidden section leaves the menu and its page says it is paused. */
function SectionGate({ k, children }: { k: string; children: React.ReactNode }) {
    useLang();
    const site = useSite();
    if (switchOn(site, k)) return <>{children}</>;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }]} />
        <div className="azu-kicker">{t('acad.closed_kicker')}</div>
        <h1 className="azu-title">{t('acad.closed_title')}</h1>
        <p className="azu-intro" dir="auto">{readLang() === 'ar'
            ? <>القسم ده مش متاح دلوقتي. ارجع لـ<Link to="/">الصفحة الرئيسية</Link> أو جرّب تاني بعد شوية.</>
            : <>This department is not available right now. Go back to the <Link to="/">home page</Link> or try again later.</>}</p>
    </section>;
}

/* A closed program page reached by a direct link says "قريبًا" instead of a 404. */
function ProgramSoon({ faculty, program }: { faculty: Faculty; program: Program }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: program.ar }]} />
        <div className="azu-kicker">{t('acad.special_kicker')}</div>
        <h1 className="azu-title" dir="auto">{program.ar}</h1>
        <div className="azu-empty"><Icon name="spark" size={30} /><p>{t('acad.coming_soon')}</p></div>
    </section>;
}

function SpecialPrograms({ faculty }: { faculty: Faculty }) {
    useLang();
    const site = useSite();
    if (PREMIUM_SOON.includes(faculty.id)) return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: t('acad.special_depts') }]} />
        <div className="azu-kicker">{t('acad.special_kicker')}</div>
        <h1 className="azu-title">{t('acad.special_depts')}</h1>
        <div className="azu-empty"><Icon name="spark" size={30} /><p>{t('acad.coming_soon')}</p></div>
    </section>;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: t('acad.special_depts') }]} />
        <div className="azu-kicker">{t('acad.special_kicker')}</div>
        <h1 className="azu-title">{t('acad.special_depts')}</h1>
        <p className="azu-lead">{t('acad.special_lead')}</p>
        <CairoDataNote faculty={faculty} />
        <Reveal stagger className="azu-prog-grid">
            {programsFor(faculty.id).map(p => {
                const c = progCfg(site, p.id);
                const hours = c?.hours || p.hours;
                const lang = c?.lang || p.lang;
                const isOpen = c?.is_open === true || (c?.is_open == null && PROGRAM_PAGES_OPEN);
                const inner = <>
                    <span className="azu-prog-icon"><Icon name="spark" size={22} /></span>
                    <span className="azu-prog-names">
                        <span className="azu-prog-ar" dir="auto">{p.ar}</span>
                        <span className="azu-prog-en">{p.en}</span>
                    </span>
                    <span className="azu-prog-facts">{[hoursLabel(hours), lang ? t('acad.study_lang', { v: langLabel(lang) }) : ''].filter(Boolean).join(' · ')}</span>
                    <span className="azu-tag">{isOpen ? t('acad.available') : t('acad.soon_tag')}</span>
                </>;
                return isOpen
                    ? <Link key={p.id} to={`/academic/${faculty.id}/special/${p.id}`} className="azu-prog">{inner}</Link>
                    : <div key={p.id} className="azu-prog" aria-disabled="true">{inner}</div>;
            })}
        </Reveal>

        {COMPARE_OPEN && faculty.id !== 'girls-cairo' && <div className="azu-compare">
            <div className="azu-kicker">{t('acad.compare_kicker')}</div>
            <h3 className="azu-subtitle" dir="auto">Not sure what to choose? Compare the programming and software specializations</h3>
            <Reveal stagger className="azu-compare-grid">
                {COMPARE_PROGRAMS.map(c => <div key={c.name} className="azu-compare-card">
                    <div className="azu-compare-name" dir="auto">{c.name}</div>
                    <div className="azu-compare-tag" dir="auto">{c.tag}</div>
                    <p className="azu-compare-study" dir="auto">{c.study}</p>
                    {c.verdict && <div className="azu-compare-verdict" dir="auto">{c.verdict}</div>}
                </div>)}
            </Reveal>
        </div>}
    </section>;
}

function ProgramPage({ faculty, program }: { faculty: Faculty; program: Program }) {
    useLang();
    const cfg = progCfg(useSite(), program.id);
    const hours = cfg?.hours || program.hours;
    const lang = cfg?.lang || program.lang;
    const duration = cfg?.duration || program.duration;
    const arProg = PROGRAM_AR[program.id] || {};
    const about = pickLang(cfg?.about || program.about || '', arProg.about);
    const hl = cfg?.hTitle || cfg?.hText
        ? { title: cfg?.hTitle || program.highlight?.title || '', text: cfg?.hText || program.highlight?.text || '' }
        : program.highlight;
    const why = cfg?.why && cfg.why.length ? cfg.why : program.why;
    const gains = cfg?.gains && cfg.gains.length ? cfg.gains : program.gains;
    const stats: { label: string; value: string; icon: string }[] = [
        program.degree && { label: t('acad.degree'), value: program.degree, icon: 'cap' },
        hours && { label: t('acad.credit_hours'), value: hoursLabel(hours), icon: 'books' },
        lang && { label: t('acad.study_language'), value: langLabel(lang), icon: 'globe' },
        duration && { label: t('acad.duration'), value: duration, icon: 'clock' },
    ].filter(Boolean) as { label: string; value: string; icon: string }[];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: t('acad.special_depts'), to: `/academic/${faculty.id}/special` }, { label: program.ar }]} />
        <div className="azu-kicker">{t('acad.special_program')}</div>
        <h1 className="azu-title">{t('acad.program_label')}<bdi dir="rtl">{program.ar}</bdi></h1>
        <p className="azu-prog-hero-en">{program.en}</p>
        {stats.length > 0 && <Reveal stagger className="azu-progstats">
            {stats.map(s => <div key={s.label} className="azu-progstat">
                <Icon name={s.icon} size={22} />
                <div className="azu-progstat-label" dir="auto">{s.label}</div>
                <div className="azu-progstat-value" dir="auto">{s.value}</div>
            </div>)}
        </Reveal>}
        {about && <p className="azu-intro" dir="auto">{about}</p>}
        {hl && <div className="azu-callout" dir="auto">
            <div className="azu-callout-title">{hl.title}</div>
            <p>{hl.text}</p>
        </div>}
        {why && <div className="azu-block">
            <div className="azu-minihead">{t('acad.why')}</div>
            <ul className="azu-ticks" dir="auto">{pickList(why, arProg.why).map(x => <li key={x}>{x}</li>)}</ul>
        </div>}
        {gains && <div className="azu-block">
            <div className="azu-minihead">{t('acad.gains')}</div>
            <ul className="azu-ticks" dir="auto">{pickList(gains, arProg.gains).map(x => <li key={x}>{x}</li>)}</ul>
        </div>}
        {program.pending && <div className="azu-empty"><Icon name="spark" size={26} /><p>{t('acad.soon_details')}</p></div>}
        {/* مفيش خطة مقررات منشورة للبرنامج: بنقولها بصراحة بدل ما الصفحة تبان فاضية أو نعرض
            مقررات قسم تاني مش معتمدة للبرنامج. */}
        <div className="azu-block">
            <div className="azu-minihead">{t('acad.plan_head')}</div>
            <p dir="auto">{t('acad.plan_missing')}</p>
        </div>
        <LiveFiles faculty={faculty.id} track={program.id} ar={program.ar} />
        <div className="azu-backrow"><Link to={`/academic/${faculty.id}/special`} className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> {t('acad.all_special')}</Link></div>
    </section>;
}

/* Department pages show only: breadcrumb, title, intro and the 4 year cards.
   Extra blocks stay in the code behind this flag for an easy rollback. */
const SHOW_DEPT_EXTRAS = false;


/* خريطة المنهج: كل السنوات والترمات والمقررات في صفحة واحدة، من نفس اللائحة. */
function DeptMapPage({ faculty, dept }: { faculty: Faculty; dept: Dept }) {
    useLang();
    useAcad();
    /* بحث جوه اللائحة: بيفلتر المقررات بالكود أو الاسم، عربي وإنجليزي. */
    const [q, setQ] = React.useState('');
    const needle = q.trim().toLowerCase();
    const keep = (c: BylawCourse) => !needle || `${c[0]} ${c[1]}`.toLowerCase().includes(needle);
    const years = [1, 2, 3, 4].map((y) => ({ y, tracks: bylawTracksFor(faculty.id, dept.id, y) })).filter((x) => x.tracks.length > 0);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: dept.ar, to: `/academic/${faculty.id}/basic/${dept.id}` }, { label: pickLang('Curriculum map', 'خريطة المنهج') }]} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)}</div>
        <h1 className="azu-title">{pickLang('Curriculum map', 'خريطة المنهج')}</h1>
        <p className="azu-lead">{pickLang('Every year, every term and every course of the bylaw in one page.', 'كل سنة وكل ترم وكل مقرر في اللائحة في صفحة واحدة.')}</p>
        <label className="azu-field">{pickLang('Search the bylaw', 'دوّر في اللائحة')}
            <input className="azu-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={pickLang('Course name or code, e.g. ف101 or optics', 'اسم المقرر أو كوده، مثال: ف101 أو بصريات')} />
        </label>
        {years.length === 0 && <p className="azu-admin-note">{pickLang('The bylaw for this department is not loaded yet.', 'لائحة القسم لسه مش محمّلة.')}</p>}
        {needle && <p className="azu-admin-note" dir="auto">{(() => {
            let n = 0;
            for (const { tracks } of years) for (const tr of tracks) n += tr.t1.filter(keep).length + tr.t2.filter(keep).length;
            return n === 1 ? pickLang('1 matching course', 'مقرر واحد مطابق') : pickLang(`${n} matching courses`, `${n} مقرر مطابق`);
        })()}</p>}
        <div className="azu-map" dir="auto">
            {years.map(({ y, tracks }) => <div key={y} className="azu-map-year">
                <h3 className="azu-map-yearh"><Link to={`/academic/${faculty.id}/basic/${dept.id}/year/${y}`}>{YEAR_NAMES[y]}</Link></h3>
                {tracks.map((tr, ti) => <div key={ti} className="azu-map-track">
                    {tracks.length > 1 && <div className="azu-map-trackname">{tr.track}</div>}
                    {[1, 2].map((term) => <div key={term} className="azu-map-term">
                        <div className="azu-map-termh">{t('acad.term', { n: term })}</div>
                        <ul className="azu-map-list">
                            {(term === 1 ? tr.t1 : tr.t2).filter(keep).map((c, i) => <li key={i}>
                                <span className="azu-coursebtn-code">{c[0]}</span> <span>{c[1]}</span>
                            </li>)}
                        </ul>
                    </div>)}
                </div>)}
            </div>)}
        </div>
    </section>;
}

function DepartmentPage({ faculty, dept }: { faculty: Faculty; dept: Dept }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.academic'), to: '/academic' }, { label: `${faculty.ar} — ${cityLabel(faculty.city)}`, to: `/academic/${faculty.id}` }, { label: t('acad.core_depts'), to: `/academic/${faculty.id}/basic` }, { label: dept.ar }]} />
        <StudyNotice />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)}</div>
        <h1 className="azu-title">{t('acad.dept_label')}<bdi dir="rtl">{dept.ar}</bdi></h1>
        {dept.intro && <p className="azu-intro" dir="auto">{pickLang(dept.intro, dept.introAr)}</p>}
        <p className="azu-lead azu-lead-space">{t('acad.choose_year')}</p>
        <p><Link to={`/academic/${faculty.id}/basic/${dept.id}/map`} className="azu-btn azu-btn-outline azu-btn-sm">{pickLang('See the whole curriculum map', 'شوف خريطة المنهج كاملة')}</Link></p>
        <Reveal stagger className="azu-year-grid">
            {[1, 2, 3, 4].map(y => <Link key={y} to={`/academic/${faculty.id}/basic/${dept.id}/year/${y}`} className="azu-year">
                <span className="azu-year-num">{y}</span>
                <span className="azu-year-name" dir="auto">{YEAR_NAMES[y]}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
        {SHOW_DEPT_EXTRAS && <LiveFiles faculty={faculty.id} track={dept.id} ar={dept.ar} />}
        {SHOW_DEPT_EXTRAS && dept.compare && <div className="azu-block">
            <div className="azu-minihead">{pickLang('Differences between tracks','الفروق بين المسارات')}</div>
            <div className="azu-vs" dir="auto">
                <div className="azu-vs-col">
                    <div className="azu-vs-title">{dept.compare.aTitle}</div>
                    <ul className="azu-ticks">{dept.compare.aPoints.map(x => <li key={x}>{x}</li>)}</ul>
                </div>
                <div className="azu-vs-badge">VS</div>
                <div className="azu-vs-col">
                    <div className="azu-vs-title">{dept.compare.bTitle}</div>
                    <ul className="azu-ticks">{dept.compare.bPoints.map(x => <li key={x}>{x}</li>)}</ul>
                </div>
            </div>
        </div>}
        {SHOW_DEPT_EXTRAS && dept.diplomas && <div className="azu-block">
            <div className="azu-minihead">{pickLang('Diplomas available in Geology','الدبلومات المتاحة في الجيولوجيا')}</div>
            <Reveal stagger className="azu-chip-grid">
                {dept.diplomas.map(d => <span key={d} className="azu-chip2" dir="auto">{d}</span>)}
            </Reveal>
        </div>}
        {SHOW_DEPT_EXTRAS && dept.lists && dept.lists.map(l => <div key={l.title} className="azu-block">
            <div className="azu-minihead" dir="auto">{l.title}</div>
            <ul className="azu-ticks" dir="auto">{l.items.map(x => <li key={x}>{x}</li>)}</ul>
        </div>)}
        <BrowseFaculties />
    </section>;
}

function bylawTracks(facultyId: string, deptId: string, year: number) {
    return bylawTracksFor(facultyId, deptId, year);
}

function yearBase(faculty: Faculty, dept: Dept, year: number) {
    return `/academic/${faculty.id}/basic/${dept.id}/year/${year}`;
}

function acadCrumb(faculty: Faculty, dept: Dept, year?: number, track?: { ti: number; name: string }, term?: number, courseName?: string) {
    const items = [
        { label: t('crumb.home'), to: '/' },
        { label: t('nav.academic'), to: '/academic' },
        { label: pickLang(`${faculty.en} — ${cityLabel(faculty.city)}`, `${faculty.ar} — ${cityLabel(faculty.city)}`), to: `/academic/${faculty.id}` },
        { label: t('acad.core_depts'), to: `/academic/${faculty.id}/basic` },
        { label: pickLang(dept.en, dept.ar), to: `/academic/${faculty.id}/basic/${dept.id}` },
    ];
    if (year) items.push({ label: YEAR_NAMES[year], to: track || term || courseName ? yearBase(faculty, dept, year) : undefined } as any);
    if (year && track) items.push({ label: readLang() === 'en' ? track.name : `${t('acad.track_label')}${track.name}`, to: term || courseName ? `${yearBase(faculty, dept, year)}/track/${track.ti}` : undefined } as any);
    if (year && term) items.push({ label: TERM_NAMES[term] } as any);
    if (courseName) items.push({ label: courseName } as any);
    return items;
}

function Flow404({ backTo, backLabel }: { backTo: string; backLabel: string }) {
    return <>
        <div className="azu-kicker">404</div>
        <h1 className="azu-title">Page not found.</h1>
        <p><Link to={backTo} className="azu-btn azu-btn-outline">{backLabel}</Link></p>
    </>;
}

function TrackChooser({ faculty, dept, year }: { faculty: Faculty; dept: Dept; year: number }) {
    useAcad();
    useLang();
    const tracks = bylawTracks(faculty.id, dept.id, year);
    const base = yearBase(faculty, dept, year);
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })}</div>
        <h1 className="azu-title" dir="auto">{readLang() === 'en' ? `${dept.en} — ${YEAR_NAMES[year]}` : `${dept.ar} — ${YEAR_NAMES[year]}`}</h1>
        <StudyNotice />
        <p className="azu-lead">{t('acad.choose_track')}</p>
        <div className="azu-termbtns" dir="auto">
            {tracks.map((tr, ti) => <Link key={tr.track} to={`${base}/track/${ti}`} className="azu-termbtn"><Icon name="cap" size={20} /> {readLang() === 'en'
                ? <bdi dir="rtl" style={{ display: 'block' }}>{tr.track}</bdi>
                : <>{t('acad.track_label')}<bdi dir="rtl">{tr.track}</bdi></>}</Link>)}
        </div>
        <BrowseFaculties />
    </section>;
}

function YearPage({ faculty, dept, year }: { faculty: Faculty; dept: Dept; year: number }) {
    useAcad();
    useLang();
    const tracks = bylawTracks(faculty.id, dept.id, year);
    if (tracks.length > 1) return <TrackChooser faculty={faculty} dept={dept} year={year} />;
    const base = yearBase(faculty, dept, year);
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <StudyNotice />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })}</div>
        <h1 className="azu-title" dir="auto">{readLang() === 'en' ? `${dept.en} — ${YEAR_NAMES[year]}` : `${dept.ar} — ${YEAR_NAMES[year]}`}</h1>
        <div className="azu-termbtns" dir="auto">
            <Link to={`${base}/term/1`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[1]}</Link>
            <Link to={`${base}/term/2`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[2]}</Link>
        </div>
        <BatchBar faculty={faculty.id} dept={dept.id} year={year} section="" />
        <BrowseFaculties />
    </section>;
}

/* The founder block shows his own contact buttons. WhatsApp comes from the same
   setting the contact page uses, so changing the number in Site content changes both. */
function FounderSocial() {
    const site = useSite();
    const wa = siteText(site, 'contact.whatsapp').trim();
    const waLabel = siteText(site, 'contact.whatsapp_label').trim();
    return <div className="azu-about-social" dir="auto">
        <a className="azu-about-fb" href={FB_PERSONAL} target="_blank" rel="noopener noreferrer"><BrandIcon name="facebook" size={16} /><span>{t('about.fb')}</span></a>
        {wa !== '' && <a className="azu-about-fb" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"><BrandIcon name="whatsapp" size={16} /><span>{t('about.wa')}</span></a>}
        <span className="azu-about-fb is-off" aria-label="LinkedIn"><BrandIcon name="linkedin" size={16} /><span>{t('footer.soon')}</span></span>
    </div>;
}

/* Batch community bar. Links are per section, read from the database; the bar shows only icons whose link is set. */
function BatchBar({ faculty, dept, year, section }: { faculty: string; dept: string; year: number; section: string }) {
    const [links, setLinks] = React.useState<BatchLinks | null>(null);
    React.useEffect(() => {
        let live = true;
        setLinks(null);
        loadBatchLinks({ faculty, category: 'basic', department: dept, year, track: section }).then(r => { if (live) setLinks(r); }).catch(() => { if (live) setLinks(null); });
        return () => { live = false; };
    }, [faculty, dept, year, section]);
    const items = [
        { href: links?.telegram_url ?? '', label: t('nav.telegram'), icon: <BrandIcon name="telegram" size={22} /> },
        { href: links?.whatsapp_url ?? '', label: t('nav.batch'), icon: <BrandIcon name="whatsapp" size={22} /> },
    ].filter(i => /^https:\/\//.test(i.href));
    if (!items.length) return null;
    return <div className="azu-batchbar" dir="auto" role="group" aria-label="Batch community">
        <span className="azu-batchbar-title">{pickLang('Batch community','مجتمع الدفعة')}</span>
        <div className="azu-batchbar-items">
            {items.map(i => <a key={i.label} href={i.href} target="_blank" rel="noopener noreferrer" className="azu-batchbar-item" dir="ltr">{i.icon}<span>{i.label}</span></a>)}
        </div>
    </div>;
}

function TrackTermsPage({ faculty, dept, year, ti }: { faculty: Faculty; dept: Dept; year: number; ti: number }) {
    useAcad();
    useLang();
    const tracks = bylawTracks(faculty.id, dept.id, year);
    const track = tracks[ti];
    const base = yearBase(faculty, dept, year);
    if (!track) return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <Flow404 backTo={base} backLabel={`Back to ${YEAR_NAMES[year]} tracks`} />
    </section>;
    const tbase = `${base}/track/${ti}`;
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, { ti, name: track.track })} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })}</div>
        <h1 className="azu-title">{readLang() === 'en' ? <>{YEAR_NAMES[year]}<bdi dir="rtl" style={{ display: 'block' }}>{track.track}</bdi></> : <>{t('acad.track_label')}<bdi dir="rtl">{track.track}</bdi> · {YEAR_NAMES[year]}</>}</h1>
        <div className="azu-termbtns" dir="auto">
            <Link to={`${tbase}/term/1`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[1]}</Link>
            <Link to={`${tbase}/term/2`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[2]}</Link>
        </div>
        <BatchBar faculty={faculty.id} dept={dept.id} year={year} section={track.track} />
        <BrowseFaculties />
    </section>;
}

function termBase(faculty: Faculty, dept: Dept, year: number, tracks: BylawTrack[], ti?: number) {
    const base = yearBase(faculty, dept, year);
    return tracks.length > 1 ? `${base}/track/${ti ?? 0}/term` : `${base}/term`;
}

function TermPage({ faculty, dept, year, term, ti }: { faculty: Faculty; dept: Dept; year: number; term: number; ti?: number }) {
    useAcad();
    useLang();
    const tracks = bylawTracks(faculty.id, dept.id, year);
    if (ti == null && tracks.length > 1) return <TrackChooser faculty={faculty} dept={dept} year={year} />;
    const track = tracks[ti ?? 0];
    const base = termBase(faculty, dept, year, tracks, ti);
    if (!track) return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <Flow404 backTo={yearBase(faculty, dept, year)} backLabel={`Back to ${YEAR_NAMES[year]}`} />
    </section>;
    const courses = term === 1 ? track.t1 : track.t2;
    /* بحث في مقررات الترم: بالاسم أو الكود، وبيتجاهل التشكيل وصيغ الحروف العربية
       (أ/ا، ى/ي، ة/ه) زي باقي البحث في المنصة. */
    const [q, setQ] = React.useState('');
    const nq = normAr(q.trim());
    const shown = nq ? courses.filter((c) => normAr(c[1]).includes(nq) || normAr(c[0] || '').includes(nq)) : courses;
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, tracks.length > 1 ? { ti: ti ?? 0, name: track.track } : undefined, term)} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })} — {t('acad.term', { n: term })}</div>
        <h1 className="azu-title">{readLang() === 'en' ? <>{YEAR_NAMES[year]} · {TERM_NAMES[term]}{tracks.length > 1 ? <bdi dir="rtl" style={{ display: 'block' }}>{track.track}</bdi> : null}</> : <>{tracks.length > 1 ? <>{t('acad.track_label')}<bdi dir="rtl">{track.track}</bdi> · </> : null}{YEAR_NAMES[year]} · {TERM_NAMES[term]}</>}</h1>
        {courses.length === 0
            ? <div className="azu-empty"><Icon name="books" size={30} /><p>Coming soon. The courses of this track have not been documented yet.</p></div>
            : <>
                <div className="azu-course-search">
                    <input className="azu-input" dir="auto" value={q} onChange={(e) => setQ(e.target.value)}
                        placeholder={pickLang('Search this term’s courses by name or code', 'دوّر على مقرر في الترم ده بالاسم أو بالكود')}
                        aria-label={pickLang('Search courses', 'بحث في المقررات')} />
                    {nq && <p className="azu-admin-note" role="status">{pickLang(`${shown.length} of ${courses.length} courses`, `${shown.length} من ${courses.length} مقرر`)}</p>}
                </div>
                {shown.length === 0
                    ? <div className="azu-empty"><Icon name="search" size={28} /><p>{pickLang('No course matches that. Try the code or part of the name.', 'مفيش مقرر مطابق. جرّب الكود أو جزء من الاسم.')}</p></div>
                    : <div className="azu-course-grid">
                        {shown.map((c) => {
                            const ci = courses.indexOf(c);
                            return <Link key={ci} to={`${base}/${term}/course/${ci}`} className="azu-coursebtn" dir="auto">
                                <span className="azu-coursebtn-name">{c[1]}</span>
                                {c[0] && <span className="azu-coursebtn-code">{c[0]}</span>}
                            </Link>;
                        })}
                    </div>}
            </>}
        <BrowseFaculties />
    </section>;
}

function useCourseLive(faculty: string, dept: string, year: number, label: string) {
    const [rows, setRows] = React.useState<FileRow[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [msg, setMsg] = React.useState('');
    const [needSignIn, setNeedSignIn] = React.useState(false);
    React.useEffect(() => {
        let on = true;
        setLoading(true);
        const q = `${SUPA_URL}/rest/v1/files?select=id,title,kind,size_bytes,ext,sort_order&faculty=eq.${faculty}&department=eq.${dept}&year=eq.${year}&course_code=eq.${encodeURIComponent(label)}&status=eq.live&order=sort_order.asc,id.asc&limit=100`;
        fetch(`${WORKER_URL}/files-list?faculty=${encodeURIComponent(faculty)}&dept=${encodeURIComponent(dept)}&year=${year}&course=${encodeURIComponent(label)}`).then(r => { if (!r.ok) throw new Error('x'); return r; }).catch(() => fetch(q, { headers: { apikey: SUPA_KEY } })).then(r => r.ok ? r.json() : Promise.reject(new Error('x'))).then(d => { if (on) setRows(Array.isArray(d) ? d : []); }).catch(() => { if (on) setMsg(t('files.load_err')); }).finally(() => { if (on) setLoading(false); });
        return () => { on = false; };
    }, [faculty, dept, year, label]);
    const open = async (id: number) => {
        setMsg(''); setNeedSignIn(false);
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { window.open(await fileUrl(id), '_blank'); } catch (ex) { setMsg(humanErr(ex, t('files.open_err'))); }
    };
    return { rows: rows as (FileRow & { kind: string })[], loading, open, msg, needSignIn };
}

function CoursePage({ faculty, dept, year, term, ti }: { faculty: Faculty; dept: Dept; year: number; term: number; ti?: number }) {
    useAcad();
    useLang();
    const tracks = bylawTracks(faculty.id, dept.id, year);
    const trackIdx = tracks.length > 1 ? (ti ?? -1) : 0;
    const track = tracks[trackIdx];
    const base = termBase(faculty, dept, year, tracks, ti);
    const prefix = `${base}/${term}/course/`;
    const path = window.location.hash.replace(/^#/, '').split('?')[0];
    const rest = path.startsWith(prefix) ? path.slice(prefix.length).replace(/\/$/, '') : '';
    const ci = Number(rest);
    const course = track && Number.isInteger(ci) ? (term === 1 ? track.t1 : track.t2)[ci] : undefined;
    if (!course) return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <Flow404 backTo={`${base}/${term}`} backLabel={`Back to ${TERM_NAMES[term]} courses`} />
    </section>;
    /* آخر مقرر فتحه الطالب — بيظهر في الرئيسية كـ«كمّل من حيث وقفت». */
    React.useEffect(() => {
        try {
            localStorage.setItem('azu_last_course', JSON.stringify({ to: `${base}/${term}/course/${ci}`, label: course[1], at: Date.now() }));
        } catch { /* ignore */ }
    }, [base, term, ci, course]);
    const files = (COURSE_FILES[`${dept.id}/${year}/${term}/${trackIdx}/${ci}`] ?? {}) as Record<string, { title: string; url: string }[]>;
    const live = useCourseLive(faculty.id, dept.id, year, courseLabel(course));
    const resCats = useResCats();
    const [catId, setCatId] = React.useState<string | null>(null);
    const [viewing, setViewing] = React.useState<ViewItem | null>(null);
    const sortLive = (rows: (FileRow & { kind: string })[]) => [...rows].sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));
    const openItem = (f: FileRow & { kind: string }) => {
        if (!getAuth()) { live.open(f.id); return; }
        /* بنسجّل الفتح في سجل الطالب (لو الجدول موجود؛ أي فشل مش بيأثر على الفتح). */
        try {
            const s = getAuth();
            if (s?.user?.id) void call('/student_activity', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: s.user.id, kind: 'file_open', detail: f.title }) }, true);
        } catch { /* ignore */ }
        if (f.ext && VIEWABLE.has(f.ext)) setViewing({ id: f.id, title: f.title, ext: f.ext });
        else live.open(f.id);
    };
    /* تحميل المقرر للأوفلاين: تنزيل متتابع من المتصفح، ملف ورا ملف، مع عدّاد تقدّم.
       مفيش ضغط على السيرفر لأن الملفات بتيجي من روابط موقّعة قصيرة العمر. */
    const [dl, setDl] = React.useState<{ done: number; total: number; running: boolean }>({ done: 0, total: 0, running: false });
    const downloadCourse = async () => {
        const rows = sortLive(live.rows);
        if (rows.length === 0) return;
        setDl({ done: 0, total: rows.length, running: true });
        for (let i = 0; i < rows.length; i++) {
            try {
                const url = await fileUrl(rows[i].id);
                const a = document.createElement('a');
                a.href = url; a.download = rows[i].title || `file-${rows[i].id}`; a.rel = 'noopener';
                document.body.appendChild(a); a.click(); a.remove();
            } catch { /* ملف فشل مايوقفش الباقي */ }
            setDl({ done: i + 1, total: rows.length, running: true });
            await new Promise((r) => setTimeout(r, 900));
        }
        setDl((d) => ({ ...d, running: false }));
    };
    const sizeText = (b: number) => b < 1024 ? t('files.size_bytes', { n: b })
        : b < 1048576 ? t('files.size_kb', { n: Math.round(b / 1024) })
        : t('files.size_mb', { n: (b / 1048576).toFixed(1) });
    /* مصطلحات المقرر: بنحمّل قاموس القسم اللي المقرر تابع له ونعرض أول كام مصطلح. */
    const dictSubject = ({ 'physics-math': 'physics', chemistry: 'chemistry', biology: 'micro', geology: 'geology' } as Record<string, string>)[dept.id];
    const [terms, setTerms] = React.useState<DictTerm[]>([]);
    React.useEffect(() => {
        let live = true;
        if (!dictSubject) { setTerms([]); return () => { live = false; }; }
        loadSubject(dictSubject as never).then((all) => { if (live) setTerms(all.slice(0, 6)); }).catch(() => { if (live) setTerms([]); });
        return () => { live = false; };
    }, [dictSubject]);
    const cat = resCats.find(r => r.id === catId) || null;
    const catStatic = cat ? (files[cat.id] ?? []) : [];
    const catLive = cat ? sortLive(live.rows.filter(f => f.kind === cat.id)) : [];
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, tracks.length > 1 ? { ti: trackIdx, name: track.track } : undefined, term, course[1])} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })} — {t('acad.term', { n: term })}</div>
        <h1 className="azu-title" dir="auto">{course[1]}</h1>
        {course[0] && <div dir="auto"><span className="azu-coursebtn-code">{course[0]}</span></div>}
        {!cat && (() => {
            const total = resCats.reduce((n, r) => n + (files[r.id] ?? []).length + live.rows.filter(f => f.kind === r.id).length, 0);
            const latest = sortLive(live.rows).slice().sort((a, b) => b.id - a.id).slice(0, 3);
            return <>
                <p className="azu-admin-note" dir="auto">{total === 1 ? t('acad.items_one') : t('acad.items_n', { n: total })}</p>
                {latest.length > 0 && <div className="azu-course-latest" dir="auto">
                    <b>{pickLang('Latest added', 'آخر ما اتضاف')}</b>
                    <div className="azu-course-latest-row">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={dl.running} onClick={() => void downloadCourse()}>
                            <Icon name="download" size={14} /> {dl.running
                                ? pickLang(`Downloading ${dl.done} of ${dl.total}`, `بيحمّل ${dl.done} من ${dl.total}`)
                                : pickLang(`Download the course files (${live.rows.length})`, `حمّل ملفات المقرر (${live.rows.length})`)}
                        </button>
                    </div>
                    <div className="azu-course-latest-row">
                        {latest.map((f) => <button key={f.id} type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => openItem(f)}>
                            <Icon name="books" size={14} /> {f.title}
                        </button>)}
                    </div>
                </div>}
            </>;
        })()}
        {!cat && terms.length > 0 && <div className="azu-course-latest" dir="auto">
            <b>{pickLang('Terms from the dictionary', 'مصطلحات من القاموس')}</b>
            <div className="azu-course-latest-row">
                {terms.map((tm) => <Link key={tm.en} to="/tools/dictionary" className="azu-btn azu-btn-outline azu-btn-sm">
                    <bdi dir="ltr">{tm.en}</bdi> · {tm.ar}
                </Link>)}
            </div>
        </div>}
        {!cat && <div className="azu-res-grid" dir="auto">
            {resCats.map(r => {
                const count = (files[r.id] ?? []).length + live.rows.filter(f => f.kind === r.id).length;
                return count === 0
                    ? <div key={r.id} className="azu-res">
                        <Icon name={r.icon} size={24} />
                        <span className="azu-res-name">{catLabel(r)}</span>
                        <span className="azu-tag">{t('acad.soon_tag')}</span>
                    </div>
                    : <button key={r.id} type="button" className="azu-res azu-res-open" onClick={() => { setCatId(r.id); window.scrollTo(0, 0); }}>
                        <Icon name={r.icon} size={24} />
                        <span className="azu-res-name">{catLabel(r)}</span>
                        <span className="azu-res-count">{count === 1 ? t('acad.items_one') : t('acad.items_n', { n: count })}</span>
                    </button>;
            })}
        </div>}
        {cat && <div dir="auto">
            <div className="azu-items-head">
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setCatId(null); window.scrollTo(0, 0); }}>{t('acad.back_categories')}</button>
                <h2 className="azu-items-title">{catLabel(cat)}</h2>
            </div>
            {live.loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            <div className="azu-items-grid">
                {catStatic.map(f => <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="azu-item">
                    <span className="azu-item-badge">{pickLang('Link','رابط')}</span>
                    <span className="azu-item-title">{f.title}</span>
                </a>)}
                {catLive.map(f => <button key={f.id} type="button" className="azu-item" onClick={() => openItem(f)}>
                    <span className="azu-item-badge">{(f.ext || 'File').toUpperCase()}</span>
                    <span className="azu-item-title">{f.title}</span>
                    <span className="azu-item-meta">{sizeText(f.size_bytes)}{f.ext && VIEWABLE.has(f.ext) ? ' · ' + t('files.opens_in_site') : ' · ' + t('files.download')}</span>
                </button>)}
            </div>
        </div>}
        {live.needSignIn && <p className="azu-admin-note" role="status">{t('files.open_need')} <Link to="/signin">{t('files.signin_link')}</Link> {t('files.try_again')}</p>}
        {live.msg && <p className="azu-admin-err" dir="auto" role="alert">{live.msg}</p>}
        {viewing && <ItemViewer item={viewing} onClose={() => setViewing(null)} />}
        <BrowseFaculties />
    </section>;
}

/* ---------- Simple pages ---------- */

/* ---------- Student Tools ---------- */

function ToolsHub() {
    useLang();
    const ready = [
        { to: '/tools/microscope', icon: 'microscope', title: 'Virtual Microscope', en: '', titleAr: 'الميكروسكوب', textAr: 'شرائح مجهرية حقيقية بترخيص حر: بشرة البصل، ودم، وبكتيريا، وبطانة المريء. غيّر العدسة ٤× و١٠× و٤٠×، واضبط البؤرة بإيدك، ودوس على أي جزء يطلع اسمه.', text: 'Real microscope slides under a free licence: onion epidermis, blood, bacteria and oesophagus lining. Change the 4x, 10x and 40x objective, focus by hand, and tap any part to read its name.' },
        { to: '/tools/sky', icon: 'telescope', title: 'Sky Telescope', en: '', titleAr: 'التلسكوب', textAr: 'السماء الحقيقية فوقك: نجوم كتالوج هيبارخوس، والشمس والقمر بطوره، والكواكب في مواضعها الحقيقية، والكوكبات بأسمائها. اسحب وقرّب ودوس على أي جسم.', text: 'The real sky above you: Hipparcos stars, the Sun, the Moon with its phase and the planets at their true places, with the constellations named. Drag, zoom and tap any object.' },
        { to: '/tools/grapher', icon: 'sigma', title: 'Function Plotter', en: '', titleAr: 'راسم الدوال', textAr: 'اكتب الدالة وتشوف رسمها فورًا، وغيّر المعاملات والمجال والتقريب والرسم بيتحدّث معاك. اسحب وكبّر بإيدك.', text: 'Type a function and see its graph at once, then change the parameters, window or rounding and the curve follows. Drag and zoom by hand.' },
        { to: '/tools/lab-report', icon: 'flask', title: 'Lab Report Builder', en: '', titleAr: 'مولّد تقارير التجارب', textAr: 'هيكل تقرير تجربة جاهز، وجداول بتحسب المعادلات والمتوسط والانحراف المعياري وميل الخط ونسبة الخطأ، وتصدير PDF عربي وإنجليزي.', text: 'A ready lab report structure with tables that work out formulas, mean, standard deviation, the line of best fit and the percentage error, and export to PDF in Arabic or English.' },
        ...(STUDY_ENABLED ? [{ to: '/tools/study', icon: 'spark', title: 'Study Helper', en: '', titleAr: 'مساعد المذاكرة', textAr: 'ارفع محاضرة PDF وتاخد ملخص وأسئلة على شكل امتحان وكروت مراجعة مبنية من نصها هي.', text: 'Upload a lecture PDF and get a summary, exam-style questions and flashcards built from its own text.' }] : []),
        { to: '/tools/deck', icon: 'slide', title: 'Presentation Builder', en: '', titleAr: 'منشئ العرض التقديمي', textAr: 'اكتب عناوينك ونقطك، اختار القالب والخط، ونزّل ملف PowerPoint جاهز للعرض — كله في متصفحك من غير سيرفر.', text: 'Write your headings and points, pick a template and font, and download a ready PowerPoint file — all in your browser, no server.' },
        { to: '/tools/calculator', icon: 'calc', title: 'Academic Calculator', en: '', titleAr: 'الحاسبة الأكاديمية', textAr: 'احسب GPA للترم والتراكمي والدرجة المتوقعة، وشوف الدرجات اللي محتاجها للدرجة اللي بتستهدفها.', text: 'Calculate your semester and cumulative GPA and expected grade, and see the marks you need to reach your target grade.' },
        { to: '/tools/schedule', icon: 'clock', title: 'My Schedule', en: '', titleAr: 'جدولي', textAr: 'شوف جدول دفعتك بالقسم والسنة والشعبة، احفظه على حسابك، أو ضيفه لجوجل كالندر على موبايلك.', text: 'See your batch timetable by department, year and track, save it to your account, or add it to Google Calendar on your phone.' },
        { to: '/tools/lab', icon: 'atom', title: 'Virtual Lab', en: '', titleAr: 'المعمل الافتراضي', textAr: 'تجارب محاكاة في الفيزياء والكيمياء والأحياء والتشريح والنبات من مصادر مجانية متعددة، شغالة جوه الموقع أو بروابط لأصحابها.', text: 'Simulated experiments in physics, chemistry, biology, anatomy and botany from several free sources, running inside the site or linking to their owners.' },
        { to: '/tools/dictionary', icon: 'books', title: 'Scientific Dictionary', en: '', titleAr: 'المعجم العلمي', textAr: 'مصطلحات علمية بالإنجليزي والعربي مع تعريف مختصر، وبحث سريع وفلتر للمجال، وتقدر تقترح مصطلح جديد.', text: 'Science terms in English and Arabic with short definitions, quick search and a field filter. You can also suggest a new term.' },
        { to: '/tools/periodic', icon: 'atom', title: 'Interactive Periodic Table', en: '', titleAr: 'الجدول الدوري التفاعلي', textAr: 'الـ118 عنصر بخصائصهم، ملوّنين حسب الفئة أو الحالة الفيزيائية عند أي درجة حرارة أو الكهروسلبية.', text: 'All 118 elements with their properties, colored by category, physical state at any temperature, or electronegativity.' },
        { to: '/tools/models', icon: 'atom', title: '3D Models', en: '', titleAr: 'مجسمات ثلاثية الأبعاد', textAr: 'جزيئات حيوية حقيقية من بنك بيانات البروتين، ومجسمات مراصد ومركبات ناسا. لفّ وقرّب بنفسك.', text: 'Real biomolecules from the Protein Data Bank, plus NASA observatory and spacecraft models. Rotate and zoom them yourself.' },
        { to: '/tools/planner', icon: 'clock', title: 'Study Planner', en: '', titleAr: 'مخطط المذاكرة', textAr: 'عدّاد تنازلي للامتحانات، وخطة مذاكرة مقترحة، ومؤقت بومودورو. بياناتك بتفضل في متصفحك بس.', text: 'Exam countdowns, a suggested study plan and a Pomodoro timer. Your data stays in your browser only.' },
        { to: '/tools/software', icon: 'code', title: 'Scientific Software Hub', en: '', titleAr: 'مركز البرامج العلمية', textAr: 'دليل البرامج المستخدمة في كل مجال: إيه هو، وبيتستخدم في إيه، ومتطلباته، وروابط رسمية ومصادر تعلّم.', text: 'A guide to the software used in each field: what it is, what it is used for, its requirements, official links and learning resources.' },
        { to: '/tools/journey', icon: 'target', title: 'My Path', en: '', titleAr: 'مساري', textAr: 'خريطة سنتك، والتوصيات، وملفك العلمي، وسيرتك الذاتية في صفحة واحدة، كلها من بيانات حسابك.', text: 'Your year map, recommendations, scientific profile and CV on one page, all built from your account data.' },
        { to: '/tools/roadmap', icon: 'books', title: 'Study Roadmap', en: '', titleAr: 'خريطة الدراسة', textAr: 'مقررات سنتك وشعبتك من اللوائح الرسمية، مقسّمة على الترمين.', text: 'The courses of your year and track from the official bylaws, split across the two semesters.' },
        { to: '/tools/portfolio', icon: 'spark', title: 'Scientific Portfolio', en: '', titleAr: 'الملف العلمي', textAr: 'سجّل مقرراتك وشهاداتك ومشاريعك وأبحاثك، ونزّل سيرة ذاتية PDF من بياناتك. الملف خاص بيك.', text: 'Record your courses, certificates, projects and research, and download a PDF CV from your data. The file is private to you.' },
        { to: '/tools/recommendations', icon: 'target', title: 'Recommendations', en: '', titleAr: 'التوصيات', textAr: 'برامج ومجالات بحثية وتجارب معملية على حسب قسمك وسنتك واهتماماتك، بقواعد ثابتة على محتوى المنصة.', text: 'Programs, research areas and lab experiments based on your department, year and interests, using fixed rules over the platform content.' },
    ];
    const soon = [t('tools.soon1'), t('tools.soon2')];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools') }]} />
        <div className="azu-kicker">{t('tools.kicker')}</div>
        <h1 className="azu-title">{t('tools.title')}</h1>
        <p className="azu-lead">{t('tools.lead')}</p>
        <Reveal stagger className="azu-prog-grid">
            {ready.map(tl => <Link key={tl.to} to={tl.to} className="azu-prog">
                <span className="azu-prog-icon"><Icon name={tl.icon} size={22} /></span>
                <span className="azu-prog-names">
                    <span className="azu-prog-ar">{pickLang(tl.title, tl.titleAr)}</span>
                    {tl.en ? <span className="azu-prog-en">{tl.en}</span> : null}
                </span>
                <span className="azu-prog-facts">{pickLang(tl.text, tl.textAr)}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
        <div className="azu-notice">
            <span className="azu-tag">{t('acad.soon_tag')}</span>
            <p>{soon.join(' · ')}</p>
        </div>
    </section>;
}

/* --- Academic Calculator --- */

type CourseRow = { name: string; hours: string; letter: string };

function gradeOf(letter: string) { const sc = ACTIVE_GRADES; return sc.find(g => g.letter === letter) || sc[sc.length - 1]; }

function Calculator() {
    useLang();
    /* المقياس بيتقري من جدول grade_scale (اللي بيتعدل من لوحة الإشراف). لو الجدول
       مش موجود أو الشبكة وقعت، ACTIVE_GRADES بيرجع للقائمة المثبتة في الكود. */
    const [, forceScale] = React.useReducer((n: number) => n + 1, 0);
    React.useEffect(() => {
        let alive = true;
        listGradeScale()
            .then((rows) => { if (!alive) return; setActiveGrades(rows.map((r) => ({ en: r.label_en || '', letter: r.letter, pts: Number(r.pts), min: Number(r.min_pct) }))); forceScale(); })
            .catch(() => { /* الجدول مش موجود: القائمة المثبتة شغالة */ });
        return () => { alive = false; };
    }, []);
    const [tab, setTab] = React.useState<'gpa' | 'target'>('gpa');
    const [rows, setRows] = React.useState<CourseRow[]>([
        { name: '', hours: '3', letter: 'B' },
        { name: '', hours: '3', letter: 'B' },
        { name: '', hours: '2', letter: 'C+' },
    ]);
    const [priorHours, setPriorHours] = React.useState('');
    const [priorGpa, setPriorGpa] = React.useState('');
    const [tCgpa, setTCgpa] = React.useState('');
    const [tDone, setTDone] = React.useState('');
    const [tPlanned, setTPlanned] = React.useState('18');
    const [tTarget, setTTarget] = React.useState('3.7');
    const session = useAuth();
    const [savedRows, setSavedRows] = React.useState<{ id: number; kind: string; summary: string; created_at: string }[]>([]);
    const [saveMsg, setSaveMsg] = React.useState('');
    const [saving, setSaving] = React.useState(false);
    const loadSaved = React.useCallback(() => {
        if (!session) { setSavedRows([]); return; }
        call('/calc_saves?select=id,kind,summary,created_at&order=created_at.desc&limit=20', {}, true)
            .then((r) => r.json()).then(setSavedRows).catch(() => setSavedRows([]));
    }, [session?.user.id]);
    React.useEffect(() => { loadSaved(); }, [loadSaved]);

    const setRow = (i: number, patch: Partial<CourseRow>) => setRows(rs => rs.map((r, j) => j === i ? { ...r, ...patch } : r));

    const valid = rows.filter(r => parseFloat(r.hours) > 0);
    const semHours = valid.reduce((s, r) => s + parseFloat(r.hours), 0);
    const semPoints = valid.reduce((s, r) => s + parseFloat(r.hours) * gradeOf(r.letter).pts, 0);
    const gpa = semHours > 0 ? semPoints / semHours : 0;
    const ph = parseFloat(priorHours) || 0;
    const pg = parseFloat(priorGpa) || 0;
    const hasPrior = ph > 0 && pg > 0;
    const cgpa = hasPrior && semHours > 0 ? (semPoints + pg * ph) / (semHours + ph) : hasPrior ? pg : gpa;

    const d = parseFloat(tDone) || 0;
    const g = parseFloat(tCgpa) || 0;
    const p = parseFloat(tPlanned) || 0;
    /* named tgt, not t: a local `t` shadows the translation function and the
       page threw "not a function" the moment it was rendered. */
    const tgt = parseFloat(tTarget) || 0;
    const needed = d >= 0 && g >= 0 && p > 0 ? (tgt * (d + p) - g * d) / p : NaN;
    /* لو الطالب وصل الهدف، المعادلة بترجع رقم سالب، والرقم السالب مش GPA مطلوب:
       بنعرض صفر بدل ما نقول «-2.50». الرسالة نفسها بتقول إنه وصل الهدف. */
    const neededShown = isFinite(needed) ? Math.max(0, needed) : NaN;

    const saveCalc = async () => {
        if (!session) return;
        setSaving(true); setSaveMsg('');
        try {
            const body = tab === 'gpa'
                ? {
                    kind: 'gpa',
                    summary: `${t('calc.sem_gpa')}: ${semHours ? gpa.toFixed(2) : '—'} · ${t('calc.cgpa')}: ${(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}`,
                    detail: { rows: rows.filter((r) => parseFloat(r.hours) > 0), priorHours, priorGpa, gpa: semHours ? Number(gpa.toFixed(2)) : null, cgpa: (hasPrior || semHours) ? Number(cgpa.toFixed(2)) : null, semHours },
                }
                : {
                    kind: 'target',
                    summary: `${t('calc.required')}: ${isFinite(neededShown) ? neededShown.toFixed(2) : '—'} · ${t('calc.upcoming_hours')}: ${p}`,
                    detail: { tCgpa, tDone, tPlanned, tTarget, needed: isFinite(neededShown) ? Number(neededShown.toFixed(2)) : null },
                };
            await call('/calc_saves', { method: 'POST', body: JSON.stringify(body), headers: { Prefer: 'return=minimal' } }, true);
            setSaveMsg(t('calc.saved'));
            loadSaved();
        } catch (e) { setSaveMsg(humanErr(e, t('calc.save_err'))); }
        setSaving(false);
    };
    const delSaved = async (id: number) => {
        try { await call(`/calc_saves?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, true); loadSaved(); }
        catch (e) { setSaveMsg(humanErr(e, t('calc.save_err'))); }
    };
    /* A real PDF file would need an Arabic font embedded inside it. The browser's own
       print-to-PDF already has the font and shapes the Arabic correctly, so the export
       fills a hidden print sheet with the current result and opens the print dialog,
       where "Save as PDF" gives a clean one-page file. */
    const [printHtml, setPrintHtml] = React.useState('');
    const exportPdf = () => {
        const esc = (v: string) => v.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
        const body = tab === 'gpa'
            ? `<h2>${esc(t('calc.sem_gpa'))}: ${semHours ? gpa.toFixed(2) : '—'}</h2>
               <p>${esc(t('calc.sem_hours'))}: ${semHours || '—'} · ${esc(t('calc.cgpa'))}: ${(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}</p>
               <table><thead><tr><th>${esc(t('calc.course_ph', { n: 1 }).replace('1', '').trim() || 'Course')}</th><th>${esc(t('calc.hours'))}</th><th>${esc(t('calc.grade'))}</th></tr></thead><tbody>
               ${rows.filter((r) => parseFloat(r.hours) > 0).map((r) => `<tr><td>${esc(r.name || '—')}</td><td>${esc(r.hours)}</td><td>${esc(r.letter)}</td></tr>`).join('')}
               </tbody></table>`
            : `<h2>${esc(t('calc.required'))}: ${isFinite(neededShown) ? neededShown.toFixed(2) : '—'}</h2>
               <p>${esc(t('calc.cur_cgpa'))}: ${esc(tCgpa || '—')} · ${esc(t('calc.done_hours'))}: ${esc(tDone || '—')} · ${esc(t('calc.upcoming_hours'))}: ${esc(tPlanned || '—')}</p>`;
        setPrintHtml(`<h1>AZU Science — ${esc(t('nav.calc'))}</h1><p dir="${readLang() === 'ar' ? 'rtl' : 'ltr'}" style="text-align:right;font-size:11px;color:#6a7d7e">${new Date().toLocaleString(readLang() === 'ar' ? 'ar-EG' : 'en-GB')}</p>${body}<p style="margin-top:18px;font-size:11px;color:#6a7d7e">${esc(t('calc.note'))}</p>`);
        setTimeout(() => window.print(), 250);
    };
    const tabBtn = (id: 'gpa' | 'target', label: string, icon: string) =>
        <button type="button" className={`azu-tab${tab === id ? ' is-on' : ''}`} onClick={() => setTab(id)}>
            <Icon name={icon} size={16} /> {label}
        </button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.calc') }]} />
        <div className="azu-kicker">{t('calc.kicker')}</div>
        <h1 className="azu-title">{t('calc.title')}</h1>
        <p className="azu-lead">{t('calc.lead')}</p>

        <div className="azu-tabs">{tabBtn('gpa', t('calc.tab_gpa'), 'calc')}{tabBtn('target', t('calc.tab_target'), 'target')}</div>

        {tab === 'gpa' && <>
            <div className="azu-calc-card">
                <h3>{t('calc.sem_courses')}</h3>
                <div className="azu-calc-rows">
                    {rows.map((r, i) => <div key={i} className="azu-calc-row">
                        <input className="azu-input" placeholder={t('calc.course_ph', { n: i + 1 })} value={r.name} onChange={e => setRow(i, { name: e.target.value })} />
                        <input className="azu-input azu-input-num" type="number" min="1" max="12" step="1" value={r.hours} title={t('calc.hours')} onChange={e => setRow(i, { hours: e.target.value })} />
                        <select className="azu-input" value={r.letter} title={t('calc.grade')} onChange={e => setRow(i, { letter: e.target.value })}>
                            {ACTIVE_GRADES.map(gr => <option key={gr.letter} value={gr.letter}>{gr.letter} — {pickLang(gr.en, t(GRADE_KEY[gr.en]))}</option>)}
                        </select>
                        <button type="button" className="azu-calc-del" aria-label={t('calc.delete')} onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>×</button>
                    </div>)}
                </div>
                <button type="button" className="azu-btn-ghost" onClick={() => setRows(rs => [...rs, { name: '', hours: '3', letter: 'B' }])}>{t('calc.add_course')}</button>
            </div>

            <div className="azu-calc-card">
                <h3>{t('calc.prior')} <small>{t('calc.optional')}</small></h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">{t('calc.done_hours')}<input className="azu-input" type="number" min="0" value={priorHours} onChange={e => setPriorHours(e.target.value)} placeholder={t('calc.ph_60')} /></label>
                    <label className="azu-field">{t('calc.cur_cgpa')}<input className="azu-input" type="number" min="0" max="4" step="0.01" value={priorGpa} onChange={e => setPriorGpa(e.target.value)} placeholder={t('calc.ph_285')} /></label>
                </div>
            </div>

            <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>{t('calc.sem_gpa')}</span><strong>{semHours ? gpa.toFixed(2) : '—'}</strong><small>{semHours ? pickLang(gradeFromGPA(gpa), t(GRADE_KEY[gradeFromGPA(gpa)] || 'calc.g_pass')) : ''}</small></div>
                <div className="azu-calc-stat"><span>{t('calc.sem_hours')}</span><strong>{semHours || '—'}</strong><small>{t('calc.credit_hours')}</small></div>
                <div className="azu-calc-stat"><span>{t('calc.cgpa')}</span><strong>{(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}</strong><small>{(hasPrior || semHours) ? pickLang(gradeFromGPA(cgpa), t(GRADE_KEY[gradeFromGPA(cgpa)] || 'calc.g_pass')) : ''}</small></div>
            </div>
        </>}

        {tab === 'target' && <>
            <div className="azu-calc-card">
                <h3>{t('calc.target_h')}</h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">{t('calc.cur_cgpa')}<input className="azu-input" type="number" min="0" max="4" step="0.01" value={tCgpa} onChange={e => setTCgpa(e.target.value)} placeholder={t('calc.ph_250')} /></label>
                    <label className="azu-field">{t('calc.done_hours')}<input className="azu-input" type="number" min="0" value={tDone} onChange={e => setTDone(e.target.value)} placeholder={t('calc.ph_60')} /></label>
                    <label className="azu-field">{t('calc.upcoming_hours')}<input className="azu-input" type="number" min="1" value={tPlanned} onChange={e => setTPlanned(e.target.value)} placeholder={t('calc.ph_18')} /></label>
                    <label className="azu-field">{t('calc.target_grade')}
                        <select className="azu-input" value={tTarget} onChange={e => setTTarget(e.target.value)}>
                            <option value="4">{t('calc.opt_aplus')}</option>
                            <option value="3.7">{t('calc.opt_a')}</option>
                            <option value="2.7">{t('calc.opt_b')}</option>
                            <option value="2">{t('calc.opt_c')}</option>
                        </select>
                    </label>
                </div>
            </div>
            {p > 0 && g >= 0 && (tCgpa !== '' || tDone !== '') && <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>{t('calc.required')}</span><strong>{isFinite(neededShown) ? neededShown.toFixed(2) : '—'}</strong><small>{isFinite(needed) && needed <= 4 && needed >= 0 ? pickLang(gradeFromGPA(needed), t(GRADE_KEY[gradeFromGPA(needed)] || 'calc.g_pass')) : ''}</small></div>
                <div className="azu-calc-msg">
                    {!isFinite(needed) ? t('calc.msg_enter') :
                        needed > 4 ? t('calc.msg_impossible') :
                        needed <= 0 ? t('calc.msg_done') :
                        needed > 3.3 ? t('calc.msg_hard') :
                        t('calc.msg_ok')}
                </div>
            </div>}
        </>}

        <div className="azu-calc-card azu-calc-save">
            <h3>{t('calc.saved_h')}</h3>
            {!session && <p className="azu-admin-note">{t('calc.save_signin')}</p>}
            {session && <>
                <p>
                    <button type="button" className="azu-btn azu-btn-primary" disabled={saving} onClick={saveCalc}>{t('calc.save')}</button>{' '}
                    <button type="button" className="azu-btn azu-btn-outline" onClick={exportPdf}>{t('calc.export_pdf')}</button>
                </p>
                <p className="azu-admin-note">{t('calc.pdf_hint')}</p>
                {saveMsg && <p className="azu-admin-note" role="status">{saveMsg}</p>}
                <p className="azu-admin-note">{t('calc.saved_note')}</p>
                {savedRows.length === 0 ? <p className="azu-sched-empty">{t('calc.saved_empty')}</p> :
                    <ul className="azu-ticks">
                        {savedRows.map((r) => <li key={r.id}>
                            <bdi>{r.summary}</bdi> · <span dir="ltr">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>{' '}
                            <button type="button" className="azu-dict-relbtn" onClick={() => delSaved(r.id)}>{t('calc.saved_del')}</button>
                        </li>)}
                    </ul>}
            </>}
        </div>

        <Reveal className="azu-speccard">
            <h3>{t('calc.scale')}</h3>
            <div className="azu-calc-table-wrap">
                <table className="azu-calc-table">
                    <thead><tr><th>{t('calc.th_letter')}</th><th>{t('calc.th_points')}</th><th>{t('calc.th_pct')}</th><th>{t('calc.th_grade')}</th></tr></thead>
                    <tbody>
                        {ACTIVE_GRADES.map(gr => <tr key={gr.letter}>
                            <td><strong>{gr.letter}</strong></td>
                            <td>{gr.pts.toFixed(1)}</td>
                            <td>{gr.letter === 'F' ? t('calc.below50') : gr.min === 90 ? '90 – 100%' : `${gr.min}% – < ${ACTIVE_GRADES[ACTIVE_GRADES.indexOf(gr) - 1].min}%`}</td>
                            <td>{pickLang(gr.en, t(GRADE_KEY[gr.en]))}</td>
                        </tr>)}
                    </tbody>
                </table>
            </div>
        </Reveal>

        <div className="azu-notice">
            <span className="azu-tag">{t('calc.note_tag')}</span>
            <p>{pickLang(CALC_NOTE, t('calc.note'))}</p>
        </div>
        {printHtml && createPortal(<div className="azu-print-sheet" dir="rtl" dangerouslySetInnerHTML={{ __html: printHtml }} />, document.body)}
    </section>;
}

/* --- Scientific Software Hub --- */

function SoftwareHub() {
    useLang();
    const [disc, setDisc] = React.useState<string>('all');
    const list = SOFTWARE.filter(s => disc === 'all' || s.disc === disc);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.software') }]} />
        <div className="azu-kicker">{t('sw.kicker')}</div>
        <h1 className="azu-title">{t('sw.title')}</h1>
        <p className="azu-lead">{t('sw.lead')}</p>
        <div className="azu-filters">
            <button type="button" className={`azu-filter${disc === 'all' ? ' is-on' : ''}`} onClick={() => setDisc('all')}>{t('sw.all_fields')}</button>
            {SOFTWARE_DISCIPLINES.map(d => <button key={d.id} type="button" className={`azu-filter${disc === d.id ? ' is-on' : ''}`} onClick={() => setDisc(d.id)}>
                <Icon name={d.icon} size={15} /> {swDisc(d.id, d.ar)}
            </button>)}
        </div>
        <Reveal stagger className="azu-prog-grid">
            {list.map(s => <Link key={s.id} to={`/tools/software/${s.id}`} className="azu-prog">
                <span className="azu-prog-icon"><Icon name={s.icon} size={22} /></span>
                <span className="azu-prog-names">
                    <span className="azu-prog-ar">{s.name}</span>
                    <span className="azu-prog-en">{(() => { const dd = SOFTWARE_DISCIPLINES.find(d => d.id === s.disc); return dd ? swDisc(dd.id, dd.ar) : ''; })()}</span>
                </span>
                <span className="azu-prog-facts">{pickLang(s.about, SW_AR[s.id]?.about)}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
    </section>;
}

function SoftwarePage({ soft }: { soft: Software }) {
    useLang();
    const d = SOFTWARE_DISCIPLINES.find(x => x.id === soft.disc);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.software_hub'), to: '/tools/software' }, { label: soft.name }]} />
        <div className="azu-kicker">{t('sw.kicker_one', { d: d ? swDisc(d.id, d.ar) : '' })}</div>
        <h1 className="azu-title">{soft.name}</h1>
        <Reveal stagger className="azu-progstats">
            <div className="azu-progstat"><Icon name={d?.icon || 'code'} size={22} /><div className="azu-progstat-label">{t('sw.field')}</div><div className="azu-progstat-value" dir="auto">{d ? swDisc(d.id, d.ar) : ''}</div></div>
            <div className="azu-progstat"><Icon name="extlink" size={22} /><div className="azu-progstat-label">{t('sw.official')}</div><div className="azu-progstat-value" dir="ltr">{soft.siteLabel}</div></div>
        </Reveal>
        <p className="azu-intro" dir="auto">{pickLang(soft.about, SW_AR[soft.id]?.about)}</p>
        <div className="azu-block">
            <div className="azu-minihead">{t('sw.uses')}</div>
            <ul className="azu-ticks" dir="auto">{(SW_AR[soft.id]?.uses || soft.uses).map(u => <li key={u}>{u}</li>)}</ul>
        </div>
        <div className="azu-block">
            <div className="azu-minihead">{t('sw.needs')}</div>
            <div className="azu-chip-grid">{soft.specs.map(sp => <span key={sp} className="azu-chip2" dir="auto">{sp}</span>)}</div>
        </div>
        <div className="azu-block">
            <div className="azu-minihead">{t('sw.reqs')}</div>
            <p className="azu-note" dir="auto">{pickLang(soft.requirements, SW_AR[soft.id]?.req)}</p>
        </div>
        <div className="azu-block">
            <div className="azu-minihead">{t('sw.learn')}</div>
            <ul className="azu-ticks azu-links-list">{soft.learn.map(l => <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer">{pickLang(l.label, SW_AR[soft.id]?.learn)} <Icon name="extlink" size={13} /></a>
            </li>)}</ul>
        </div>
        <div className="azu-backrow">
            <a className="azu-btn azu-btn-primary" href={soft.site} target="_blank" rel="noreferrer"><Icon name="extlink" size={15} /> {t('sw.official')}</a>
            <Link to="/tools/software" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> {t('sw.all_software')}</Link>
        </div>
    </section>;
}

function SimplePage({ kicker, title, icon, children }: { kicker: string; title: string; icon: string; children: React.ReactNode }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: title }]} />
        <div className="azu-kicker">{kicker}</div>
        <h1 className="azu-title">{title}</h1>
        <div className="azu-empty"><Icon name={icon} size={30} />{children}</div>
    </section>;
}


/* ---------- FAQ / Contact / Report ---------- */

const FAQS = [
    { q: 'What is AZU Science?', a: 'An independent student platform that gives Al-Azhar science students what they need in one place: courses and study files, tools such as the Academic Calculator, the Scientific Software Hub, plus opportunities and news.' },
    { q: 'Is the platform affiliated with the university or the faculty?', a: 'No. AZU Science is an independent student initiative founded by a student of the faculty. It is not an official website of Al-Azhar University or of the Faculty of Science.' },
    { q: 'Are the Academic Calculator results official?', a: 'No, results are indicative only. The calculator follows the model approved in the credit-hour bylaws, and the details of your faculty or program bylaws may differ. The official grade comes only from the faculty\'s student affairs office.' },
    { q: 'Why do course files say Coming soon?', a: 'The platform is still at its start. We are collecting past exams, lectures, instructors\' slides and faculty books for each course, and they will be added step by step.' },
    { q: 'Why might my department\'s courses differ from what is on the platform?', a: 'The current course data comes from the Faculty of Science (Boys, Cairo) bylaws, which most departments share with the other faculties. If you find a difference in your department, send it from the Report a problem page and we will review it.' },
    { q: 'How can I help improve the platform?', a: 'Any files, exams or notes you have for any course matter a lot to us. Send them through the Contact us page.' },
    { q: 'Is the site free? Are there limits per student?', a: 'The site is completely free with no subscriptions or plans, and there is no limit on any student\'s usage. But if the smart assistant reaches the shared limit of the free service, it will show as temporarily unavailable, so try again a little later.' },
    { q: 'How do I create an account? The code did not arrive.', a: 'From the sign-in page, create an account with your email. An 8-digit code will be sent to your email, and you type it on the page. If it does not arrive within a minute, check your Spam or Junk folder. If you registered but did not confirm your email and later try to sign in, the site will open the code box again.' },
    { q: 'Where is my data stored? Who can see it?', a: 'The study planner is stored on your device only. Lecture and exam schedules are posted by moderators and shown to everyone. Account data is saved in the platform database with permission protection, and no student can see another student\'s data.' },
    { q: 'What is the study race? Do I have to join?', a: 'It is completely optional. The study planner works fully without joining. If you join, you pick a nickname, and only the timer time you ran is recorded. These numbers are timer minutes, not proof that you actually studied. If you want to leave and have your data deleted, contact us from the Contact us page.' },
    { q: 'How do I use the Scientific Dictionary?', a: 'Open the dictionary from the tools, choose the field and search in Arabic or English. We wrote the definitions as a student draft and they still need review by specialists, so if you find a mistake, send it from the Report a problem page.' },
    { q: 'How do I report a mistake or suggest something?', a: 'From the Report a problem or Contact us page, or by email at darsh.nassar.cr7@gmail.com or WhatsApp https://wa.me/201225728551' },
    { q: 'Who runs the platform?', a: 'A student of Al-Azhar science, and you can learn more on the About page.' },
];

function FaqPage() {
    const lang = useLang();
    const [open, setOpen] = React.useState<number | null>(0);
    /* Each panel row carries its language. Before a language is seeded the built-in
       list shows; once it is seeded the panel is the only source, so an emptied
       language stays empty instead of coming back from the code. */
    const faqV = faqView(useSite(), lang === 'ar' ? FAQ_AR : FAQS, lang);
    const faqs = faqV.items;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.faq') }]} />
        <div className="azu-kicker">{pickLang('FAQ', FAQ_UI_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('Frequently asked questions', FAQ_UI_AR.title)}</h1>
        <div className="azu-faq-list" style={{ marginBottom: 20 }}>
            <h3 className="azu-subtitle">{pickLang('New student guide in 4 steps', FAQ_UI_AR.guide)}</h3>
            {lang === 'ar'
                ? <ol className="azu-faq-a" style={{ paddingInlineStart: 22 }}>
                    <li>اختار كليتك وقسمك من صفحة <Link to="/academic">المقررات</Link> وشوف المقررات والملفات المتاحة.</li>
                    <li>نظّم وقتك في <Link to="/tools/planner">مخطط الدراسة</Link> (بيشتغل من غير حساب)، وتابع جداول المحاضرات والامتحانات اللي بينزلها المشرفون في <Link to="/tools/schedule">جدولي</Link>.</li>
                    <li>دوّر على أي مصطلح في <Link to="/tools/dictionary">القاموس العلمي</Link>، وجرّب <Link to="/tools/periodic">الجدول الدوري</Link> و<Link to="/tools/models">المجسمات ثلاثية الأبعاد</Link>.</li>
                    <li>اعمل حساب من صفحة تسجيل الدخول لو عايز تحفظ بياناتك، واسأل المساعد لو محتاج إرشاد.</li>
                </ol>
                : <ol className="azu-faq-a" style={{ paddingInlineStart: 22 }}>
                    <li>Choose your faculty and department from the <Link to="/academic">Courses</Link> page and see the available courses and files.</li>
                    <li>Organize your time in the <Link to="/tools/planner">Study Planner</Link> (works without an account), and check the lecture and exam schedules posted by moderators in <Link to="/tools/schedule">My Schedule</Link>.</li>
                    <li>Look up any term in the <Link to="/tools/dictionary">Scientific Dictionary</Link>, and try the <Link to="/tools/periodic">Periodic Table</Link> and the <Link to="/tools/models">3D Models</Link>.</li>
                    <li>Create an account from the sign-in page if you want to save your data, and ask the assistant if you need guidance.</li>
                </ol>}
        </div>
        {faqV.state === 'empty' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('No questions have been published yet.', 'مفيش أسئلة منشورة لسه.')}</p></div>}
        {faqV.state === 'error' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('The questions could not be loaded right now. Reload the page to try again.', 'مش قادرين نجيب الأسئلة دلوقتي. أعد تحميل الصفحة وجرب تاني.')}</p></div>}
        <div className="azu-faq-list">
            {faqs.map((f, i) => <div key={i} className={`azu-faq${open === i ? ' is-open' : ''}`}>
                <button type="button" className="azu-faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                    <span>{f.q}</span>
                    <Icon name="down" size={16} />
                </button>
                {open === i && <p className="azu-faq-a">{f.a.split(/(https?:\/\/\S+)/).map((part, k) => /^https?:\/\//.test(part) ? <a key={k} href={part} target="_blank" rel="noreferrer" dir="ltr">{part.replace('https://', '')}</a> : part)}</p>}
            </div>)}
        </div>
    </section>;
}


/* ملاحظة لزميل: بتوصل لزمايل نفس الدفعة بس، ومفيش إيميلات ولا أرقام بتظهر. */
function NotesPage() {
    useLang();
    const auth = useAuth();
    const [rows, setRows] = React.useState<{ id: number; body: string; created_at: string }[] | null>(null);
    const [mates, setMates] = React.useState<{ id: string; name: string }[]>([]);
    const [to, setTo] = React.useState('');
    const [body, setBody] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const load = React.useCallback(async () => {
        const r = await call('/classmate_notes?select=id,body,created_at&order=created_at.desc&limit=50', {}, true);
        setRows(r.ok ? await r.json() : []);
    }, []);
    React.useEffect(() => {
        if (!auth) { setRows([]); return; }
        void load();
        rpc<{ id: string; name: string }[]>('classmates').then(setMates).catch(() => setMates([]));
    }, [auth, load]);
    const send = async () => {
        if (!auth) return;
        if (!to || body.trim().length < 2) { setMsg(pickLang('Pick a classmate and write a few words.', 'اختار زميل واكتب كلمتين.')); return; }
        setBusy(true); setMsg('');
        try {
            const r = await call('/classmate_notes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ from_user: auth.user.id, to_user: to, body: body.trim() }) }, true);
            if (!r.ok) throw new Error('send');
            setBody(''); setMsg(pickLang('Sent.', 'اتبعتت.')); await load();
        } catch { setMsg(pickLang('Could not send it. Try again.', 'مش قادر أبعت. جرّب تاني.')); }
        setBusy(false);
    };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: pickLang('Notes to a classmate', 'ملاحظة لزميل') }]} />
        <h1 className="azu-title">{pickLang('Notes to a classmate', 'ملاحظة لزميل')}</h1>
        <p className="azu-lead">{pickLang('A short note to someone in your own cohort. Nothing else is shared.', 'كلمتين لزميل في دفعتك. مفيش أي حاجة تانية بتظهر.')}</p>
        {!auth && <p className="azu-admin-note">{pickLang('Sign in first.', 'سجّل دخول الأول.')}</p>}
        {auth && <>
            <div className="azu-admin-card">
                <label className="azu-field">{pickLang('To', 'لـ')}
                    <select className="azu-input" value={to} onChange={(e) => setTo(e.target.value)}>
                        <option value="">{pickLang('Choose a classmate…', 'اختار زميل…')}</option>
                        {mates.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                </label>
                <label className="azu-field">{pickLang('Your note', 'ملاحظتك')}
                    <textarea className="azu-input" rows={3} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} />
                </label>
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => void send()}>{pickLang('Send', 'ابعت')}</button>
                {msg && <p className="azu-admin-note" role="status">{msg}</p>}
                {mates.length === 0 && <p className="azu-admin-note">{pickLang('No classmates are registered in your cohort yet.', 'مفيش زمايل متسجلين في دفعتك لسه.')}</p>}
            </div>
            <div className="azu-admin-card">
                <h3 className="azu-admin-h">{pickLang('Notes you received', 'الملاحظات اللي وصلتك')}</h3>
                {rows === null && <p className="azu-admin-note">{pickLang('One moment…', 'لحظة…')}</p>}
                {rows && rows.length === 0 && <p className="azu-admin-note">{pickLang('Nothing yet.', 'مفيش حاجة لسه.')}</p>}
                {rows && rows.map((n) => <div key={n.id} className="azu-admin-row"><div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="auto">{n.body}</span>
                    <span className="azu-admin-row-meta">{new Date(n.created_at).toLocaleString()}</span>
                </div></div>)}
            </div>
        </>}
    </section>;
}


/* سجل الأنشطة: آخر اللي الطالب عمله بنفسه — بيفتح ملفات ويستخدم أدوات. */
function ActivityPage() {
    useLang();
    const auth = useAuth();
    const [rows, setRows] = React.useState<{ id: number; kind: string; detail: string | null; created_at: string }[] | null>(null);
    React.useEffect(() => {
        if (!auth) { setRows([]); return; }
        void (async () => {
            const r = await call('/student_activity?select=id,kind,detail,created_at&order=created_at.desc&limit=50', {}, true);
            setRows(r.ok ? await r.json() : []);
        })();
    }, [auth]);
    const label = (k: string) => k === 'file_open' ? pickLang('Opened a file', 'فتح ملف')
        : k === 'tool_use' ? pickLang('Used a tool', 'استخدم أداة')
        : k === 'note_sent' ? pickLang('Sent a note', 'بعت ملاحظة')
        : k === 'note_read' ? pickLang('Read a note', 'قرا ملاحظة')
        : pickLang('Signed in', 'سجّل دخول');
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: pickLang('My activity', 'سجلي') }]} />
        <h1 className="azu-title">{pickLang('My activity', 'سجلي')}</h1>
        <p className="azu-lead">{pickLang('What you opened and used on the platform, newest first.', 'اللي فتحته واستخدمته على المنصة، الأحدث الأول.')}</p>
        {!auth && <p className="azu-admin-note">{pickLang('Sign in first.', 'سجّل دخول الأول.')}</p>}
        {auth && rows === null && <p className="azu-admin-note">{pickLang('One moment…', 'لحظة…')}</p>}
        {auth && rows && rows.length === 0 && <p className="azu-admin-note">{pickLang('Nothing recorded yet.', 'مفيش حاجة متسجلة لسه.')}</p>}
        {auth && rows && rows.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{label(r.kind)}{r.detail ? ` — ${r.detail}` : ''}</span>
                <span className="azu-admin-row-meta">{new Date(r.created_at).toLocaleString()}</span>
            </div>
        </div>)}
    </section>;
}


/* مولّد الاقتباسات: APA 7 و IEEE من نفس البيانات، مع زرار نسخ. */
function CitePage() {
    useLang();
    const [authors, setAuthors] = React.useState('');
    const [year, setYear] = React.useState(String(new Date().getFullYear()));
    const [title, setTitle] = React.useState('');
    const [source, setSource] = React.useState('');
    const [url, setUrl] = React.useState('');
    const [style, setStyle] = React.useState<'apa' | 'ieee'>('apa');
    const [copied, setCopied] = React.useState(false);
    /* APA: Last, F. M., & Last, F. M. (Year). Title. Source. URL
       IEEE: F. M. Last, "Title," Source, Year. */
    const names = authors.split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
        const parts = x.split(/\s+/);
        const last = parts.length > 1 ? parts[parts.length - 1] : parts[0];
        const initials = parts.slice(0, -1).map((p) => p[0] ? p[0].toUpperCase() + '.' : '').join(' ');
        return { last, initials, full: parts };
    });
    const apaNames = names.map((n) => `${n.last}, ${n.initials}`).join(', & ');
    const ieeeNames = names.map((n) => `${n.initials} ${n.last}`).join(', ');
    const out = style === 'apa'
        ? [apaNames ? `${apaNames} ` : '', `(${year}). `, title ? `${title}. ` : '', source ? `${source}. ` : '', url].join('').trim()
        : [ieeeNames ? `${ieeeNames}, ` : '', title ? `"${title}," ` : '', source ? `${source}, ` : '', year ? `${year}` : '', url ? `, ${url}` : ''].join('').trim();
    const copy = () => { void navigator.clipboard?.writeText(out); setCopied(true); window.setTimeout(() => setCopied(false), 2000); };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: pickLang('Citation generator', 'مولّد الاقتباسات') }]} />
        <h1 className="azu-title">{pickLang('Citation generator', 'مولّد الاقتباسات')}</h1>
        <p className="azu-lead">{pickLang('Write the details once and get the citation in APA 7 or IEEE.', 'اكتب البيانات مرة واحدة وطلع الاقتباس بصيغة APA 7 أو IEEE.')}</p>
        <div className="azu-admin-card" dir="auto">
            <label className="azu-field">{pickLang('Authors (one per line: First Last)', 'المؤلفون (كل واحد في سطر: الاسم الأول ثم الأخير)')}
                <textarea className="azu-input" rows={3} value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder={'Ahmed Mohamed\nSara Ali'} />
            </label>
            <div className="azu-admin-grid">
                <label className="azu-field">{pickLang('Year', 'السنة')}<input className="azu-input" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
                <label className="azu-field">{pickLang('Title', 'العنوان')}<input className="azu-input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            </div>
            <div className="azu-admin-grid">
                <label className="azu-field">{pickLang('Source (journal, book, site)', 'المصدر (مجلة، كتاب، موقع)')}<input className="azu-input" value={source} onChange={(e) => setSource(e.target.value)} /></label>
                <label className="azu-field">{pickLang('Link (optional)', 'الرابط (اختياري)')}<input className="azu-input" dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
            </div>
            <div className="azu-course-latest-row">
                <button type="button" className={`azu-btn ${style === 'apa' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setStyle('apa')}>APA 7</button>
                <button type="button" className={`azu-btn ${style === 'ieee' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setStyle('ieee')}>IEEE</button>
            </div>
        </div>
        <div className="azu-admin-card">
            <h3 className="azu-admin-h">{pickLang('The citation', 'الاقتباس')}</h3>
            <p className="azu-cite-out" dir="ltr">{out || pickLang('Fill the fields above.', 'املا الحقول فوق.')}</p>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={!out} onClick={copy}>{copied ? pickLang('Copied', 'اتنسخ') : pickLang('Copy', 'انسخ')}</button>
        </div>
    </section>;
}


function MessagePage({ kind }: { kind: 'contact' | 'report' }) {
    useLang();
    const isReport = kind === 'report';
    const [name, setName] = React.useState('');
    const [from, setFrom] = React.useState('');
    /* لو جيت من ملف معيّن (زرار «أبلغ عن الملف»)، الرسالة بتبدأ باسم الملف. */
    const [msg, setMsg] = React.useState(() => {
        try {
            const q = new URLSearchParams(window.location.hash.split('?')[1] || '');
            const about = q.get('about');
            return about ? pickLang(`About the file: ${about}` + '\n\n', `بخصوص الملف: ${about}` + '\n\n') : '';
        } catch { return ''; }
    });
    const site = useSite();
    const mail = siteText(site, 'contact.email').trim();
    const wa = siteText(site, 'contact.whatsapp').trim();
    const waLabel = siteText(site, 'contact.whatsapp_label').trim();
    const fb = siteText(site, 'contact.facebook').trim();
    const fbLabel = siteText(site, 'contact.facebook_label').trim();
    const note = siteText(site, 'contact.note').trim();
    const auth = useAuth();
    const uid = auth?.user?.id || '';
    const ready = !!uid;
    const [state, setState] = React.useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
    /* Honeypot: hidden from people and from screen readers; only a bot fills it in. */
    const [hp, setHp] = React.useState('');
    const [errText, setErrText] = React.useState('');
    /* Click + Enter handlers, never <form> submit: the File viewer iframe
       sandbox blocks form submissions (no allow-forms). Messages go to the
       in-platform inbox; on failure the text stays in the form. */
    const submit = async () => {
        if (!ready || !name.trim() || !msg.trim() || state === 'sending') return;
        setState('sending');
        try {
            await msgSend({ kind, name: name.trim(), email: from.trim() || undefined, body: msg.trim(), page: isReport ? window.location.href : undefined, user_id: uid, hp });
            setState('sent');
        } catch (e) {
            /* The server refuses three things with a plain Arabic sentence of its own
               (a link in the message, the daily limit, a filled hidden field).
               Show that sentence; anything else gets the generic one. */
            const raw = (e as { message?: string } | null)?.message || '';
            const ours = ['فيها رابط', 'حد الرسائل', 'الرسالة اترفضت'].find(k => raw.includes(k));
            setErrText(ours ? raw.slice(raw.indexOf(ours)).split('\n')[0].trim() : '');
            setState('error');
        }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') submit(); };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: isReport ? t('nav.report') : t('nav.contact') }]} />
        <div className="azu-kicker">{isReport ? t('msg.k_report') : t('msg.k_contact')}</div>
        <h1 className="azu-title" dir="auto">{isReport ? t('msg.t_report') : t('msg.t_contact')}</h1>
        {ready && <div className="azu-contact-lines" dir="auto">
            <p className="azu-contact-line"><Icon name="mail" size={16} /> <span>{t('msg.email')}</span> <a href={`mailto:${mail}`} dir="ltr">{mail}</a></p>
            {wa !== '' && <p className="azu-contact-line"><Icon name="whatsapp" size={16} /> <span>{t('msg.wa')}</span> <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" dir="ltr">{waLabel || wa}</a></p>}
            {fb !== '' && <p className="azu-contact-line"><BrandIcon name="facebook" size={16} /> <span>{t('msg.fb')}</span> <a href={fb} target="_blank" rel="noopener noreferrer" dir="ltr">{fbLabel || fb}</a></p>}
        </div>}
        {note !== '' && <p className="azu-note" dir="auto">{note}</p>}
        <div className="azu-form" dir="auto">
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
                <label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={e => setHp(e.target.value)} /></label>
            </div>
            <label className="azu-field">{t('msg.name')}
                <input className="azu-input" value={name} onChange={e => setName(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">{t('msg.from')}
                <input className="azu-input" type="email" dir="ltr" value={from} onChange={e => setFrom(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">{isReport ? t('msg.problem') : t('msg.body')}
                <textarea className="azu-input azu-textarea" rows={5} value={msg} onChange={e => setMsg(e.target.value)} disabled={!ready} />
            </label>
            {state === 'sent' && <p className="azu-note" role="status">{t('msg.sent')}</p>}
            {state === 'error' && <p className="azu-note" role="alert">{errText || t('msg.failed')}</p>}
            {ready
                ? <button type="button" className="azu-btn azu-btn-primary" onClick={submit} disabled={state === 'sending' || state === 'sent' || !name.trim() || !msg.trim()}><Icon name="mail" size={15} /> {state === 'sending' ? t('msg.sending') : t('msg.send_short')}</button>
                : <p className="azu-note" dir="auto">{t('msg.signin')}{mail !== '' ? t('msg.alt') : ''}</p>}
        </div>
    </section>;
}

/* One-shot banner after a confirmation-email link signs the student in. */
function ConfirmedBanner() {
    const session = useAuth();
    if (!session?.justConfirmed) return null;
    return <div className="azu-confirmed" dir={readLang() === 'ar' ? 'rtl' : 'ltr'} role="status">
        <Icon name="check" size={16} />
        <span>{pickLang('Your email was confirmed. Welcome to the platform.', ACC_AR.confirmedBanner)}</span>
        <button type="button" className="azu-iconbtn" aria-label={pickLang('Close', ACC_AR.close)} onClick={() => clearJustConfirmed()}><Icon name="close" size={15} /></button>
    </div>;
}

/* A password change signs the visitor in and leaves the reset screen, so its confirmation is
   carried to the signed-in shell and shown on whatever page renders next. */
const PW_CHANGED_KEY = 'azu_pw_changed_v1';
function peekPwChanged(): 'ok' | 'fail' | null {
    try { const v = sessionStorage.getItem(PW_CHANGED_KEY); return v === 'ok' || v === 'fail' ? v : null; } catch { return null; }
}
function clearPwChanged() { try { sessionStorage.removeItem(PW_CHANGED_KEY); } catch { /* private mode */ } }
function PwChangedBanner() {
    const [v, setV] = React.useState<'ok' | 'fail' | null>(() => peekPwChanged());
    React.useEffect(() => {
        if (v) clearPwChanged();
        const on = () => { const x = peekPwChanged(); if (x) { clearPwChanged(); setV(x); } };
        window.addEventListener('azu-pw-changed', on);
        return () => window.removeEventListener('azu-pw-changed', on);
    }, [v]);
    if (!v) return null;
    return <div className="azu-confirmed" dir={readLang() === 'ar' ? 'rtl' : 'ltr'} role="status">
        <Icon name="check" size={16} />
        <span>{v === 'ok'
            ? pickLang('Your password has been changed. Every other device signed in to this account has been signed out.', 'تم تغيير كلمة السر. وقفلنا الجلسات على أي جهاز تاني كان فاتح حسابك.')
            : pickLang('Your password has been changed. We could not sign out the other devices, so sign out there if the old password still works.', 'تم تغيير كلمة السر. بس مش قادرين نقفل الأجهزة التانية، فاعمل خروج منها لو الباسورد القديم لسه شغال.')}</span>
        <button type="button" className="azu-iconbtn" aria-label={pickLang('Close', ACC_AR.close)} onClick={() => setV(null)}><Icon name="close" size={15} /></button>
    </div>;
}


/* Sign-up no longer waits for an email, so the address may still be unproven. This notice
   stays until the code from the confirmation email is accepted, because an unproven address
   is the one thing that can cost a student their password reset later. */
function msgText(k: 'need' | 'sent' | 'failed' | 'rate' | 'wrong' | 'ok', waitMin: number): string {
    if (k === 'need') return pickLang('Solve the verification box and the code goes out on its own.', 'حل صندوق التحقق والكود هيتبعت لوحده.');
    if (k === 'sent') return pickLang('We sent a confirmation code to your email. If it does not arrive, try again in a few minutes.', 'بعتنا كود تأكيد على بريدك. لو مجاش، جرّب تبعته تاني بعد شوية.');
    if (k === 'failed') return pickLang('We could not send the code right now. Try again in a few minutes.', 'مش قادرين نبعت الكود دلوقتي. جرّب تاني بعد شوية.');
    if (k === 'rate') return pickLang(`Too many requests. Try again in ${waitMin} minutes.`, `الطلبات كتير. جرّب تاني بعد ${waitMin} دقيقة.`);
    if (k === 'wrong') return pickLang('That code did not work. Check it, or send a new one.', 'الكود ده مش شغال. راجعه، أو ابعت كود جديد.');
    return pickLang('Your email is confirmed.', 'تم تأكيد بريدك.');
}

function EmailVerifyNotice() {
    const session = useAuth();
    const [open, setOpen] = React.useState(false);
    const [code, setCode] = React.useState('');
    /* The notice keeps a key, not a sentence: the page can switch between Arabic
       and English while it is on screen, and a stored sentence would stay in the
       language it was written in. */
    const [msg, setMsg] = React.useState<'' | 'need' | 'sent' | 'failed' | 'rate' | 'wrong' | 'ok'>('');
    const [waitMin, setWaitMin] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const [capTok, setCapTok] = React.useState('');
    const [capReset, setCapReset] = React.useState(0);
    const [hiddenUntil, setHiddenUntil] = React.useState<number>(() => {
        try { return Number(localStorage.getItem('azu_verify_hide_until') || 0) || 0; } catch { return 0; }
    });
    const hideForAWhile = () => {
        const until = Date.now() + 3 * 24 * 60 * 60 * 1000;
        try { localStorage.setItem('azu_verify_hide_until', String(until)); } catch { /* ignore */ }
        setHiddenUntil(until);
    };
    /* Set when the student asked for a code and the box is still to be solved, so the
       request goes out the moment the token arrives instead of waiting for a second
       click the screen never offered. */
    const wantsSend = React.useRef(false);
    /* Read once: the sentence below belongs to the first screen after signing up. */
    const [justSignedUp] = React.useState(() => {
        try { const v = sessionStorage.getItem('azu_signed_up_v1'); if (v) sessionStorage.removeItem('azu_signed_up_v1'); return !!v; } catch { return false; }
    });

    const doSend = React.useCallback(async (token: string) => {
        setBusy(true); setMsg('');
        try {
            await sendVerifyCode(token);
            setOpen(true);
            /* A captcha token is good for one request: the next send needs a new one. */
            setCapTok(''); setCapReset(n => n + 1);
            setMsg('sent');
        } catch (ex) {
            setOpen(true);
            setCapTok(''); setCapReset(n => n + 1);
            const wait = Number((ex as Error & { wait?: number })?.wait || 0);
            if (wait > 0) { setWaitMin(Math.max(1, Math.ceil(wait / 60))); setMsg('rate'); } else setMsg('failed');
        } finally { setBusy(false); }
    }, []);
    /* Stable identity: the captcha box re-runs its setup whenever this callback
       changes, and a new one on every render would wipe the token as soon as it
       arrived. */
    const onCapToken = React.useCallback((t: string) => {
        setCapTok(t);
        if (t && wantsSend.current) { wantsSend.current = false; void doSend(t); }
    }, [doSend]);

    /* حسابات الإشراف مش بتتنبّه: بريدها بيتدار من اللوحة، والشريط كان بياخد مساحة في كل صفحة. */
    if (!session || session.user.emailVerified !== false) return null;
    if (session.user.role !== 'student' || session.user.supervisor) return null;
    /* الطالب يقدر يخفي الشريط، ويرجع تاني بعد تلات أيام مش في كل صفحة. */
    if (hiddenUntil > Date.now()) return null;

    const askSend = () => {
        if (captchaOn() && !capTok) {
            setOpen(true);
            wantsSend.current = true;
            setMsg('need');
            return;
        }
        void doSend(capTok);
    };
    const confirm = async () => {
        setBusy(true); setMsg('');
        try {
            await verifyEmailCode(code.trim());
            setMsg('ok');
        } catch {
            setMsg('wrong');
        } finally { setBusy(false); }
    };

    return <div className="azu-confirmed azu-verify" dir={readLang() === 'ar' ? 'rtl' : 'ltr'} role="status">
        <Icon name="mail" size={16} />
        <span className="azu-verify-body">
            {justSignedUp && <span style={{ display: 'block' }}>{pickLang('Your account is ready. We sent a confirmation email — if it does not arrive, try sending it again in a few minutes.', 'اتعمل حسابك. بعتنا رسالة تأكيد على بريدك — لو مجتش، جرّب تبعتها تاني بعد شوية.')}</span>}
            {pickLang('Your email is not confirmed yet. Confirm it so you can reset your password if you ever forget it.', 'بريدك لسه مش متأكد. أكده عشان تقدر تستعيد كلمة السر لو نسيتها.')}
            {open && !capTok && <span className="azu-captcha"><CaptchaBox onToken={onCapToken} resetKey={capReset} /></span>}
            {open && <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" style={{ marginInlineStart: 8, width: 110 }} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="000000" />}
            {msg && <span className="azu-note" style={{ display: 'block', marginTop: 4 }}>{msgText(msg, waitMin)}</span>}
        </span>
        <span className="azu-verify-actions">
            <button type="button" className="azu-btn" disabled={busy} onClick={askSend}>{open ? pickLang('Send a new code', 'ابعت كود جديد') : pickLang('Send code', 'ابعت الكود')}</button>
            {open && <button type="button" className="azu-btn azu-btn-primary" disabled={busy || code.trim().length < 4} onClick={confirm}>{pickLang('Confirm', 'تأكيد')}</button>}
            <button type="button" className="azu-btn azu-btn-outline" onClick={hideForAWhile} title={pickLang('Hide this for three days', 'إخفاء الشريط تلات أيام')} aria-label={pickLang('Hide this notice for three days', 'إخفاء الشريط تلات أيام')}>{pickLang('Hide', 'إخفاء')}</button>
        </span>
    </div>;
}

/* Each page gets its own tab title, taken from the page's h1 (R6). */
const SITE_TITLE = 'AZU Science';
function useRouteTitle() {
    React.useEffect(() => {
        let t: number | undefined;
        const apply = () => {
            window.clearTimeout(t);
            t = window.setTimeout(() => {
                const h = document.querySelector('main h1, h1');
                const txt = h && (h.textContent || '').replace(/\s+/g, ' ').trim();
                if (document.title.includes('·') && /^\d/.test(document.title)) return; // Planner timer owns the title
                document.title = txt && txt !== SITE_TITLE ? `${txt} | ${SITE_TITLE}` : `${SITE_TITLE} | Student platform for the Faculty of Science, Al-Azhar University`;
            }, 120);
        };
        apply();
        window.addEventListener('hashchange', apply);
        window.addEventListener('popstate', apply);
        const mo = new MutationObserver(apply);
        mo.observe(document.body, { childList: true, subtree: true });
        return () => { window.clearTimeout(t); window.removeEventListener('hashchange', apply); window.removeEventListener('popstate', apply); mo.disconnect(); };
    }, []);
}

/* ---------- App ---------- */

function MemberApp() {
    useLang();
    useRouteTitle();
    /* Academic catalog loads only on the pages that show courses (study, course, tools, admin),
       not on every member page: those pages call useAcad() themselves. */
    const lang = useLang();
    const site = useSite();
    const newsV = newsView(useLiveNews(), STATIC_NEWS, newsSeeded(site, lang));
    const NEWS = newsV.items;
    const academicRoutes = FACULTIES.flatMap(f => [
        <Route key={`${f.id}`} path={`/academic/${f.id}`} element={<FacultyPage faculty={f} />} />,
        <Route key={`${f.id}-basic`} path={`/academic/${f.id}/basic`} element={<BasicDepartments faculty={f} />} />,
        <Route key={`${f.id}-special`} path={`/academic/${f.id}/special`} element={<SpecialPrograms faculty={f} />} />,
        ...programsFor(f.id).map(p => <Route key={`${f.id}-special-${p.id}`} path={`/academic/${f.id}/special/${p.id}`} element={<ProgramGate faculty={f} program={p} />} />),
        ...deptsFor(f.id).flatMap(d => [
            <Route key={`${f.id}-${d.id}`} path={`/academic/${f.id}/basic/${d.id}`} element={<DepartmentPage faculty={f} dept={d} />} />,
            <Route key={`${f.id}-${d.id}-map`} path={`/academic/${f.id}/basic/${d.id}/map`} element={<DeptMapPage faculty={f} dept={d} />} />,
            ...[1, 2, 3, 4].flatMap(y => {
                const tracks = bylawTracks(f.id, d.id, y);
                if (tracks.length > 1) {
                    return [
                        <Route key={`${f.id}-${d.id}-${y}`} path={`/academic/${f.id}/basic/${d.id}/year/${y}`} element={<YearPage faculty={f} dept={d} year={y} />} />,
                        ...tracks.flatMap((_, ti) => [
                            <Route key={`${f.id}-${d.id}-${y}-tr${ti}`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/track/${ti}`} element={<TrackTermsPage faculty={f} dept={d} year={y} ti={ti} />} />,
                            ...[1, 2].flatMap(t => [
                                <Route key={`${f.id}-${d.id}-${y}-tr${ti}-t${t}`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/track/${ti}/term/${t}`} element={<TermPage faculty={f} dept={d} year={y} term={t} ti={ti} />} />,
                                <Route key={`${f.id}-${d.id}-${y}-tr${ti}-t${t}-c`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/track/${ti}/term/${t}/course/*`} element={<CoursePage faculty={f} dept={d} year={y} term={t} ti={ti} />} />,
                            ]),
                        ]),
                        /* لينك مكتوب بالإيد زي /year/2/term/1 كان بيروح 404 لما السنة ليها أكتر من شعبة،
                           مع إن المسار المنطقي ليه هو اختيار الشعبة الأول. TermPage بيعرض شاشة
                           اختيار الشعبة لوحده لما مفيش ti، فبنregister المسار بدل ما يضيع. */
                        ...[1, 2].map(t => <Route key={`${f.id}-${d.id}-${y}-t${t}-pick`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/term/${t}`} element={<TermPage faculty={f} dept={d} year={y} term={t} />} />),
                    ];
                }
                return [
                    <Route key={`${f.id}-${d.id}-${y}`} path={`/academic/${f.id}/basic/${d.id}/year/${y}`} element={<YearPage faculty={f} dept={d} year={y} />} />,
                    ...[1, 2].flatMap(t => [
                        <Route key={`${f.id}-${d.id}-${y}-t${t}`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/term/${t}`} element={<TermPage faculty={f} dept={d} year={y} term={t} />} />,
                        <Route key={`${f.id}-${d.id}-${y}-t${t}-c`} path={`/academic/${f.id}/basic/${d.id}/year/${y}/term/${t}/course/*`} element={<CoursePage faculty={f} dept={d} year={y} term={t} />} />,
                    ]),
                ];
            }),
        ]),
    ]);

    return <FileCard>
        <div className="azu-page">
            <ScrollToTop />
            <TopBar />
            <ConfirmedBanner />
            <PwChangedBanner />
            <EmailVerifyNotice />
            <TrackNotice />
            <MfaGate />
            <div className="azu-route">
            <ChunkBoundary><React.Suspense fallback={<div className="azu-route-wait" aria-busy="true" />}>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/academic" element={<AcademicEntry />} />
                {academicRoutes}
                <Route path="/tools" element={<ToolsHub />} />
                <Route path="/tools/calculator" element={<Calculator />} />
                <Route path="/tools/grapher" element={<GrapherPage />} />
                <Route path="/tools/lab-report" element={<LabReportPage />} />
                <Route path="/tools/schedule" element={<ScheduleTool />} />
                <Route path="/tools/lab" element={<SectionGate k="lab"><LabPage /></SectionGate>} />
                <Route path="/tools/sky" element={<SkyTool />} />
                <Route path="/tools/microscope" element={<MicroscopeTool />} />
                <Route path="/tools/blood-count" element={<HaemoTool />} />
                <Route path="/tools/dictionary" element={<DictionaryPage />} />
                <Route path="/tools/periodic" element={<PeriodicTablePage />} />
                <Route path="/tools/models" element={<Models3DPage />} />
                <Route path="/tools/planner" element={<PlannerPage />} />
                {STUDY_ENABLED && <Route path="/tools/study" element={<StudyHelperPage />} />}
                <Route path="/tools/deck" element={<DeckMakerPage />} />
                <Route path="/tools/software" element={<SoftwareHub />} />
                <Route path="/tools/roadmap" element={<RoadmapPage />} />
                <Route path="/tools/portfolio" element={<PortfolioPage />} />
                <Route path="/tools/portfolio/cv" element={<CvPage />} />
                <Route path="/tools/recommendations" element={<RecommendationsPage />} />
                <Route path="/tools/journey" element={<JourneyPage />} />
                {SOFTWARE.map(s => <Route key={s.id} path={`/tools/software/${s.id}`} element={<SoftwarePage soft={s} />} />)}
                <Route path="/research" element={<ResearchHub />} />
                <Route path="/research/academy" element={<ResearchAcademy />} />
                <Route path="/research/resources" element={<ResearchLibrary />} />
                <Route path="/research/tools" element={<ResearchTools />} />
                <Route path="/research/journals" element={<ResearchJournals />} />
                {/* راوت واحد بالمعرّف: بيانات البحث بتتحمّل مع صفحته بس، مش مع الرئيسية. */}
                <Route path="/research/discipline/:id" element={<ResearchDisciplineById />} />
                <Route path="/scholarships" element={<ScholarshipsHub />} />
                <Route path="/scholarships/:id" element={<ScholarshipSectionById />} />
                <Route path="/opportunities" element={<SectionGate k="opportunities"><OpportunitiesPage /></SectionGate>} />
                <Route path="/news" element={<SignedInGate><section className="azu-section azu-flow">
                    <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.news') }]} />
                    <div className="azu-kicker">{t('home.news_kicker')}</div>
                    <h1 className="azu-title">{t('home.news_title')}</h1>
                    {newsV.state === 'empty' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('No news has been published yet. Official platform announcements will appear here as soon as they are posted.', 'مفيش أخبار منشورة لسه. إعلانات المنصة الرسمية هتظهر هنا أول ما تتنشر.')}</p></div>}
                    {newsV.state === 'error' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('The news could not be loaded right now. Reload the page to try again.', 'مش قادرين نجيب الأخبار دلوقتي. أعد تحميل الصفحة وجرب تاني.')}</p></div>}
                    <Reveal stagger className="azu-news-grid">
                        {NEWS.map(n => <article key={n.title} className="azu-news-card">
                            {n.image ? <img className="azu-news-img" src={n.image} alt={pickLang(n.imageAlt || '', n.imageAltAr)} loading="lazy" /> : <PhotoSlot label={t('home.news_photo')} ratio="16 / 9" />}
                            <div className="azu-news-body">
                                <div className="azu-news-meta"><span className="azu-chip">{pickLang(chipLabel(n.chip), n.chipAr)}</span><span className="azu-news-date" dir="auto">{pickLang(n.date, n.dateAr)}</span></div>
                                <div className="azu-news-title" dir="auto">{pickLang(n.title, n.titleAr)}</div>
                        {n.subtitle && <div className="azu-news-sub" lang="ar" dir="rtl">{n.subtitle}</div>}
                                <p className="azu-news-text" dir="auto">{pickLang(n.text, n.textAr)}</p>
                                {n.points && <ul className="azu-ticks azu-news-points" dir="auto">{pickList(n.points, n.pointsAr).map(x => <li key={x}>{x}</li>)}</ul>}
                                {n.source && <a className="azu-news-more" href={n.source.href} target="_blank" rel="noopener noreferrer" dir="auto">{pickLang(n.source.label, n.sourceAr)} <Icon name="arrow" size={14} /></a>}
                            </div>
                        </article>)}
                    </Reveal>
                    
                </section></SignedInGate>} />
                <Route path="/experiences" element={<SectionGate k="experiences"><ExperiencesPage /></SectionGate>} />
                <Route path="/community" element={<SectionGate k="community"><CommunityPage /></SectionGate>} />
                <Route path="/activities" element={<SectionGate k="activities"><ActivitiesPage /></SectionGate>} />
                <Route path="/alumni" element={<SectionGate k="alumni"><AlumniPage /></SectionGate>} />
                <Route path="/about" element={<section className="azu-section azu-flow">
                    <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.about') }]} />
                    <div className="azu-kicker">{t('about.kicker')}</div>
                    <h2 className="azu-title">{t('about.title')}</h2>
                    <p className="azu-intro">{t('about.intro')}</p>
                    <figure className="azu-about-photo">
                        <img src={aboutPhoto} alt={t('about.photo_alt')} loading="lazy" />
                        <figcaption dir="auto">
                            <div className="azu-about-founders">{t('about.founder')}</div>
                            <div className="azu-about-names">{t('about.founder_name')}<br /><span dir="auto">{pickLang('Department of Physics and Mathematics', 'قسم الفيزياء والرياضيات')}</span></div>
                            <FounderSocial />
                            <AboutHeart />
                        </figcaption>
                    </figure>
                    <p className="azu-intro azu-about-blurb" dir="auto">{t('about.blurb')}</p>
                    <AboutComments />
                </section>} />
                <Route path="/signin" element={<AuthPage />} />
                <Route path="/account" element={<AuthPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/contact" element={<MessagePage kind="contact" />} />
                <Route path="/report" element={<MessagePage kind="report" />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/activity" element={<ActivityPage />} />
                <Route path="/tools/cite" element={<CitePage />} />
                <Route path="/suggestions" element={<SuggestionsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/year-status" element={<YearStatusPage />} />
                <Route path="*" element={<SimplePage kicker="404" title={t('p404.title')} icon="search"><p>{t('p404.text')}</p><p><Link to="/" className="azu-btn azu-btn-outline">{t('p404.back')}</Link></p></SimplePage>} />
            </Routes>
            </React.Suspense></ChunkBoundary>
            </div>
            <Footer />
            <AgentChat />
        </div>
    </FileCard>;
}

/* Every route change starts at the top of the page. Without this the previous
   page's scroll offset carries over, so opening a page from a scrolled position
   lands the user in the footer with an empty screen above. */
function ScrollToTop() {
    const { pathname } = useLocation();
    React.useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return null;
}

/* ---------- No guests ---------- */

function GuestApp() {
    useLang();
    useRouteTitle();
    const guestHeaderRef = React.useRef<HTMLElement | null>(null);
    useHeaderStagger(guestHeaderRef);
    return <FileCard>
        <div className="azu-page">
            <ScrollToTop />
            <header className="azu-topbar" ref={guestHeaderRef}>
                <Link to="/" className="azu-brand">
                    <img src={logo128} srcSet={`${logo64} 64w, ${logo128} 128w, ${logo256} 256w`} sizes="(max-width: 640px) 38px, 46px" alt="AZU Science logo" className="azu-brand-logo" width={46} height={46} />
                    <span className="azu-brand-text">
                        <span className="azu-brand-name">AZU Science</span>
                        <span className="azu-brand-sub">{t('header.brand_sub')}</span>
                    </span>
                </Link>
                <nav className="azu-nav" aria-label={t('nav.main')}>
                    <Link to="/contact" style={{ '--i': 0 } as React.CSSProperties}>{t('nav.contact')}</Link>
                    <Link to="/report" style={{ '--i': 1 } as React.CSSProperties}>{t('nav.report')}</Link>
                </nav>
                <ThemeSwitch />
                <LangSwitch />
            </header>
            <div className="azu-route">
            <ChunkBoundary><React.Suspense fallback={<div className="azu-route-wait" aria-busy="true" />}>
            <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/signin" element={<Welcome />} />
                <Route path="/contact" element={<MessagePage kind="contact" />} />
                <Route path="/report" element={<MessagePage kind="report" />} />
                {/* صفحتان قانونيتان لازم يتقروا قبل إنشاء الحساب، فمسموح للزائر يشوفهم */}
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </React.Suspense></ChunkBoundary>
            </div>
            <footer className="azu-footer"><div className="azu-footer-bar"><RightsLine /><span><Link to="/contact">{t('nav.contact')}</Link> · <Link to="/report">{t('nav.report')}</Link> · <Link to="/notes">{pickLang('Notes', 'ملاحظات')}</Link> · <Link to="/privacy">{pickLang('Privacy', 'الخصوصية')}</Link> · <Link to="/terms">{pickLang('Terms', 'الشروط')}</Link></span></div></footer>
        </div>
    </FileCard>;
}

export function App() {
    const session = useAuth();
    /* الشريط بره الشلّين: لما الجلسة تنتهي التطبيق بيرجّع للواجهة العامة،
       ولو الشريط جوه شل العضو كان هيختفي في نفس اللحظة اللي محتاجينه فيها. */
    if (!session) return <><SessionExpired /><GuestApp /></>;
    if (session.user.status === 'suspended') return <FileCard><div className="azu-page"><Suspended /></div></FileCard>;
    /* Only students are held at the data gate: an admin, or a supervisor (an account with
       an admin grant), keeps working even if its own profile has no faculty. */
    if (session.user.role !== 'admin' && !session.user.supervisor && !profileComplete(session.user)) return <FileCard><div className="azu-page"><CompleteProfile /></div></FileCard>;
    return <><SessionExpired /><MemberApp /></>;
}
