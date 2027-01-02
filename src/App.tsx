const Calculator = lazyChunk(() => import('./Calculator').then(m => ({ default: m.Calculator })));
const SoftwareHub = lazyChunk(() => import('./SoftwarePages').then(m => ({ default: m.SoftwareHub })));
const SoftwarePage = lazyChunk(() => import('./SoftwarePages').then(m => ({ default: m.SoftwarePage })));
const FaqPage = lazyChunk(() => import('./FaqPage').then(m => ({ default: m.FaqPage })));
const CitePage = lazyChunk(() => import('./CitePage').then(m => ({ default: m.CitePage })));
import './style.css';
import { ScrollToTop, useRouteTitle } from './ShellShared';
import React from 'react';
import { FileCard, Link, NavLink, Navigate, Route, Routes, useLocation } from '@app/router';
import { useTrackViews } from './usage';
import { STATIC_NEWS } from './newsStatic';
import heroPhoto from './photos/hero-building.webp';
import { NewsItem, useLiveNews, mergeNews, newsView } from './news';
import logo64 from './photos/azu-logo-64.webp';
import logo128 from './photos/azu-logo-128.webp';
import logo256 from './photos/azu-logo-256.webp';
import aboutPhoto from './photos/founder-mustafa.jpg';
import photoBoysCairo from './photos/faculty-boys-cairo.webp';
import photoGirlsCairo from './photos/faculty-girls-cairo.webp';
import photoBoysAssiut from './photos/faculty-boys-assiut.webp';
import photoGirlsAssiut from './photos/faculty-girls-assiut.webp';
/* ٣٠ ديسمبر ٣:٢٣: نسخة عريضة مقصوصة على اليافطة للكارت الأفقي في صفحة الكلية
   (٢.١:١، اللافتة هي أهم حاجة في الكادر). كروت القايمة لسه على ٣:٢. */
import wideBoysCairo from './photos/faculty-boys-cairo-wide.webp';
import wideGirlsCairo from './photos/faculty-girls-cairo-wide.webp';
import wideBoysAssiut from './photos/faculty-boys-assiut-wide.webp';
import wideGirlsAssiut from './photos/faculty-girls-assiut-wide.webp';

/* ٣٠ ديسمبر: صورة لكل كلية على كارت الكلية (صور مصطفى، مضغوطة webp ٨٠٠×٥٣٣). */
const FACULTY_PHOTO: Record<string, string> = {
    'boys-cairo': photoBoysCairo, 'girls-cairo': photoGirlsCairo,
    'boys-assiut': photoBoysAssiut, 'girls-assiut': photoGirlsAssiut,
};
/* ٣٠ ديسمبر: سطر الأقسام والبرامج تحت كل كلية — قيمة لكل كلية، مش سطر واحد للأربعة. */
const FACULTY_FACTS: Record<string, string> = {
    'boys-cairo': 'acad.fac_facts_boys_cairo',
    'girls-cairo': 'acad.fac_facts_girls_cairo',
    'boys-assiut': 'acad.fac_facts_boys_assiut',
    'girls-assiut': 'acad.fac_facts_girls_assiut',
};
const FACULTY_PHOTO_WIDE: Record<string, string> = {
    'boys-cairo': wideBoysCairo, 'girls-cairo': wideGirlsCairo,
    'boys-assiut': wideBoysAssiut, 'girls-assiut': wideGirlsAssiut,
};

/* كارت الكلية: صورة المبنى والاسم على نفس الكارت، بينهم حز شفاف بيدوّب الصورة
   في خلفية الكارت. */
function FacultyCard({ faculty, className = '' }: { faculty: Faculty; className?: string }) {
    useLang();
    const wide = className.includes('azu-faculty-card-hero');
    return <Link to={`/academic/${faculty.id}`} className={`azu-faculty-card ${className}`}>
        <span className="azu-faculty-photo">
            <img src={wide ? FACULTY_PHOTO_WIDE[faculty.id] : FACULTY_PHOTO[faculty.id]} alt="" width={wide ? 1200 : 800} height={wide ? 571 : 533} loading="lazy" decoding="async" />
        </span>
        <span className="azu-faculty-icon"><Icon name="cap" size={26} /></span>
        {/* ٣٠ ديسمبر: في الإنجليزي كان بيطلع السطر الصغير بس والكارت يبان فاضي —
            الاسم الكبير بقى في الوضعين، والسطر الصغير بيقابله باللغة التانية. */}
        <span className="azu-faculty-ar" dir="auto">{readLang() === 'ar'
            ? `كلية العلوم — ${faculty.ar.split(' ')[1]}`
            : `${faculty.en} — ${cityLabel(faculty.city)}`}</span>
        <span className="azu-faculty-en">{pickLang(faculty.ar, faculty.en)}</span>
        {/* ٣٠ ديسمبر: في الإنجليزي الاسم الكبير أصلاً فيه المدينة، فكانت بتطلع مرتين.
            السطر الملوّن بيفضل في العربي بس. */}
        {readLang() === 'ar' && <span className="azu-faculty-city">{cityLabel(faculty.city)}</span>}
        <span className="azu-faculty-facts">{t(FACULTY_FACTS[faculty.id])}</span>
        <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
    </Link>;
}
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

import { DEPARTMENTS, PROGRAMS, programsFor, COMPARE_PROGRAMS, SOFTWARE, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { useAcad, staticCatalogPilot } from './acadStore';
import { acadLine } from './acadLine';
import { normAr } from './search';
import { bylawTracksFor, COURSE_FILES } from './bylaw';
import type { BylawTrack, BylawCourse } from './bylaw';
import { AgentChat, AGENT_OPEN_EVENT } from './AgentChat';
import { rpc, call } from './api';
/* الشاشات التقيلة بتتحمّل عند فتحها بس، مش مع أول صفحة: لوحة الإدارة وصفحات
   الدخول والقانونية وصانع العرض. أسماء التصدير زي ما هي، فالاستخدام تحت مش اتغير. */
const PrivacyPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.TermsPage })));
const AuthPage = lazyChunk(() => import('./AuthPage').then(m => ({ default: m.AuthPage })));
const AdminPage = lazyChunk(() => import('./AdminPage').then(m => ({ default: m.AdminPage })));
const AdminNotifsPage = lazyChunk(() => import('./AdminBell').then(m => ({ default: m.AdminNotifsPage })));
import { MfaGate } from './MfaGate';
const ScheduleTool = lazyChunk(() => import('./ScheduleTool').then(m => ({ default: m.ScheduleTool })));
const CoursePanel = lazyChunk(() => import('./CoursePanel').then(m => ({ default: m.CoursePanel })));
const MyPlanPage = lazyChunk(() => import('./MyPlan').then(m => ({ default: m.MyPlanPage })));
const DeckMakerPage = lazyChunk(() => import('./DeckMaker').then(m => ({ default: m.DeckMakerPage })));
const LabPage = lazyChunk(() => import('./Lab').then(m => ({ default: m.LabPage })));
const DictionaryPage = lazyChunk(() => import('./Dictionary').then(m => ({ default: m.DictionaryPage })));
const TermReviewPage = lazyChunk(() => import('./TermReview').then(m => ({ default: m.TermReviewPage })));
const TermBoardPage = lazyChunk(() => import('./TermReview').then(m => ({ default: m.TermBoardPage })));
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
/* ٣١ ديسمبر: اللجنة لوحدها، والنشاط لوحده — الضغط بيتنقل لصفحة مش بيفتح سطر. */
const CommitteeActivitiesPage = lazyChunk(() => import('./NewTabs').then(m => ({ default: m.CommitteeActivitiesPage })));
const ActivityDetailPage = lazyChunk(() => import('./NewTabs').then(m => ({ default: m.ActivityDetailPage })));
const AlumniPage = lazyChunk(() => import('./NewTabs').then(m => ({ default: m.AlumniPage })));
import { useSite, siteText, switchOn, progCfg, newsSeeded } from './siteStore';
import { t, useLang, readLang } from './i18n';
import { LangSwitch } from './LangSwitch';
import { lazyChunk, ChunkBoundary } from './chunk';
import { cityLabel, pickLang, pickList, hoursLabel, langLabel } from './labels';

/* English and Arabic names for the software fields, and the Arabic for each grade band. */
import { PROGRAM_AR } from './programAr';
import { clearJustConfirmed, useAuth, getAuth, SUPA_URL, SUPA_KEY, WORKER_BASE, sendVerifyCode, verifyEmailCode } from './auth';
import { CaptchaBox, LazyCaptcha, captchaOn } from './captcha';
import { Reveal, Crumb, onVp, inView, vp } from './ui';
const ExperiencesPage = lazyChunk(() => import('./Experiences').then(m => ({ default: m.ExperiencesPage })));
const SuggestionsPage = lazyChunk(() => import('./Suggestions').then(m => ({ default: m.SuggestionsPage })));
const NotificationsPage = lazyChunk(() => import('./Notifications').then(m => ({ default: m.NotificationsPage })));
import { HeaderBell } from './AdminBell';
import { TOOLS, STUDY_TOOL } from './tools';
const OpportunitiesPage = lazyChunk(() => import('./Opportunities').then(m => ({ default: m.OpportunitiesPage })));
const ResearchHub = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchHub })));
const ResearchAcademy = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchAcademy })));
const ResearchLibrary = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchLibrary })));
const ResearchTools = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchTools })));
const SkyTool = lazyChunk(() => import('./sky/Sky').then(m => ({ default: m.SkyTool })));
const MicroscopeTool = lazyChunk(() => import('./sky/Microscope').then(m => ({ default: m.MicroscopeTool })));
const HaemoTool = lazyChunk(() => import('./sky/Haemo').then(m => ({ default: m.HaemoTool })));
const HaemoSavedPage = lazyChunk(() => import('./sky/HaemoSaved').then(m => ({ default: m.HaemoSaved })));
const ResearchJournals = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchJournals })));
const ResearchDisciplineById = lazyChunk(() => import('./Research').then(m => ({ default: m.ResearchDisciplineById })));
const ScholarshipsHub = lazyChunk(() => import('./Scholarships').then(m => ({ default: m.ScholarshipsHub })));
const ScholarshipSectionById = lazyChunk(() => import('./Scholarships').then(m => ({ default: m.ScholarshipSectionById })));
import { ACC_AR } from './ar3';
import { useScholarships } from './schStore';
const WORKER_URL = WORKER_BASE;
const PeriodicTablePage = lazyChunk(() => import('./PeriodicTable').then(m => ({ default: m.PeriodicTablePage })));
const Models3DPage = lazyChunk(() => import('./Models3D').then(m => ({ default: m.Models3DPage })));
const GrapherPage = lazyChunk(() => import('./Grapher').then(m => ({ default: m.GrapherPage })));
const LabReportPage = lazyChunk(() => import('./LabReport').then(m => ({ default: m.LabReportPage })));
const PlannerPage = lazyChunk(() => import('./Planner').then(m => ({ default: m.PlannerPage })));
import { STUDY_ENABLED } from './studyEnabled';
const StudyHelperPage = lazyChunk(() => import('./StudyHelper').then(m => ({ default: m.StudyHelperPage })));
const MessagePage = lazyChunk(() => import('./MessagePage').then(m => ({ default: m.MessagePage })));
/* fileUrl لازم تتستورد: زر «تحميل المقرر للأوفلاين» بينداها، وكانت غير معرّفة هنا
   فكان بيرمي ReferenceError أول ما الطالب يضغطه. */
import { openFileTab, fileUrl, FILE_KINDS, fmtSize, courseLabel, chipLabel } from './admin';
import { saveFile, removeFile, listOffline, clearAll, offlineUrl, isSaved, savedBytes, supportsOffline } from './offline';
import { ItemViewer, VIEWABLE, ViewItem } from './ItemViewer';
import { loadSubject, type Term as DictTerm } from './dictData';
import { courseAreas, pickCourseTerms } from './dictCourses';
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
            /* An outage is not an empty list: rows stays null so the block shows the
               error instead of "no files", which reads as "the content was removed". */
            .catch(() => { if (on) { setRows(null); setErr(t('files.load_err')); } });
        return () => { on = false; };
    }, [faculty, track]);

    const open = async (id: number) => {
        setErr(''); setNeedSignIn(false);
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { await openFileTab(id); }
        catch (ex) { setErr(humanErr(ex, t('files.open_err'))); }
    };

    const kindLabel = (id: string) => { const k = FILE_KINDS.find((x) => x.id === id); return k ? pickLang(k.en, k.ar) : id; };
    return <div className="azu-block" dir="auto">
        <div className="azu-minihead">{t('files.heading')}: {ar}</div>
        {rows === null && !err && <p className="azu-admin-note">{t('files.loading')}</p>}
        {rows !== null && rows.length === 0 && <p className="azu-admin-note">{t('files.empty')}</p>}
        {rows !== null && rows.length > 0 && <div>
            {rows.map((f) => <div key={f.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{f.title}</span>
                    <span className="azu-admin-row-meta">{kindLabel(f.kind)} · {f.course_code} · {YEAR_NAMES[f.year] || f.year} · {fmtSize(f.size_bytes)}</span>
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
    /* Read from the router, not window.location: with hash routing the query lives
       inside the hash, so window.location.search was empty and ?menu / ?search did
       nothing on the URLs the site actually serves. */
    const loc = useLocation();
    const qs = React.useMemo(() => new URLSearchParams(loc.search), [loc.search]);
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

function RightsLine() { return <span>{siteText(useSite(), 'footer.rights')}</span>; }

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
    const auth = useAuth();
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
        {/* شريط «مقرراتي / مقررات دفعتي» تحت الهيدر اتشال بطلب مصطفى (٢٠ ديسمبر):
            كان بيتكرر فوق وتحت، وزر «مقرراتي» جوه كارت الترحيب بيكفي. */}
        <section className="azu-hero">
            <div className="azu-hero-bg" ref={bgRef} style={{ backgroundImage: `url(${heroPhoto})` }} aria-hidden="true" />
            <div className="azu-hero-inner">
                <div className="azu-eyebrow">{t('home.eyebrow')}</div>
                <h1 className="azu-hero-title">AZU <span>Science</span></h1>
                <div className="azu-hero-sub">{t('home.sub')}</div>
                <p className="azu-hero-text">{t('home.text')}</p>
                <div className="azu-hero-actions">
                    <Link to="/academic" className="azu-btn azu-btn-primary">{t('home.explore')} <Icon name="arrow" size={16} /></Link>
                    {auth?.user
                        ? <Link to="/account" className="azu-btn azu-btn-ghost">{t('header.account')}</Link>
                        : <Link to="/signin" className="azu-btn azu-btn-ghost">{t('home.login')}</Link>}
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
            {FACULTIES.map(f => <FacultyCard key={f.id} faculty={f} />)}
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
        <h1 className="sr-only"><bdi dir="auto">{pickLang(`${faculty.en} — ${cityLabel(faculty.city)}`, `علوم ${faculty.ar.split(' ')[1]} — ${cityLabel(faculty.city)}`)}</bdi></h1>
        <FacultyCard faculty={faculty} className="azu-faculty-card-hero" />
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
            : <>{pickLang('This department is not available right now.', 'القسم ده مش متاح دلوقتي.')} <Link to="/">{pickLang('Go back to the home page', 'ارجع للصفحة الرئيسية')}</Link> {pickLang('or try again later.', 'أو جرّب تاني بعدين.')}</>}</p>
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
            <h3 className="azu-subtitle" dir="auto">{pickLang('Not sure what to choose? Compare the programming and software specializations', 'مش عارف تختار إيه؟ قارن بين تخصصات البرمجة والبرمجيات')}</h3>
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
                                {c[0].trim() && <span className="azu-coursebtn-code">{c[0]}</span>} <span>{c[1]}</span>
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
        <h1 className="azu-title">{pickLang('Page not found.', 'الصفحة مش موجودة.')}</h1>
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
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)}</div>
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
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)}</div>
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
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)}</div>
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
    return <TermCourses faculty={faculty} dept={dept} year={year} term={term} ti={ti} tracks={tracks} track={track} courses={courses} base={base} />;
}

/* كل hooks الترم (البحث وحالته) في مكوّن منفصل: قبل كده كانت بتتنادى بعد شرطين
   خروج مبكرين، وده مخالف لقواعد hooks — لو الشرط اتغيّر بين رسمتين، ترتيب
   الـhooks بيتغيّر والصفحة بتقع. المكوّن ده بيتركّب بس بعد ما الشرطين يعدّوا،
   فالسلوك زي ما هو بالحرف. */
function TermCourses({ faculty, dept, year, term, ti, tracks, track, courses, base }: {
    faculty: Faculty; dept: Dept; year: number; term: number; ti?: number;
    tracks: BylawTrack[]; track: BylawTrack; courses: BylawCourse[]; base: string;
}) {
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
            ? <div className="azu-empty"><Icon name="books" size={30} /><p>{pickLang('Coming soon. The courses of this track have not been documented yet.', 'قريبًا. مقررات الشعبة دي لسه ماتوثقتش.')}</p></div>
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
                            const code = c[0].trim();
                            return <Link key={ci} to={`${base}/${term}/course/${ci}`} className="azu-coursebtn" dir="rtl">
                                <span className="azu-coursebtn-name" dir="auto">{c[1]}</span>
                                {code && <span className="azu-coursebtn-code" dir="auto">{code}</span>}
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
        /* A different course starts empty: keeping the previous rows showed one
           course's files under another course's title until the answer arrived. */
        setRows([]); setMsg('');
        const q = `${SUPA_URL}/rest/v1/files?select=id,title,kind,size_bytes,ext,sort_order&faculty=eq.${faculty}&department=eq.${dept}&year=eq.${year}&course_code=eq.${encodeURIComponent(label)}&status=eq.live&order=sort_order.asc,id.asc&limit=100`;
        fetch(`${WORKER_URL}/files-list?faculty=${encodeURIComponent(faculty)}&dept=${encodeURIComponent(dept)}&year=${year}&course=${encodeURIComponent(label)}`).then(r => { if (!r.ok) throw new Error('x'); return r; }).catch(() => fetch(q, { headers: { apikey: SUPA_KEY } })).then(r => r.ok ? r.json() : Promise.reject(new Error('x'))).then(d => { if (on) setRows(Array.isArray(d) ? d : []); }).catch(() => { if (on) setMsg(t('files.load_err')); }).finally(() => { if (on) setLoading(false); });
        return () => { on = false; };
    }, [faculty, dept, year, label]);
    const open = async (id: number) => {
        setMsg(''); setNeedSignIn(false);
        /* ٢٩ ديسمبر (الأوفلاين): لو مفيش نت والملف محفوظ على الجهاز، بيفتح من الكاش. */
        if (!navigator.onLine) {
            const local = await offlineUrl(id);
            if (local) { window.open(local, '_blank', 'noopener'); return; }
            setMsg(pickLang('You are offline and this file is not saved on this device.', 'مفيش نت والملف ده مش محفوظ على الجهاز.'));
            return;
        }
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { await openFileTab(id); } catch (ex) {
            const local = await offlineUrl(id);
            if (local) { window.open(local, '_blank', 'noopener'); return; }
            setMsg(humanErr(ex, t('files.open_err')));
        }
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
    return <CourseView faculty={faculty} dept={dept} year={year} term={term} trackIdx={trackIdx} track={track} tracks={tracks} base={base} ci={ci} course={course} />;
}

/* نفس السبب: كل hooks صفحة المقرر (الملفات الحية، الفئات، التحميل للأوفلاين،
   مصطلحات المقرر) كانت بعد `if (!course) return`، فترتيب الـhooks كان بيتغيّر
   لحظة ما المقرر يبقى موجود أو لأ. المكوّن ده بيتركّب بعد الشرط بس. */
function CourseView({ faculty, dept, year, term, trackIdx, track, tracks, base, ci, course }: {
    faculty: Faculty; dept: Dept; year: number; term: number; trackIdx: number;
    track: BylawTrack; tracks: BylawTrack[]; base: string; ci: number; course: BylawCourse;
}) {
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
    /* ٢٩ ديسمبر (الأوفلاين): بدل ما ننزّل الملفات لمجلد التحميلات — بنحفظها في كاش
       المتصفح عشان تتفتح من جوه المنصة من غير نت. البايتات في Cache Storage،
       والقائمة الصغيرة في localStorage. */
    const saveCourse = async () => {
        const rows = sortLive(live.rows);
        if (rows.length === 0) return;
        setDl({ done: 0, total: rows.length, running: true });
        for (let i = 0; i < rows.length; i++) {
            try {
                if (!isSaved(rows[i].id)) {
                    const url = await fileUrl(rows[i].id);
                    await saveFile(rows[i].id, url, { title: rows[i].title || `file-${rows[i].id}`, ext: rows[i].ext || '', size: rows[i].size_bytes || 0, course: courseLabel(course) });
                }
            } catch { /* ملف فشل مايوقفش الباقي */ }
            setDl({ done: i + 1, total: rows.length, running: true });
        }
        setDl((d) => ({ ...d, running: false }));
        setOffVer((v) => v + 1);
    };
    const clearCourse = async () => {
        const rows = sortLive(live.rows);
        for (const f of rows) { try { await removeFile(f.id); } catch { /* ignore */ } }
        setOffVer((v) => v + 1);
    };
    const [offVer, setOffVer] = React.useState(0);
    const offSaved = React.useMemo(() => listOffline().filter((m) => m.course === courseLabel(course)), [offVer, live.rows]);
    const sizeText = (b: number) => b < 1024 ? t('files.size_bytes', { n: b })
        : b < 1048576 ? t('files.size_kb', { n: Math.round(b / 1024) })
        : t('files.size_mb', { n: (b / 1048576).toFixed(1) });
    /* مصطلحات المقرر: من المجالات اللي اسم المقرر وكوده بيحددها، مش قاموس القسم كله.
       المقرر اللي مالوش مجال في القاموس (قرآن، فقه، لغة) مش بيعرض مصطلحات علمية. */
    const courseCode = course[0];
    const courseTitle = course[1];
    const [terms, setTerms] = React.useState<DictTerm[]>([]);
    React.useEffect(() => {
        let on = true;
        const areas = courseAreas([courseCode, courseTitle], dept.id);
        const subjects = [...new Set(areas.map((a) => a.subject))].slice(0, 3);
        setTerms([]);
        if (subjects.length === 0) return () => { on = false; };
        Promise.allSettled(subjects.map((s) => loadSubject(s))).then((res) => {
            if (!on) return;
            const all = res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
            setTerms(pickCourseTerms(all, areas, [courseCode, courseTitle]));
        }).catch(() => { if (on) setTerms([]); });
        return () => { on = false; };
    }, [courseCode, courseTitle, dept.id]);
    const cat = resCats.find(r => r.id === catId) || null;
    const catStatic = cat ? (files[cat.id] ?? []) : [];
    const catLive = cat ? sortLive(live.rows.filter(f => f.kind === cat.id)) : [];
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, tracks.length > 1 ? { ti: trackIdx, name: track.track } : undefined, term, course[1])} />
        <div className="azu-kicker">{pickLang(dept.en.toUpperCase(), dept.ar)} — {t('acad.year_term', { n: year })} — {t('acad.term', { n: term })}</div>
        <h1 className="azu-title" dir="auto">{course[1]}</h1>
        {course[0] && <div dir="auto"><span className="azu-coursebtn-code">{course[0]}</span></div>}
        {!cat && (() => {
            const known = new Set(resCats.map((r) => r.id));
            const extra = live.rows.filter((f) => !known.has(f.kind));
            const total = resCats.reduce((n, r) => n + (files[r.id] ?? []).length + live.rows.filter(f => f.kind === r.id).length, 0) + extra.length;
            const latest = sortLive(live.rows).slice().sort((a, b) => b.id - a.id).slice(0, 3);
            return <>
                <p className="azu-admin-note" dir="auto">{total === 1 ? t('acad.items_one') : t('acad.items_n', { n: total })}</p>
                {latest.length > 0 && <div className="azu-course-latest" dir="auto">
                    <b>{pickLang('Latest added', 'آخر ما اتضاف')}</b>
                    <div className="azu-course-latest-row">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={dl.running || !supportsOffline()} onClick={() => void saveCourse()}>
                            <Icon name="download" size={14} /> {dl.running
                                ? pickLang(`Saving ${dl.done} of ${dl.total}`, `بيحفظ ${dl.done} من ${dl.total}`)
                                : pickLang(`Save the course files for offline (${live.rows.length})`, `احفظ ملفات المقرر للأوفلاين (${live.rows.length})`)}
                        </button>
                        {offSaved.length > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => void clearCourse()}>
                            {pickLang(`Saved on this device: ${offSaved.length} · ${fmtSize(offSaved.reduce((n, m) => n + m.size, 0))} — remove`, `محفوظ على الجهاز: ${offSaved.length} · ${fmtSize(offSaved.reduce((n, m) => n + m.size, 0))} — امسح`)}
                        </button>}
                    </div>
                    <div className="azu-course-latest-row">
                        {latest.map((f) => <button key={f.id} type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => openItem(f)}>
                            <Icon name="books" size={14} /> {f.title}
                        </button>)}
                    </div>
                </div>}
            </>;
        })()}
        {!cat && <CoursePanel faculty={faculty.id} dept={dept.id} year={year} names={[course[0], course[1]]} code={course[0]} />}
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
            {live.rows.some(f => !resCats.some(r => r.id === f.kind)) && <button type="button" className="azu-res azu-res-open" onClick={() => { setCatId('__other'); window.scrollTo(0, 0); }}>
                <Icon name="other" size={24} />
                <span className="azu-res-name">{t('subj.other_files')}</span>
                <span className="azu-res-count">{t('acad.items_n', { n: live.rows.filter(f => !resCats.some(r => r.id === f.kind)).length })}</span>
            </button>}
        </div>}
        {(cat || catId === '__other') && <div dir="auto">
            <div className="azu-items-head">
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setCatId(null); window.scrollTo(0, 0); }}>{t('acad.back_categories')}</button>
                <h2 className="azu-items-title">{cat ? catLabel(cat) : t('subj.other_files')}</h2>
            </div>
            {live.loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            <div className="azu-items-grid">
                {catStatic.map(f => <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="azu-item">
                    <span className="azu-item-badge">{pickLang('Link','رابط')}</span>
                    <span className="azu-item-title">{f.title}</span>
                </a>)}
                {(catId === '__other' ? sortLive(live.rows.filter(f => !resCats.some(r => r.id === f.kind))) : catLive).map(f => <button key={f.id} type="button" className="azu-item" onClick={() => openItem(f)}>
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
    const ready = [...TOOLS, ...(STUDY_ENABLED ? [STUDY_TOOL] : [])];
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

function SimplePage({ kicker, title, icon, children }: { kicker: string; title: string; icon: string; children: React.ReactNode }) {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: title }]} />
        <div className="azu-kicker">{kicker}</div>
        <h1 className="azu-title">{title}</h1>
        <div className="azu-empty"><Icon name={icon} size={30} />{children}</div>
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
    /* The notice is shown once per browser session, not on every page: it is a
       reminder, not a page element. The first screen after sign-up still shows it. */
    const [seenThisSession] = React.useState<boolean>(() => {
        try { const k = 'azu_verify_seen_v1'; if (sessionStorage.getItem(k)) return true; sessionStorage.setItem(k, '1'); return false; } catch { return false; }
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
    if (seenThisSession && !justSignedUp) return null;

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

    return <div className={'azu-confirmed azu-verify' + (open ? ' azu-verify-open' : '')} dir={readLang() === 'ar' ? 'rtl' : 'ltr'} role="status">
        <Icon name="mail" size={16} />
        <span className="azu-verify-body">
            {justSignedUp && <span style={{ display: 'block' }}>{pickLang('Your account is ready. We sent a confirmation email — if it does not arrive, try sending it again in a few minutes.', 'اتعمل حسابك. بعتنا رسالة تأكيد على بريدك — لو مجتش، جرّب تبعتها تاني بعد شوية.')}</span>}
            <span className="azu-verify-long">{pickLang('Your email is not confirmed yet. Confirm it so you can reset your password if you ever forget it.', 'بريدك لسه مش متأكد. أكده عشان تقدر تستعيد كلمة السر لو نسيتها.')}</span>
            <span className="azu-verify-tiny">{pickLang('Email not confirmed.', 'بريدك مش متأكد.')}</span>
            {open && !capTok && <span className="azu-captcha"><LazyCaptcha onToken={onCapToken} resetKey={capReset} /></span>}
            {open && <input className="azu-input" inputMode="numeric" autoComplete="one-time-code" style={{ marginInlineStart: 8, width: 110 }} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="000000" />}
            {msg && <span className="azu-note" style={{ display: 'block', marginTop: 4 }}>{msgText(msg, waitMin)}</span>}
        </span>
        <span className="azu-verify-actions">
            <button type="button" className="azu-btn" disabled={busy} onClick={askSend}>{open ? pickLang('Send a new code', 'ابعت كود جديد') : pickLang('Send code', 'ابعت الكود')}</button>
            {open && <button type="button" className="azu-btn azu-btn-primary" disabled={busy || code.trim().length < 4} onClick={confirm}>{pickLang('Confirm', 'تأكيد')}</button>}
            <button type="button" className="azu-btn azu-btn-outline azu-verify-hide" onClick={hideForAWhile} title={pickLang('Hide this for three days', 'إخفاء الشريط تلات أيام')} aria-label={pickLang('Hide this notice for three days', 'إخفاء الشريط تلات أيام')}><span className="azu-verify-hide-txt">{pickLang('Hide', 'إخفاء')}</span><span className="azu-verify-hide-x" aria-hidden="true">×</span></button>
        </span>
    </div>;
}

/* ---------- App ---------- */

export function MemberApp() {
    useLang();
    const { pathname } = useLocation();
    useTrackViews();
    useAcad(staticCatalogPilot && pathname.startsWith('/academic'));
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
                <Route path="/tools/my-plan" element={<MyPlanPage />} />
                <Route path="/tools/lab" element={<SectionGate k="lab"><LabPage /></SectionGate>} />
                <Route path="/tools/sky" element={<SkyTool />} />
                <Route path="/tools/microscope" element={<MicroscopeTool />} />
                <Route path="/tools/blood-count" element={<HaemoTool />} />
                <Route path="/tools/blood-count/saved" element={<HaemoSavedPage />} />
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
                <Route path="/activities/:committee" element={<SectionGate k="activities"><CommitteeActivitiesPage /></SectionGate>} />
                <Route path="/activities/:committee/:id" element={<SectionGate k="activities"><ActivityDetailPage /></SectionGate>} />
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
                <Route path="/admin/notifications" element={<AdminNotifsPage />} />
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
                {/* تدريب المصطلحات: /review هو لينك إشعار المصطلح، فبيفتح على السؤال مباشرة. */}
                <Route path="/review" element={<TermReviewPage />} />
                <Route path="/review/board" element={<TermBoardPage />} />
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
