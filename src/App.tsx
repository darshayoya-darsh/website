import React from 'react';
import { FileCard, Link, NavLink, Navigate, Route, Routes } from '@app/router';
import heroPhoto from './photos/hero-building.webp';
import newsStdf from './photos/news-stdf-call5.webp';
import { NewsItem, useLiveNews, mergeNews } from './news';
import logoImg from './photos/azu-logo.jpg';
import aboutPhoto from './photos/founder-mustafa.jpg';
import { AboutHeart } from './AboutHeart';
import { TrackNotice, YearStatusPage } from './YearTransfer';
import { PortfolioPage, CvPage } from './Portfolio';
import { RoadmapPage } from './Roadmap';
import { RecommendationsPage } from './Recommendations';
import { JourneyPage } from './Journey';
import { AboutComments } from './AboutComments';

/* ---------- Data ---------- */

import { DEPARTMENTS, PROGRAMS, programsFor, COMPARE_PROGRAMS, GRADES, gradeFromPercent, gradeFromGPA, CALC_NOTE, SOFTWARE, SOFTWARE_DISCIPLINES, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { useAcad } from './acadStore';
import { bylawTracksFor, COURSE_FILES } from './bylaw';
import type { BylawTrack } from './bylaw';
import { AgentChat, AGENT_OPEN_EVENT } from './AgentChat';
import { AuthPage } from './AuthPage';
import { AdminPage } from './AdminPage';
import { MfaGate } from './MfaGate';
import { ScheduleTool } from './ScheduleTool';
import { LabPage } from './Lab';
import { DictionaryPage } from './Dictionary';
import { Icon, BrandIcon } from './Icon';
import { loadBatchLinks } from './batchLinks';
import type { BatchLinks } from './batchLinks';
import { MobileNav, SearchOverlay, TopNavLinks, SignInLink } from './nav';
import { useSite, siteText, switchOn, progCfg, faqList } from './siteStore';
import { Welcome, CompleteProfile, Suspended } from './Gate';
import { profileComplete } from './AcademicFields';
import { clearJustConfirmed, useAuth, getAuth, SUPA_URL, SUPA_KEY } from './auth';
import { Reveal, Crumb, onVp, inView, vp } from './ui';
import { ExperiencesPage } from './Experiences';
import { SuggestionsPage } from './Suggestions';
import { NotifBell, NotificationsPage } from './Notifications';
import { OpportunitiesPage } from './Opportunities';
import { ResearchHub, ResearchAcademy, ResearchLibrary, ResearchTools, ResearchJournals, ResearchDiscipline } from './Research';
import { RESEARCH_DISCIPLINES, RESOURCES } from './research';
import { ScholarshipsHub, ScholarshipSection } from './Scholarships';
import { SCH_SECTIONS } from './scholarships';
import { useScholarships } from './schStore';
const WORKER_URL = 'https://azu-science-agent.darshayoya.workers.dev';
import { PeriodicTablePage } from './PeriodicTable';
import { Models3DPage } from './Models3D';
import { PlannerPage } from './Planner';
import { fileUrl, FILE_KINDS, fmtSize, courseLabel } from './admin';
import { ItemViewer, VIEWABLE, ViewItem } from './ItemViewer';
import { useResCats } from './resStore';
import type { FileRow } from './admin';
import type { Dept, Program, SpecDetail, Track, Term, ListSection, Software, Faculty } from './data';

const ASTRO_TRACKS = ['فلك وأرصاد', 'فلك خاص', 'أرصاد خاص'];

/* Live course files uploaded through the admin portal. Metadata reads run
   under the publishable key (RLS files_read_live is public); downloading
   needs a signed-in student (worker validates the session). */
function LiveFiles({ faculty, track, ar }: { faculty: string; track: string; ar: string }) {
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
            .catch(() => { if (on) { setRows([]); setErr('تعذر تحميل قائمة الملفات الآن. أعد تحميل الصفحة بعد قليل.'); } });
        return () => { on = false; };
    }, [faculty, track]);

    const open = async (id: number) => {
        setErr(''); setNeedSignIn(false);
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { window.open(await fileUrl(id), '_blank'); }
        catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر فتح الملف.'); }
    };

    const kindAr = (id: string) => FILE_KINDS.find((k) => k.id === id)?.ar || id;
    return <div className="azu-block" dir="rtl">
        <div className="azu-minihead">ملفات {ar}</div>
        {rows === null && <p className="azu-admin-note">جارٍ تحميل الملفات…</p>}
        {rows !== null && rows.length === 0 && <p className="azu-admin-note">لا توجد ملفات مرفوعة هنا بعد. يضيفها مشرفو القسم فور رفعها.</p>}
        {rows !== null && rows.length > 0 && <div>
            {rows.map((f) => <div key={f.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{f.title}</span>
                    <span className="azu-admin-row-meta">{kindAr(f.kind)} · {f.course_code} · {YEAR_NAMES[f.year] || f.year} · {fmtSize(f.size_bytes)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(f.id)}>فتح</button>
                </div>
            </div>)}
        </div>}
        {needSignIn && <p className="azu-admin-note">تحميل الملفات يتطلب حسابًا. <Link to="/signin">سجّل دخولك</Link> ثم أعد المحاولة.</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
    </div>;
}
const deptsFor = (facultyId: string) => DEPARTMENTS.filter(d => !d.onlyFaculties || d.onlyFaculties.includes(facultyId));

const STATIC_NEWS: NewsItem[] = [{
    iso: '2026-11-29',
    chip: 'فرصة تمويل بحثي',
    date: '29 نوفمبر 2026',
    title: 'فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)',
    text: 'أعلنت هيئة تمويل العلوم والتكنولوجيا والابتكار فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية في الكيمياء والفيزياء والجيولوجيا والرياضيات، بتمويل يصل إلى 3 ملايين جنيه للمشروع. آخر موعد للتقدم 4 يناير 2027 الساعة الثانية ظهرًا بتوقيت القاهرة.',
    image: newsStdf,
    imageAlt: 'إعلان هيئة تمويل العلوم والتكنولوجيا والابتكار عن فتح باب التقدم لبرنامج دعم أبحاث العلوم الأساسية: تمويل يصل إلى 3 مليون جنيه وآخر موعد 4 يناير 2027',
    points: [
        'الهدف: تحفيز البحث العلمي وبناء مجموعات بحثية مبتكرة قادرة على مواجهة التحديات، وتطوير القدرات البحثية وتعزيز تنافسية البحث العلمي في مصر.',
        'المجالات: الكيمياء والفيزياء والجيولوجيا والرياضيات، مع أولوية خاصة للأبحاث في الفيزياء الكمية والرياضيات التطبيقية.',
        'الباحث الرئيسي: مصري الجنسية، حاصل على الدكتوراه، ومنتمٍ إلى إحدى الجامعات أو المراكز أو المعاهد البحثية المصرية، وله سجل بحثي متميز.',
        'الفريق البحثي: باحث آخر على الأقل حاصل على الدكتوراه إلى جانب الباحث الرئيسي، بحد أقصى 6 أعضاء، على أن يمثل الباحثون الشباب 50% على الأقل من الفريق (طلاب المرحلة الجامعية والدراسات العليا وأعضاء هيئة التدريس الشباب).',
        'يجب تحديد أدوار ومسؤوليات أعضاء الفريق بوضوح، بما يضمن تكامل التخصصات والخبرات وعدم تكرارها.',
        'التمويل: حتى 3 ملايين جنيه مصري للمشروع الواحد. مدة التنفيذ: من سنتين إلى ثلاث سنوات.',
        'آخر موعد للتقدم: 4 يناير 2027، الساعة الثانية ظهرًا بتوقيت القاهرة.',
    ],
    source: { label: 'القواعد والشروط التفصيلية على موقع الهيئة (STDF)', href: 'https://stdf.eg/web/grants/open' },
}];

/* Counters come from the platform's own data, so every number is verifiable
   (no unsourced claims about student or staff counts). */
const statsFor = (nSch: number) => [
    { icon: 'landmark', value: String(FACULTIES.length), label: 'Faculties' },
    { icon: 'cap', value: String(DEPARTMENTS.length), label: 'Departments' },
    { icon: 'users', value: String(nSch), label: 'Verified Scholarships' },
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
        el.textContent = fmt(0);
        const off = onVp(() => { if (inView(el, 0.85)) start(); });
        const fallback = window.setTimeout(() => { if (!started) { started = true; el.textContent = fmt(target); } }, 8000);
        return () => { off(); window.clearTimeout(fallback); };
    }, [value]);
    return <span ref={ref}>{value}</span>;
}

/* ---------- Building blocks ---------- */

function TopBar() {
    const [scrolled, setScrolled] = React.useState(false);
    const qs = React.useMemo(() => new URLSearchParams(window.location.search), []);
    const [menuOpen, setMenuOpen] = React.useState(() => qs.has('menu'));
    const [searchOpen, setSearchOpen] = React.useState(() => qs.has('search'));
    React.useEffect(() => {
        return onVp(() => setScrolled(vp.top > 40));
    }, []);
    return <>
        <header className={`azu-topbar${scrolled ? ' is-scrolled' : ''}`}>
            <button type="button" className="azu-iconbtn azu-menu-btn" aria-label="القائمة" title="القائمة"
                onClick={() => setMenuOpen(true)}>
                <Icon name="menu" size={19} />
            </button>
            <Link to="/" className="azu-brand">
                <img src={logoImg} alt="AZU Science logo" className="azu-brand-logo" />
                <span className="azu-brand-text">
                    <span className="azu-brand-name">AZU Science</span>
                    <span className="azu-brand-sub">The Student Platform for the Faculty of Science</span>
                </span>
            </Link>
            <nav className="azu-nav" aria-label="Main">
                <TopNavLinks />
            </nav>
            <button type="button" className="azu-agent-entry" aria-label="بحث شامل" title="بحث شامل"
                onClick={() => setSearchOpen(true)}>
                <Icon name="search" size={16} />
            </button>
            <button type="button" className="azu-agent-entry" aria-label="مساعد AZU Science الذكي" title="مساعد AZU Science الذكي"
                onClick={() => window.dispatchEvent(new CustomEvent(AGENT_OPEN_EVENT))}>
                <Icon name="spark" size={16} />
            </button>
            <NotifBell />
            <SignInLink />
        </header>
        {menuOpen && <MobileNav onClose={() => setMenuOpen(false)} />}
        {searchOpen && <SearchOverlay initial={qs.get('search') ?? ''} onClose={() => setSearchOpen(false)} />}
    </>;
}

function Footer() {
    return <footer className="azu-footer">
        <div className="azu-footer-grid">
            <div className="azu-footer-brand">
                <img src={logoImg} alt="AZU Science logo" className="azu-footer-logo" />
                <div>
                    <div className="azu-footer-name">AZU Science</div>
                    <div className="azu-footer-tag">The Student Platform for the Faculty of Science<br />Al-Azhar University</div>
                </div>
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">Quick Links</div>
                <Link to="/">Home</Link>
                <Link to="/academic">Academic</Link>
                <Link to="/tools">Tools</Link>
                <Link to="/research">Research</Link>
                <Link to="/scholarships">Scholarships</Link>
                <Link to="/experiences">Experiences</Link>
                <Link to="/opportunities">Opportunities</Link>
                <Link to="/news">News</Link>
                <Link to="/community">Community</Link>
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">Support</div>
                <Link to="/about">About</Link>
                <Link to="/faq">FAQ</Link>
                <Link to="/contact">Contact Us</Link>
                <Link to="/suggestions">Suggestions</Link>
            </div>
            <div className="azu-footer-col">
                <div className="azu-footer-head">Follow Us</div>
                <div className="azu-social">
                    <a className="azu-social-link" href="https://www.facebook.com/share/199wGysPX5/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><BrandIcon name="facebook" size={20} /></a>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="Instagram"><BrandIcon name="instagram" size={20} /></span><em>قريبًا</em></span>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="LinkedIn"><BrandIcon name="linkedin" size={20} /></span><em>قريبًا</em></span>
                    <span className="azu-social-soon"><span className="azu-social-link is-off" aria-label="YouTube"><BrandIcon name="youtube" size={20} /></span><em>قريبًا</em></span>
                </div>
                <span className="azu-footer-line">Together for a brighter scientific future.</span>
            </div>
        </div>
        <div className="azu-footer-bar">
            <RightsLine />
            <span>Science Creates Possibilities — AZU Science</span>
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
    { to: '/academic', icon: 'books', title: 'Academic', text: 'Lectures, sections, study materials, schedules and more.' },
    { to: '/research', icon: 'microscope', title: 'Research', text: 'Discover research opportunities, projects and scientific resources.' },
    { to: '/scholarships', icon: 'cap', title: 'Scholarships', text: 'Fully and partly funded master\'s and PhD scholarships abroad, from official sources.' },
    { to: '/opportunities', icon: 'briefcase', title: 'Opportunities', text: 'Internships, scholarships, competitions and scientific events.' },
    { to: '/news', icon: 'megaphone', title: 'News', text: 'Latest announcements, faculty news and upcoming events.' },
    { to: '/tools', icon: 'calc', title: 'Tools', text: 'Academic calculator, scientific software hub and smart student services.' },
];

function Home() {
    const schList = useScholarships();
    const NEWS = mergeNews(useLiveNews(), STATIC_NEWS);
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
        <section className="azu-hero">
            <div className="azu-hero-bg" ref={bgRef} style={{ backgroundImage: `url(${heroPhoto})` }} aria-hidden="true" />
            <div className="azu-hero-inner">
                <div className="azu-eyebrow">AL-AZHAR UNIVERSITY</div>
                <h1 className="azu-hero-title">AZU <span>Science</span></h1>
                <div className="azu-hero-sub">The Student Platform for the Faculty of Science</div>
                <p className="azu-hero-text">كل اللي محتاجه في رحلتك الدراسية والبحث العلمي والفرص وحياة الطالب — في مكان واحد.</p>
                <p className="azu-hero-text-en">Everything you need for your academic journey, research, opportunities and student life — in one place.</p>
                <div className="azu-hero-actions">
                    <Link to="/academic" className="azu-btn azu-btn-primary">Explore Platform <Icon name="arrow" size={16} /></Link>
                    <Link to="/signin" className="azu-btn azu-btn-ghost">Student Login</Link>
                </div>
                <div className="azu-scroll"><Icon name="down" size={16} /> Scroll Down</div>
            </div>
            <div className="azu-hero-quote">“Science today<br />A brighter tomorrow.”</div>
        </section>

        <section className="azu-section">
            <div className="azu-section-head">
                <div>
                    <div className="azu-kicker">EXPLORE</div>
                    <h2 className="azu-title">What are you looking for?</h2>
                    <p className="azu-lead">Access everything you need with just one click.</p>
                </div>
                <div className="azu-words">STUDY · RESEARCH · GROW · BELONG</div>
            </div>
            <Reveal stagger className="azu-cards">
                {CATEGORIES.map(c => <Link key={c.to} to={c.to} className="azu-card">
                    <div className="azu-card-icon"><Icon name={c.icon} size={26} /></div>
                    <div className="azu-card-title">{c.title}</div>
                    <p className="azu-card-text">{c.text}</p>
                    <span className="azu-card-water" aria-hidden="true"><Icon name={c.icon} size={110} /></span>
                    <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
                </Link>)}
            </Reveal>
        </section>

        <Reveal stagger className="azu-stats">
            {statsFor(schList.length).map(s => <div key={s.label} className="azu-stat">
                <Icon name={s.icon} size={26} />
                <div className="azu-stat-value"><CountUp value={s.value} /></div>
                <div className="azu-stat-label">{s.label}</div>
            </div>)}
        </Reveal>

        <section className="azu-section">
            <div className="azu-section-head">
                <div>
                    <div className="azu-kicker">LATEST UPDATES</div>
                    <h2 className="azu-title">News &amp; Announcements</h2>
                    <p className="azu-lead">Stay informed with the latest news from the faculty and our team.</p>
                </div>
                <Link to="/news" className="azu-btn azu-btn-outline">View All News <Icon name="arrow" size={15} /></Link>
            </div>
            {NEWS.length === 0 && <div className="azu-empty"><Icon name="spark" size={26} /><p dir="rtl">مفيش أخبار منشورة لسه. الإعلانات الرسمية للمنصة هتظهر هنا أول ما تتنشر.</p></div>}
            <Reveal stagger className="azu-news-grid">
                {NEWS.map(n => <article key={n.title} className="azu-news-card">
                    {n.image ? <img className="azu-news-img" src={n.image} alt={n.imageAlt || ''} loading="lazy" /> : <PhotoSlot label="صورة الخبر — قريبًا" ratio="16 / 9" />}
                    <div className="azu-news-body">
                        <div className="azu-news-meta"><span className="azu-chip">{n.chip}</span><span className="azu-news-date" dir="rtl">{n.date}</span></div>
                        <div className="azu-news-title" dir="rtl">{n.title}</div>
                        <p className="azu-news-text" dir="rtl">{n.text}</p>
                        <Link to="/news" className="azu-news-more">Read More <Icon name="arrow" size={14} /></Link>
                    </div>
                </article>)}
            </Reveal>
        </section>

        <Reveal className="azu-about">
            <div className="azu-about-left">
                <div className="azu-kicker azu-kicker-light">ABOUT US</div>
                <h2 className="azu-about-title">Built by Students.<br />For Students.</h2>
            </div>
            <div className="azu-about-right">
                <p>AZU Science is a student-driven platform created to make academic life at the Faculty of Science easier, more connected, and more accessible.</p>
                <Link to="/about" className="azu-btn azu-btn-ghost">Meet the Team <Icon name="arrow" size={15} /></Link>
            </div>
            <div className="azu-about-quote">“Knowledge —<br />builds nations.”</div>
        </Reveal>
    </>;
}

/* ---------- Academic flow ---------- */

function Academic() {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic' }]} />
        <div className="azu-kicker">ACADEMIC</div>
        <h1 className="azu-title">اختر الكلية</h1>
        <p className="azu-lead">المنصة بتغطي كليات العلوم الأربعة بجامعة الأزهر — اختار كليتك وابدأ.</p>
        <Reveal stagger className="azu-faculty-grid">
            {FACULTIES.map(f => <Link key={f.id} to={`/academic/${f.id}`} className="azu-faculty-card">
                <span className="azu-faculty-icon"><Icon name="cap" size={26} /></span>
                <span className="azu-faculty-ar" dir="rtl">كلية العلوم — {f.ar.split(' ')[1]}</span>
                <span className="azu-faculty-en">{f.en}</span>
                <span className="azu-faculty-city" dir="rtl">{f.city}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
    </section>;
}

/* Until the other faculties' bylaws (لوائح) arrive, the platform shows the
   Science Boys Cairo structure and data everywhere; this note says so. */
function CairoDataNote({ faculty }: { faculty: Faculty }) {
    if (faculty.id === 'boys-cairo') return null;
    return <p className="azu-admin-note" dir="rtl">الشعب والأقسام هنا حسب لائحة {faculty.ar}. أما المقررات داخل كل شعبة فهي حاليًا من لائحة كلية العلوم بنين القاهرة، وهتتحدث بمقررات {faculty.ar} أول ما توصل.</p>;
}

function FacultyPage({ faculty }: { faculty: Faculty }) {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}` }]} />
        <div className="azu-kicker">{faculty.en.toUpperCase()} — {faculty.city === 'القاهرة' ? 'CAIRO' : 'ASSIUT'}</div>
        <h1 className="azu-title" dir="rtl">علوم {faculty.ar.split(' ')[1]} — {faculty.city}</h1>
        <p className="azu-lead">اختار نوع الدراسة اللي بتدور عليها.</p>
        <CairoDataNote faculty={faculty} />
        <Reveal stagger className="azu-choice-grid">
            <Link to={`/academic/${faculty.id}/basic`} className="azu-choice">
                <span className="azu-choice-icon"><Icon name="books" size={28} /></span>
                <span className="azu-choice-title" dir="rtl">أقسام أساسية</span>
                <span className="azu-choice-text">الأقسام العلمية الرئيسية بالكلية: {deptsFor(faculty.id).map(d => d.ar).join('، ')}.</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>
            <Link to={`/academic/${faculty.id}/special`} className="azu-choice">
                <span className="azu-choice-icon"><Icon name="spark" size={28} /></span>
                <span className="azu-choice-title" dir="rtl">برامج متميزة</span>
                <span className="azu-choice-text">{PREMIUM_SOON.includes(faculty.id) ? 'قريبًا.' : `${programsFor(faculty.id).length === 3 ? "ثلاثة" : programsFor(faculty.id).length} برامج بنظام الساعات المعتمدة والدراسة بالإنجليزية${faculty.id === "girls-cairo" ? "." : " — من الكيمياء الحيوية للحوسبة الذكية."}`}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>
        </Reveal>
    </section>;
}

function BasicDepartments({ faculty }: { faculty: Faculty }) {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: 'أقسام أساسية' }]} />
        <div className="azu-kicker">BASIC DEPARTMENTS</div>
        <h1 className="azu-title" dir="rtl">الأقسام الأساسية</h1>
        <p className="azu-lead">اختار قسمك عشان توصل للفرق والتخصصات.</p>
        <CairoDataNote faculty={faculty} />
        <Reveal stagger className="azu-dept-list">
            {deptsFor(faculty.id).map(d => <Link key={d.id} to={`/academic/${faculty.id}/basic/${d.id}`} className="azu-dept">
                <span className="azu-dept-icon"><Icon name={d.icon} size={24} /></span>
                <span className="azu-dept-names">
                    <span className="azu-dept-ar" dir="rtl">{d.ar}</span>
                    <span className="azu-dept-en">{d.en}</span>
                </span>
                {d.provisional && <span className="azu-tag">هيكل مبدئي</span>}
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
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
    const c = progCfg(site, program.id);
    const open = c?.is_open === true || (c?.is_open == null && PROGRAM_PAGES_OPEN);
    if (!open || PREMIUM_SOON.includes(faculty.id)) return <ProgramSoon faculty={faculty} program={program} />;
    return <ProgramPage faculty={faculty} program={program} />;
}

/* Section switches from the panel: a hidden section leaves the menu and its page says it is paused. */
function SectionGate({ k, children }: { k: string; children: React.ReactNode }) {
    const site = useSite();
    if (switchOn(site, k)) return <>{children}</>;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }]} />
        <div className="azu-kicker">TEMPORARILY CLOSED</div>
        <h1 className="azu-title" dir="rtl">القسم متوقف مؤقتًا</h1>
        <p className="azu-intro" dir="rtl">القسم ده مش متاح دلوقتي. ارجع <Link to="/">للصفحة الرئيسية</Link> أو جرّب تاني بعدين.</p>
    </section>;
}

/* A closed program page reached by a direct link says "قريبًا" instead of a 404. */
function ProgramSoon({ faculty, program }: { faculty: Faculty; program: Program }) {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: program.ar }]} />
        <div className="azu-kicker">SPECIAL PROGRAMS</div>
        <h1 className="azu-title" dir="rtl">{program.ar}</h1>
        <div className="azu-empty"><Icon name="spark" size={30} /><p>قريبًا.</p></div>
    </section>;
}

function SpecialPrograms({ faculty }: { faculty: Faculty }) {
    const site = useSite();
    if (PREMIUM_SOON.includes(faculty.id)) return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: 'برامج متميزة' }]} />
        <div className="azu-kicker">SPECIAL PROGRAMS</div>
        <h1 className="azu-title" dir="rtl">البرامج المتميزة</h1>
        <div className="azu-empty"><Icon name="spark" size={30} /><p>قريبًا.</p></div>
    </section>;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: 'برامج متميزة' }]} />
        <div className="azu-kicker">SPECIAL PROGRAMS</div>
        <h1 className="azu-title" dir="rtl">البرامج المتميزة</h1>
        <p className="azu-lead">برامج بنظام الساعات المعتمدة والدراسة بالإنجليزية. تفاصيل البرامج قريبًا.</p>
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
                        <span className="azu-prog-ar" dir="rtl">{p.ar}</span>
                        <span className="azu-prog-en">{p.en}</span>
                    </span>
                    <span className="azu-prog-facts">{[hours, lang ? `الدراسة: ${lang}` : ''].filter(Boolean).join(' · ')}</span>
                    <span className="azu-tag">{isOpen ? 'متاح' : 'قريبًا'}</span>
                </>;
                return isOpen
                    ? <Link key={p.id} to={`/academic/${faculty.id}/special/${p.id}`} className="azu-prog">{inner}</Link>
                    : <div key={p.id} className="azu-prog" aria-disabled="true">{inner}</div>;
            })}
        </Reveal>

        {COMPARE_OPEN && faculty.id !== 'girls-cairo' && <div className="azu-compare">
            <div className="azu-kicker">COMPARE</div>
            <h3 className="azu-subtitle" dir="rtl">محتار تختار إيه؟ مقارنة تخصصات البرمجة والسوفتوير</h3>
            <Reveal stagger className="azu-compare-grid">
                {COMPARE_PROGRAMS.map(c => <div key={c.name} className="azu-compare-card">
                    <div className="azu-compare-name" dir="rtl">{c.name}</div>
                    <div className="azu-compare-tag" dir="rtl">{c.tag}</div>
                    <p className="azu-compare-study" dir="rtl">{c.study}</p>
                    {c.verdict && <div className="azu-compare-verdict" dir="rtl">{c.verdict}</div>}
                </div>)}
            </Reveal>
        </div>}
    </section>;
}

function ProgramPage({ faculty, program }: { faculty: Faculty; program: Program }) {
    const cfg = progCfg(useSite(), program.id);
    const hours = cfg?.hours || program.hours;
    const lang = cfg?.lang || program.lang;
    const duration = cfg?.duration || program.duration;
    const about = cfg?.about || program.about;
    const hl = cfg?.hTitle || cfg?.hText
        ? { title: cfg?.hTitle || program.highlight?.title || '', text: cfg?.hText || program.highlight?.text || '' }
        : program.highlight;
    const why = cfg?.why && cfg.why.length ? cfg.why : program.why;
    const gains = cfg?.gains && cfg.gains.length ? cfg.gains : program.gains;
    const stats: { label: string; value: string; icon: string }[] = [
        program.degree && { label: 'الدرجة العلمية', value: program.degree, icon: 'cap' },
        hours && { label: 'عدد الساعات المعتمدة', value: hours, icon: 'books' },
        lang && { label: 'لغة الدراسة', value: lang, icon: 'globe' },
        duration && { label: 'مدة الدراسة', value: duration, icon: 'clock' },
    ].filter(Boolean) as { label: string; value: string; icon: string }[];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: 'برامج متميزة', to: `/academic/${faculty.id}/special` }, { label: program.ar }]} />
        <div className="azu-kicker">SPECIAL PROGRAM</div>
        <h1 className="azu-title" dir="rtl">برنامج {program.ar}</h1>
        <p className="azu-prog-hero-en">{program.en}</p>
        {stats.length > 0 && <Reveal stagger className="azu-progstats">
            {stats.map(s => <div key={s.label} className="azu-progstat">
                <Icon name={s.icon} size={22} />
                <div className="azu-progstat-label" dir="rtl">{s.label}</div>
                <div className="azu-progstat-value" dir="rtl">{s.value}</div>
            </div>)}
        </Reveal>}
        {about && <p className="azu-intro" dir="rtl">{about}</p>}
        {hl && <div className="azu-callout" dir="rtl">
            <div className="azu-callout-title">{hl.title}</div>
            <p>{hl.text}</p>
        </div>}
        {why && <div className="azu-block">
            <div className="azu-minihead" dir="rtl">لماذا تختار هذا البرنامج؟</div>
            <ul className="azu-ticks" dir="rtl">{why.map(x => <li key={x}>{x}</li>)}</ul>
        </div>}
        {gains && <div className="azu-block">
            <div className="azu-minihead" dir="rtl">ماذا تكتسب؟</div>
            <ul className="azu-ticks" dir="rtl">{gains.map(x => <li key={x}>{x}</li>)}</ul>
        </div>}
        {program.pending && <div className="azu-empty"><Icon name="spark" size={26} /><p>التفاصيل الكاملة للبرنامج — قريبًا.</p></div>}
        <LiveFiles faculty={faculty.id} track={program.id} ar={`برنامج ${program.ar}`} />
        <div className="azu-backrow"><Link to={`/academic/${faculty.id}/special`} className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> كل البرامج المتميزة</Link></div>
    </section>;
}

/* Department pages show only: breadcrumb, title, intro and the 4 year cards.
   Extra blocks stay in the code behind this flag for an easy rollback. */
const SHOW_DEPT_EXTRAS = false;

function DepartmentPage({ faculty, dept }: { faculty: Faculty; dept: Dept }) {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Academic', to: '/academic' }, { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` }, { label: 'أقسام أساسية', to: `/academic/${faculty.id}/basic` }, { label: dept.ar }]} />
        <div className="azu-kicker">{dept.en.toUpperCase()}</div>
        <h1 className="azu-title" dir="rtl">قسم {dept.ar}</h1>
        {dept.intro && <p className="azu-intro" dir="rtl">{dept.intro}</p>}
        <p className="azu-lead azu-lead-space">اختار السنة الدراسية.</p>
        <Reveal stagger className="azu-year-grid">
            {[1, 2, 3, 4].map(y => <Link key={y} to={`/academic/${faculty.id}/basic/${dept.id}/year/${y}`} className="azu-year">
                <span className="azu-year-num">{y}</span>
                <span className="azu-year-name" dir="rtl">{YEAR_NAMES[y]}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
        {SHOW_DEPT_EXTRAS && <LiveFiles faculty={faculty.id} track={dept.id} ar={`قسم ${dept.ar}`} />}
        {SHOW_DEPT_EXTRAS && dept.compare && <div className="azu-block">
            <div className="azu-minihead" dir="rtl">الفرق بين الشعب</div>
            <div className="azu-vs" dir="rtl">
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
            <div className="azu-minihead" dir="rtl">الدبلومات المتاحة في الجيولوجيا</div>
            <Reveal stagger className="azu-chip-grid">
                {dept.diplomas.map(d => <span key={d} className="azu-chip2" dir="rtl">{d}</span>)}
            </Reveal>
        </div>}
        {SHOW_DEPT_EXTRAS && dept.lists && dept.lists.map(l => <div key={l.title} className="azu-block">
            <div className="azu-minihead" dir="rtl">{l.title}</div>
            <ul className="azu-ticks" dir="rtl">{l.items.map(x => <li key={x}>{x}</li>)}</ul>
        </div>)}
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
        { label: 'Home', to: '/' },
        { label: 'Academic', to: '/academic' },
        { label: `${faculty.ar} — ${faculty.city}`, to: `/academic/${faculty.id}` },
        { label: 'أقسام أساسية', to: `/academic/${faculty.id}/basic` },
        { label: dept.ar, to: `/academic/${faculty.id}/basic/${dept.id}` },
    ];
    if (year) items.push({ label: YEAR_NAMES[year], to: track || term || courseName ? yearBase(faculty, dept, year) : undefined } as any);
    if (year && track) items.push({ label: `شعبة ${track.name}`, to: term || courseName ? `${yearBase(faculty, dept, year)}/track/${track.ti}` : undefined } as any);
    if (year && term) items.push({ label: TERM_NAMES[term] } as any);
    if (courseName) items.push({ label: courseName } as any);
    return items;
}

function Flow404({ backTo, backLabel }: { backTo: string; backLabel: string }) {
    return <>
        <div className="azu-kicker">404</div>
        <h1 className="azu-title">الصفحة غير موجودة.</h1>
        <p><Link to={backTo} className="azu-btn azu-btn-outline">{backLabel}</Link></p>
    </>;
}

function TrackChooser({ faculty, dept, year }: { faculty: Faculty; dept: Dept; year: number }) {
    const tracks = bylawTracks(faculty.id, dept.id, year);
    const base = yearBase(faculty, dept, year);
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <div className="azu-kicker">{dept.en.toUpperCase()} — YEAR {year}</div>
        <h1 className="azu-title" dir="rtl">{dept.ar} — {YEAR_NAMES[year]}</h1>
        <p className="azu-lead">اختار شعبتك.</p>
        <div className="azu-termbtns" dir="rtl">
            {tracks.map((t, ti) => <Link key={t.track} to={`${base}/track/${ti}`} className="azu-termbtn"><Icon name="cap" size={20} /> شعبة {t.track}</Link>)}
        </div>
    </section>;
}

function YearPage({ faculty, dept, year }: { faculty: Faculty; dept: Dept; year: number }) {
    const tracks = bylawTracks(faculty.id, dept.id, year);
    if (tracks.length > 1) return <TrackChooser faculty={faculty} dept={dept} year={year} />;
    const base = yearBase(faculty, dept, year);
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <div className="azu-kicker">{dept.en.toUpperCase()} — YEAR {year}</div>
        <h1 className="azu-title" dir="rtl">{dept.ar} — {YEAR_NAMES[year]}</h1>
        <div className="azu-termbtns" dir="rtl">
            <Link to={`${base}/term/1`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[1]}</Link>
            <Link to={`${base}/term/2`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[2]}</Link>
        </div>
        <BatchBar faculty={faculty.id} dept={dept.id} year={year} section="" />
    </section>;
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
        { href: links?.telegram_url ?? '', label: 'Telegram bot', icon: <BrandIcon name="telegram" size={22} /> },
        { href: links?.whatsapp_url ?? '', label: 'Batch community', icon: <BrandIcon name="whatsapp" size={22} /> },
    ].filter(i => /^https:\/\//.test(i.href));
    if (!items.length) return null;
    return <div className="azu-batchbar" dir="rtl" role="group" aria-label="مجتمع الدفعة">
        <span className="azu-batchbar-title">مجتمع الدفعة</span>
        <div className="azu-batchbar-items">
            {items.map(i => <a key={i.label} href={i.href} target="_blank" rel="noopener noreferrer" className="azu-batchbar-item" dir="ltr">{i.icon}<span>{i.label}</span></a>)}
        </div>
    </div>;
}

function TrackTermsPage({ faculty, dept, year, ti }: { faculty: Faculty; dept: Dept; year: number; ti: number }) {
    const tracks = bylawTracks(faculty.id, dept.id, year);
    const track = tracks[ti];
    const base = yearBase(faculty, dept, year);
    if (!track) return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <Flow404 backTo={base} backLabel={`العودة لشعب ${YEAR_NAMES[year]}`} />
    </section>;
    const tbase = `${base}/track/${ti}`;
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, { ti, name: track.track })} />
        <div className="azu-kicker">{dept.en.toUpperCase()} — YEAR {year}</div>
        <h1 className="azu-title" dir="rtl">شعبة {track.track} — {YEAR_NAMES[year]}</h1>
        <div className="azu-termbtns" dir="rtl">
            <Link to={`${tbase}/term/1`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[1]}</Link>
            <Link to={`${tbase}/term/2`} className="azu-termbtn"><Icon name="books" size={20} /> {TERM_NAMES[2]}</Link>
        </div>
        <BatchBar faculty={faculty.id} dept={dept.id} year={year} section={track.track} />
    </section>;
}

function termBase(faculty: Faculty, dept: Dept, year: number, tracks: BylawTrack[], ti?: number) {
    const base = yearBase(faculty, dept, year);
    return tracks.length > 1 ? `${base}/track/${ti ?? 0}/term` : `${base}/term`;
}

function TermPage({ faculty, dept, year, term, ti }: { faculty: Faculty; dept: Dept; year: number; term: number; ti?: number }) {
    const tracks = bylawTracks(faculty.id, dept.id, year);
    if (ti == null && tracks.length > 1) return <TrackChooser faculty={faculty} dept={dept} year={year} />;
    const track = tracks[ti ?? 0];
    const base = termBase(faculty, dept, year, tracks, ti);
    if (!track) return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year)} />
        <Flow404 backTo={yearBase(faculty, dept, year)} backLabel={`العودة ل${YEAR_NAMES[year]}`} />
    </section>;
    const courses = term === 1 ? track.t1 : track.t2;
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, tracks.length > 1 ? { ti: ti ?? 0, name: track.track } : undefined, term)} />
        <div className="azu-kicker">{dept.en.toUpperCase()} — YEAR {year} — TERM {term}</div>
        <h1 className="azu-title" dir="rtl">{tracks.length > 1 ? `شعبة ${track.track} — ` : ''}{YEAR_NAMES[year]} — {TERM_NAMES[term]}</h1>
        {courses.length === 0
            ? <div className="azu-empty"><Icon name="books" size={30} /><p>قريبًا. لم تُوثَّق مواد هذه الشعبة بعد.</p></div>
            : <div className="azu-course-grid">
                {courses.map((c, ci) => <Link key={ci} to={`${base}/${term}/course/${ci}`} className="azu-coursebtn" dir="rtl">
                    <span className="azu-coursebtn-name">{c[1]}</span>
                    {c[0] && <span className="azu-coursebtn-code">{c[0]}</span>}
                </Link>)}
            </div>}
    </section>;
}

function useCourseLive(faculty: string, dept: string, year: number, label: string) {
    const [rows, setRows] = React.useState<FileRow[]>([]);
    const [msg, setMsg] = React.useState('');
    const [needSignIn, setNeedSignIn] = React.useState(false);
    React.useEffect(() => {
        let on = true;
        const q = `${SUPA_URL}/rest/v1/files?select=id,title,kind,size_bytes,ext,sort_order&faculty=eq.${faculty}&department=eq.${dept}&year=eq.${year}&course_code=eq.${encodeURIComponent(label)}&status=eq.live&order=sort_order.asc,id.asc&limit=100`;
        fetch(`${WORKER_URL}/files-list?faculty=${encodeURIComponent(faculty)}&dept=${encodeURIComponent(dept)}&year=${year}&course=${encodeURIComponent(label)}`).then(r => { if (!r.ok) throw new Error('x'); return r; }).catch(() => fetch(q, { headers: { apikey: SUPA_KEY } })).then(r => r.ok ? r.json() : Promise.reject(new Error('x'))).then(d => { if (on) setRows(Array.isArray(d) ? d : []); }).catch(() => { if (on) setMsg('تعذر تحميل قائمة الملفات الآن. أعد تحميل الصفحة بعد قليل.'); });
        return () => { on = false; };
    }, [faculty, dept, year, label]);
    const open = async (id: number) => {
        setMsg(''); setNeedSignIn(false);
        if (!getAuth()) { setNeedSignIn(true); return; }
        try { window.open(await fileUrl(id), '_blank'); } catch (ex) { setMsg(ex instanceof Error ? ex.message : 'تعذر فتح الملف.'); }
    };
    return { rows: rows as (FileRow & { kind: string })[], open, msg, needSignIn };
}

function CoursePage({ faculty, dept, year, term, ti }: { faculty: Faculty; dept: Dept; year: number; term: number; ti?: number }) {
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
        <Flow404 backTo={`${base}/${term}`} backLabel={`العودة لمواد ${TERM_NAMES[term]}`} />
    </section>;
    const files = (COURSE_FILES[`${dept.id}/${year}/${term}/${trackIdx}/${ci}`] ?? {}) as Record<string, { title: string; url: string }[]>;
    const live = useCourseLive(faculty.id, dept.id, year, courseLabel(course));
    const resCats = useResCats();
    const [catId, setCatId] = React.useState<string | null>(null);
    const [viewing, setViewing] = React.useState<ViewItem | null>(null);
    const sortLive = (rows: (FileRow & { kind: string })[]) => [...rows].sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));
    const openItem = (f: FileRow & { kind: string }) => {
        if (!getAuth()) { live.open(f.id); return; }
        if (f.ext && VIEWABLE.has(f.ext)) setViewing({ id: f.id, title: f.title, ext: f.ext });
        else live.open(f.id);
    };
    const cat = resCats.find(r => r.id === catId) || null;
    const catStatic = cat ? (files[cat.id] ?? []) : [];
    const catLive = cat ? sortLive(live.rows.filter(f => f.kind === cat.id)) : [];
    return <section className="azu-section azu-flow">
        <Crumb items={acadCrumb(faculty, dept, year, tracks.length > 1 ? { ti: trackIdx, name: track.track } : undefined, term, course[1])} />
        <div className="azu-kicker">{dept.en.toUpperCase()} — YEAR {year} — TERM {term}</div>
        <h1 className="azu-title" dir="rtl">{course[1]}</h1>
        {course[0] && <div dir="rtl"><span className="azu-coursebtn-code">{course[0]}</span></div>}
        {!cat && <div className="azu-res-grid" dir="rtl">
            {resCats.map(r => {
                const count = (files[r.id] ?? []).length + live.rows.filter(f => f.kind === r.id).length;
                return count === 0
                    ? <div key={r.id} className="azu-res">
                        <Icon name={r.icon} size={24} />
                        <span className="azu-res-name">{r.ar}</span>
                        <span className="azu-tag">قريبًا</span>
                    </div>
                    : <button key={r.id} type="button" className="azu-res azu-res-open" onClick={() => setCatId(r.id)}>
                        <Icon name={r.icon} size={24} />
                        <span className="azu-res-name">{r.ar}</span>
                        <span className="azu-res-count">{count === 1 ? 'عنصر واحد' : `${count} عناصر`}</span>
                    </button>;
            })}
        </div>}
        {cat && <div dir="rtl">
            <div className="azu-items-head">
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => setCatId(null)}>رجوع للتصنيفات</button>
                <h2 className="azu-items-title">{cat.ar}</h2>
            </div>
            <div className="azu-items-grid">
                {catStatic.map(f => <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="azu-item">
                    <span className="azu-item-badge">رابط</span>
                    <span className="azu-item-title">{f.title}</span>
                </a>)}
                {catLive.map(f => <button key={f.id} type="button" className="azu-item" onClick={() => openItem(f)}>
                    <span className="azu-item-badge">{(f.ext || 'ملف').toUpperCase()}</span>
                    <span className="azu-item-title">{f.title}</span>
                    <span className="azu-item-meta">{fmtSize(f.size_bytes)}{f.ext && VIEWABLE.has(f.ext) ? ' · يُفتح داخل الموقع' : ' · تنزيل'}</span>
                </button>)}
            </div>
        </div>}
        {live.needSignIn && <p className="azu-admin-note" dir="rtl" role="status">فتح الملفات يتطلب حسابًا. <Link to="/signin">سجّل دخولك</Link> ثم أعد المحاولة.</p>}
        {live.msg && <p className="azu-admin-err" dir="rtl" role="alert">{live.msg}</p>}
        {viewing && <ItemViewer item={viewing} onClose={() => setViewing(null)} />}
    </section>;
}

/* ---------- Simple pages ---------- */

/* ---------- Student Tools ---------- */

function ToolsHub() {
    const ready = [
        { to: '/tools/calculator', icon: 'calc', title: 'الحاسبة الأكاديمية', en: 'Academic Calculator', text: 'احسب معدلك الفصلي والتراكمي وتقديرك المتوقع، واعرف الدرجات المطلوبة للوصول للتقدير اللي بتستهدفه.' },
        { to: '/tools/schedule', icon: 'clock', title: 'جدولي', en: 'My Schedule', text: 'شوف جدول دفعتك حسب القسم والفرقة والشعبة، واحفظه في حسابك أو نزّله على تقويم جوجل في الموبايل.' },
        { to: '/tools/lab', icon: 'atom', title: 'المعمل', en: 'Virtual Lab', text: 'تجارب محاكاة للفيزياء والكيمياء والأحياء والتشريح والنبات من مصادر مجانية متعددة، بتشتغل جوه الموقع أو بروابط لأصحابها.' },
        { to: '/tools/dictionary', icon: 'books', title: 'القاموس العلمي', en: 'Scientific Dictionary', text: 'مصطلحات الفيزياء والكيمياء بالإنجليزي والعربي مع تعريف مختصر، وبحث سريع وفلتر بالمجال، وتقدر تقترح مصطلح جديد.' },
        { to: '/tools/periodic', icon: 'atom', title: 'الجدول الدوري التفاعلي', en: 'Interactive Periodic Table', text: 'العناصر الـ118 بخصائصها، مع تلوين حسب الفئة أو الحالة الفيزيائية عند أي درجة حرارة أو السالبية الكهربية.' },
        { to: '/tools/models', icon: 'atom', title: 'المجسمات ثلاثية الأبعاد', en: '3D Models', text: 'جزيئات حيوية حقيقية من قاعدة بيانات البروتين، ومجسمات مراصد ومركبات من ناسا، تلفها وتكبرها بنفسك.' },
        { to: '/tools/planner', icon: 'clock', title: 'المنظم الدراسي', en: 'Study Planner', text: 'عد تنازلي لامتحاناتك، وخطة مذاكرة مقترحة، ومؤقت بومودورو. بياناتك في متصفحك فقط.' },
        { to: '/tools/software', icon: 'code', title: 'مكتبة البرامج العلمية', en: 'Scientific Software Hub', text: 'دليل البرامج المستخدمة في كل تخصص: تعريفها واستخداماتها ومتطلبات تشغيلها وروابطها الرسمية ومصادر تعلمها.' },
        { to: '/tools/journey', icon: 'target', title: 'مساري', en: 'My Path', text: 'خريطة سنتك وتوصياتك وملفك العلمي والـCV في صفحة واحدة، كلها من بيانات حسابك.' },
        { to: '/tools/roadmap', icon: 'books', title: 'الخريطة الدراسية', en: 'Study Roadmap', text: 'مواد سنتك وشعبتك من اللائحة الداخلية، مقسومة على الفصلين.' },
        { to: '/tools/portfolio', icon: 'spark', title: 'ملفي العلمي', en: 'Scientific Portfolio', text: 'سجّل كورساتك وشهاداتك ومشاريعك وأبحاثك، ونزّل سيرة ذاتية PDF من بياناتك — الملف خاص بيك لوحدك.' },
        { to: '/tools/recommendations', icon: 'target', title: 'توصيات ليك', en: 'Recommendations', text: 'برامج ومجالات بحثية وتجارب معملية مبنية على قسمك وسنتك واهتماماتك — بقواعد ثابتة من محتوى المنصة.' },
    ];
    const soon = ['التقويم الجامعي الموحد', 'بنك المسائل العلمية'];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools' }]} />
        <div className="azu-kicker">STUDENT TOOLS</div>
        <h1 className="azu-title">أدوات الطالب</h1>
        <p className="azu-lead">خدمات ذكية تساعدك في رحلتك الدراسية.</p>
        <Reveal stagger className="azu-prog-grid">
            {ready.map(t => <Link key={t.to} to={t.to} className="azu-prog">
                <span className="azu-prog-icon"><Icon name={t.icon} size={22} /></span>
                <span className="azu-prog-names">
                    <span className="azu-prog-ar" dir="rtl">{t.title}</span>
                    <span className="azu-prog-en">{t.en}</span>
                </span>
                <span className="azu-prog-facts">{t.text}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
        <div className="azu-notice">
            <span className="azu-tag">قريبًا</span>
            <p>{soon.join(' · ')}</p>
        </div>
    </section>;
}

/* --- Academic Calculator --- */

type CourseRow = { name: string; hours: string; letter: string };

function gradeOf(letter: string) { return GRADES.find(g => g.letter === letter) || GRADES[GRADES.length - 1]; }

function Calculator() {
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
    const t = parseFloat(tTarget) || 0;
    const needed = d >= 0 && g >= 0 && p > 0 ? (t * (d + p) - g * d) / p : NaN;

    const tabBtn = (id: 'gpa' | 'target', label: string, icon: string) =>
        <button type="button" className={`azu-tab${tab === id ? ' is-on' : ''}`} onClick={() => setTab(id)}>
            <Icon name={icon} size={16} /> {label}
        </button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'الحاسبة الأكاديمية' }]} />
        <div className="azu-kicker">ACADEMIC CALCULATOR</div>
        <h1 className="azu-title">الحاسبة الأكاديمية</h1>
        <p className="azu-lead">حاسبة GPA والتقديرات لبرامج الساعات المعتمدة — بدون تسجيل دخول وبياناتك مبتتسجلش.</p>

        <div className="azu-tabs">{tabBtn('gpa', 'حساب المعدل', 'calc')}{tabBtn('target', 'حاسبة الهدف', 'target')}</div>

        {tab === 'gpa' && <>
            <div className="azu-calc-card">
                <h3>مقررات الفصل</h3>
                <div className="azu-calc-rows">
                    {rows.map((r, i) => <div key={i} className="azu-calc-row">
                        <input className="azu-input" placeholder={`مقرر ${i + 1}`} value={r.name} onChange={e => setRow(i, { name: e.target.value })} />
                        <input className="azu-input azu-input-num" type="number" min="1" max="12" step="1" value={r.hours} title="الساعات" onChange={e => setRow(i, { hours: e.target.value })} />
                        <select className="azu-input" value={r.letter} title="التقدير" onChange={e => setRow(i, { letter: e.target.value })}>
                            {GRADES.map(gr => <option key={gr.letter} value={gr.letter}>{gr.letter} — {gr.ar}</option>)}
                        </select>
                        <button type="button" className="azu-calc-del" aria-label="حذف" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>×</button>
                    </div>)}
                </div>
                <button type="button" className="azu-btn-ghost" onClick={() => setRows(rs => [...rs, { name: '', hours: '3', letter: 'B' }])}>+ أضف مقرر</button>
            </div>

            <div className="azu-calc-card">
                <h3>لو عندك معدل سابق <small>(اختياري)</small></h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">الساعات المكتملة<input className="azu-input" type="number" min="0" value={priorHours} onChange={e => setPriorHours(e.target.value)} placeholder="مثال: 60" /></label>
                    <label className="azu-field">المعدل التراكمي الحالي<input className="azu-input" type="number" min="0" max="4" step="0.01" value={priorGpa} onChange={e => setPriorGpa(e.target.value)} placeholder="مثال: 2.85" /></label>
                </div>
            </div>

            <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>معدل الفصل (GPA)</span><strong>{semHours ? gpa.toFixed(2) : '—'}</strong><small>{semHours ? gradeFromGPA(gpa) : ''}</small></div>
                <div className="azu-calc-stat"><span>ساعات الفصل</span><strong>{semHours || '—'}</strong><small>ساعة معتمدة</small></div>
                <div className="azu-calc-stat"><span>المعدل التراكمي</span><strong>{(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}</strong><small>{(hasPrior || semHours) ? gradeFromGPA(cgpa) : ''}</small></div>
            </div>
        </>}

        {tab === 'target' && <>
            <div className="azu-calc-card">
                <h3>عايز توصل لتقدير معين؟</h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">المعدل التراكمي الحالي<input className="azu-input" type="number" min="0" max="4" step="0.01" value={tCgpa} onChange={e => setTCgpa(e.target.value)} placeholder="مثال: 2.50" /></label>
                    <label className="azu-field">الساعات المكتملة<input className="azu-input" type="number" min="0" value={tDone} onChange={e => setTDone(e.target.value)} placeholder="مثال: 60" /></label>
                    <label className="azu-field">الساعات القادمة<input className="azu-input" type="number" min="1" value={tPlanned} onChange={e => setTPlanned(e.target.value)} placeholder="مثال: 18" /></label>
                    <label className="azu-field">التقدير المستهدف
                        <select className="azu-input" value={tTarget} onChange={e => setTTarget(e.target.value)}>
                            <option value="4">ممتاز+ (4.00)</option>
                            <option value="3.7">ممتاز (3.70)</option>
                            <option value="2.7">جيد جدًا (2.70)</option>
                            <option value="2">جيد (2.00)</option>
                        </select>
                    </label>
                </div>
            </div>
            {p > 0 && g >= 0 && t > 0 && (tCgpa !== '' || tDone !== '') && <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>المعدل المطلوب في الساعات القادمة</span><strong>{isFinite(needed) ? needed.toFixed(2) : '—'}</strong><small>{isFinite(needed) && needed <= 4 && needed >= 0 ? gradeFromGPA(needed) : ''}</small></div>
                <div className="azu-calc-msg">
                    {!isFinite(needed) ? 'أدخل بياناتك عشان نحسب.' :
                        needed > 4 ? 'الهدف غير ممكن رياضيًا في الساعات دي — حتى لو جبت A في كل المواد. جرّب تزود عدد الساعات أو تخفض الهدف.' :
                        needed <= 0 ? 'مبروك — وصلت للهدف بالفعل! حافظ على معدلك.' :
                        needed > 3.3 ? 'هدف طموح — محتاج تقدير قريب من A في معظم المواد القادمة. خطط لمذاكرتك كويس.' :
                        'هدف واقعي وقابل للتحقيق — ركّز على المواد الأكبر ساعات لأنها الأكثر تأثيرًا في المعدل.'}
                </div>
            </div>}
        </>}

        <Reveal className="azu-speccard">
            <h3>سلم التقديرات المعتمد</h3>
            <div className="azu-calc-table-wrap">
                <table className="azu-calc-table">
                    <thead><tr><th>الرمز</th><th>النقاط</th><th>النسبة</th><th>التقدير</th></tr></thead>
                    <tbody>
                        {GRADES.map(gr => <tr key={gr.letter}>
                            <td><strong>{gr.letter}</strong></td>
                            <td>{gr.pts.toFixed(1)}</td>
                            <td>{gr.letter === 'F' ? 'أقل من 50%' : gr.min === 90 ? '90 – 100%' : `${gr.min}% – أقل من ${GRADES[GRADES.indexOf(gr) - 1].min}%`}</td>
                            <td>{gr.ar}</td>
                        </tr>)}
                    </tbody>
                </table>
            </div>
        </Reveal>

        <div className="azu-notice">
            <span className="azu-tag">تنبيه</span>
            <p>{CALC_NOTE}</p>
        </div>
    </section>;
}

/* --- Scientific Software Hub --- */

function SoftwareHub() {
    const [disc, setDisc] = React.useState<string>('all');
    const list = SOFTWARE.filter(s => disc === 'all' || s.disc === disc);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'مكتبة البرامج العلمية' }]} />
        <div className="azu-kicker">SCIENTIFIC SOFTWARE HUB</div>
        <h1 className="azu-title">مكتبة البرامج العلمية</h1>
        <p className="azu-lead">البرامج اللي محتاجها في تخصصك: تعريفها واستخداماتها ومتطلباتها وروابطها الرسمية ومصادر تعلمها.</p>
        <div className="azu-filters">
            <button type="button" className={`azu-filter${disc === 'all' ? ' is-on' : ''}`} onClick={() => setDisc('all')}>كل التخصصات</button>
            {SOFTWARE_DISCIPLINES.map(d => <button key={d.id} type="button" className={`azu-filter${disc === d.id ? ' is-on' : ''}`} onClick={() => setDisc(d.id)}>
                <Icon name={d.icon} size={15} /> {d.ar}
            </button>)}
        </div>
        <Reveal stagger className="azu-prog-grid">
            {list.map(s => <Link key={s.id} to={`/tools/software/${s.id}`} className="azu-prog">
                <span className="azu-prog-icon"><Icon name={s.icon} size={22} /></span>
                <span className="azu-prog-names">
                    <span className="azu-prog-ar">{s.name}</span>
                    <span className="azu-prog-en">{SOFTWARE_DISCIPLINES.find(d => d.id === s.disc)?.ar}</span>
                </span>
                <span className="azu-prog-facts">{s.about}</span>
                <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
            </Link>)}
        </Reveal>
    </section>;
}

function SoftwarePage({ soft }: { soft: Software }) {
    const d = SOFTWARE_DISCIPLINES.find(x => x.id === soft.disc);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'مكتبة البرامج', to: '/tools/software' }, { label: soft.name }]} />
        <div className="azu-kicker">SOFTWARE — {d?.ar}</div>
        <h1 className="azu-title">{soft.name}</h1>
        <Reveal stagger className="azu-progstats">
            <div className="azu-progstat"><Icon name={d?.icon || 'code'} size={22} /><div className="azu-progstat-label" dir="rtl">التخصص</div><div className="azu-progstat-value" dir="rtl">{d?.ar}</div></div>
            <div className="azu-progstat"><Icon name="extlink" size={22} /><div className="azu-progstat-label">الموقع الرسمي</div><div className="azu-progstat-value" dir="ltr">{soft.siteLabel}</div></div>
        </Reveal>
        <p className="azu-intro" dir="rtl">{soft.about}</p>
        <div className="azu-block">
            <div className="azu-minihead" dir="rtl">أهم الاستخدامات</div>
            <ul className="azu-ticks" dir="rtl">{soft.uses.map(u => <li key={u}>{u}</li>)}</ul>
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="rtl">التخصصات اللي محتاجاه</div>
            <div className="azu-chip-grid">{soft.specs.map(sp => <span key={sp} className="azu-chip2" dir="rtl">{sp}</span>)}</div>
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="rtl">متطلبات التشغيل</div>
            <p className="azu-note" dir="rtl">{soft.requirements}</p>
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="rtl">مصادر التعلم</div>
            <ul className="azu-ticks azu-links-list">{soft.learn.map(l => <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer">{l.label} <Icon name="extlink" size={13} /></a>
            </li>)}</ul>
        </div>
        <div className="azu-backrow">
            <a className="azu-btn azu-btn-primary" href={soft.site} target="_blank" rel="noreferrer"><Icon name="extlink" size={15} /> الموقع الرسمي</a>
            <Link to="/tools/software" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> كل البرامج</Link>
        </div>
    </section>;
}

function SimplePage({ kicker, title, icon, children }: { kicker: string; title: string; icon: string; children: React.ReactNode }) {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: title }]} />
        <div className="azu-kicker">{kicker}</div>
        <h1 className="azu-title">{title}</h1>
        <div className="azu-empty"><Icon name={icon} size={30} />{children}</div>
    </section>;
}


/* ---------- FAQ / Contact / Report ---------- */

const FAQS = [
    { q: 'إيه هي منصة AZU Science؟', a: 'منصة طلابية مستقلة بتجمع لطالب علوم الأزهر كل اللي محتاجه في مكان واحد: المواد والملفات الدراسية، الأدوات زي الحاسبة الأكاديمية، مكتبة البرامج العلمية، والفرص والأخبار.' },
    { q: 'هل المنصة تابعة للجامعة أو الكلية؟', a: 'لأ. AZU Science مبادرة طلابية مستقلة أسسها طالب من الكلية، ومش موقع رسمي لجامعة الأزهر ولا لكلية العلوم.' },
    { q: 'هل نتائج الحاسبة الأكاديمية رسمية؟', a: 'لأ، النتائج استرشادية بس. الحاسبة مبنية على النموذج المعتمد في لوائح الساعات المعتمدة، وقد تختلف تفاصيل لائحة كليتك أو برنامجك — التقدير الرسمي بييجي من شئون الكلية بس.' },
    { q: 'ليه ملفات المواد مكتوب عليها قريبًا؟', a: 'المنصة لسه في بدايتها، وشغالين على تجميع الامتحانات السابقة والمحاضرات وسلايدات الدكاترة وكتب الكلية لكل مادة، وهتتنزل تباعًا أول بأول.' },
    { q: 'ليه ممكن ألاقي فرق بين مواد قسمي والموجود على المنصة؟', a: 'بيانات المواد الحالية مأخوذة من لائحة علوم بنين القاهرة، وهي مشتركة مع باقي الكليات في معظم الأقسام — لو لقيت فرق في قسمك ابعتلنا من صفحة الإبلاغ عن مشكلة وهنراجعه.' },
    { q: 'إزاي أساعد في تطوير المنصة؟', a: 'أي ملفات أو امتحانات أو ملاحظات عندك لأي مادة بتفرق معانا كتير — ابعتلنا من صفحة تواصل معنا.' },
    { q: 'هل الموقع مجاني؟ وهل فيه حدود على الطالب؟', a: 'الموقع مجاني بالكامل ومفيش اشتراكات ولا باقات. مفيش حد على عدد استخدامات أي طالب. بس لو المساعد الذكي وصل للحد المشترك للخدمة المجانية هيظهرلك إنه غير متاح مؤقتًا وجرب بعد شوية.' },
    { q: 'إزاي أعمل حساب؟ والكود مش وصلني.', a: 'من صفحة تسجيل الدخول اعمل حساب بالإيميل، هيجيلك كود من 8 أرقام على الإيميل تكتبه في الصفحة. لو مجاش خلال دقيقة شوف فولدر Spam أو الرسائل غير المهمة. لو سجلت ومأكدتش الإيميل وجيت تسجل دخول، الموقع هيفتحلك خانة الكود تاني.' },
    { q: 'بياناتي بتتخزن فين؟ ومين يقدر يشوفها؟', a: 'مخطط المذاكرة بيتخزن على جهازك أنت بس. جداول المحاضرات والامتحانات بينزلها المشرفين وبتظهر للكل. بيانات الحساب بتتحفظ في قاعدة بيانات المنصة وبحماية صلاحيات، ومحدش من الطلاب يقدر يشوف بيانات طالب تاني.' },
    { q: 'إيه هو سباق المذاكرة؟ وهل لازم أشترك؟', a: 'اختياري تمامًا. مخطط المذاكرة شغال كامل من غير ما تنضم. لو انضميت بتختار اسم مستعار، وبيتسجل وقت المؤقت اللي شغلته بس. الأرقام دي دقايق مؤقت مش إثبات إنك ذاكرت فعلًا. لو عايز تنسحب وتتمسح بياناتك ابعت لنا من صفحة تواصل معنا.' },
    { q: 'إزاي أستخدم القاموس العلمي؟', a: 'من الأدوات افتح القاموس واختار القسم وابحث بالعربي أو الإنجليزي. التعريفات كتبناها كمسودة طلابية ولسه محتاجة مراجعة متخصصين، فلو لقيت خطأ ابعته من صفحة الإبلاغ عن مشكلة.' },
    { q: 'إزاي أبلغ عن خطأ أو أقترح حاجة؟', a: 'من صفحة الإبلاغ عن مشكلة أو تواصل معنا، أو على الإيميل darsh.nassar.cr7@gmail.com أو واتساب https://wa.me/201225728551' },
    { q: 'مين اللي بيدير المنصة؟', a: 'طالب من علوم الأزهر، وتقدر تعرف أكتر في صفحة About.' },
];

function FaqPage() {
    const [open, setOpen] = React.useState<number | null>(0);
    const faqs = faqList(useSite(), FAQS);
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
        <div className="azu-kicker">FAQ</div>
        <h1 className="azu-title">الأسئلة الشائعة</h1>
        <div className="azu-faq-list" dir="rtl" style={{ marginBottom: 20 }}>
            <h3 className="azu-subtitle">دليل الطالب الجديد في 4 خطوات</h3>
            <ol className="azu-faq-a" style={{ paddingInlineStart: 22 }}>
                <li>اختار كليتك وقسمك من صفحة <Link to="/academic">المقررات</Link> وشوف المواد والملفات المتاحة.</li>
                <li>نظم وقتك في <Link to="/tools/planner">مخطط المذاكرة</Link> (شغال من غير حساب)، وشوف جداول المحاضرات والامتحانات اللي بينزلها المشرفون في <Link to="/tools/schedule">الجدول</Link>.</li>
                <li>ابحث عن أي مصطلح في <Link to="/tools/dictionary">القاموس العلمي</Link>، وجرب <Link to="/tools/periodic">الجدول الدوري</Link> و<Link to="/tools/models">النماذج ثلاثية الأبعاد</Link>.</li>
                <li>اعمل حساب من صفحة تسجيل الدخول لو عايز تحفظ بياناتك، واسأل المساعد لو محتاج توجيه.</li>
            </ol>
        </div>
        <div className="azu-faq-list" dir="rtl">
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

function MessagePage({ kind }: { kind: 'contact' | 'report' }) {
    const isReport = kind === 'report';
    const [name, setName] = React.useState('');
    const [from, setFrom] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const site = useSite();
    const mail = siteText(site, 'contact.email').trim();
    const wa = siteText(site, 'contact.whatsapp').trim();
    const waLabel = siteText(site, 'contact.whatsapp_label').trim();
    const fb = siteText(site, 'contact.facebook').trim();
    const fbLabel = siteText(site, 'contact.facebook_label').trim();
    const note = siteText(site, 'contact.note').trim();
    const ready = mail !== '';
    const [state, setState] = React.useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
    /* Click + Enter handlers, never <form> submit: the File viewer iframe
       sandbox blocks form submissions (no allow-forms). */
    const mailto = () => {
        const subject = isReport ? 'بلاغ عن مشكلة — AZU Science' : 'رسالة من منصة AZU Science';
        const page = isReport ? `\n\nالصفحة: ${window.location.href}` : '';
        const body = `الاسم: ${name}\nالبريد: ${from}\n\n${msg}${page}`;
        window.location.href = `mailto:${mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };
    const submit = async () => {
        if (!ready || !name.trim() || !msg.trim() || state === 'sending') return;
        setState('sending');
        try {
            const r = await fetch('https://azu-science-agent.darshayoya.workers.dev/message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ kind, name: name.trim(), from: from.trim(), message: msg.trim(), page: isReport ? window.location.href : undefined }),
            });
            if (r.status === 503) { setState('idle'); mailto(); return; } // mail not wired yet
            if (!r.ok) { setState('error'); return; }
            setState('sent');
        } catch { setState('error'); }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') submit(); };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: isReport ? 'Report an Issue' : 'Contact Us' }]} />
        <div className="azu-kicker">{isReport ? 'REPORT AN ISSUE' : 'CONTACT US'}</div>
        <h1 className="azu-title" dir="rtl">{isReport ? 'الإبلاغ عن مشكلة' : 'تواصل معنا'}</h1>
        {ready && <div className="azu-contact-lines" dir="rtl">
            <p className="azu-contact-line"><Icon name="mail" size={16} /> <span>البريد الإلكتروني:</span> <a href={`mailto:${mail}`} dir="ltr">{mail}</a></p>
            {wa !== '' && <p className="azu-contact-line"><Icon name="whatsapp" size={16} /> <span>واتساب:</span> <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" dir="ltr">{waLabel || wa}</a></p>}
            {fb !== '' && <p className="azu-contact-line"><BrandIcon name="facebook" size={16} /> <span>فيسبوك:</span> <a href={fb} target="_blank" rel="noopener noreferrer" dir="ltr">{fbLabel || fb}</a></p>}
        </div>}
        {note !== '' && <p className="azu-note" dir="rtl">{note}</p>}
        <div className="azu-form" dir="rtl">
            <label className="azu-field">الاسم
                <input className="azu-input" value={name} onChange={e => setName(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">بريدك الإلكتروني (اختياري)
                <input className="azu-input" type="email" dir="ltr" value={from} onChange={e => setFrom(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">{isReport ? 'وصف المشكلة' : 'رسالتك'}
                <textarea className="azu-input azu-textarea" rows={5} value={msg} onChange={e => setMsg(e.target.value)} disabled={!ready} />
            </label>
            {state === 'sent' && <p className="azu-note" role="status">وصلت رسالتك، هنرد عليك قريبًا.</p>}
            {state === 'error' && <p className="azu-note" role="alert">تعذر الإرسال، جرّب مرة أخرى أو راسلنا على البريد مباشرة.</p>}
            {ready
                ? <button type="button" className="azu-btn azu-btn-primary" onClick={submit} disabled={state === 'sending' || state === 'sent' || !name.trim() || !msg.trim()}><Icon name="mail" size={15} /> {state === 'sending' ? 'جارٍ الإرسال...' : 'إرسال'}</button>
                : <span className="azu-tag">قريبًا</span>}
        </div>
    </section>;
}

/* One-shot banner after a confirmation-email link signs the student in. */
function ConfirmedBanner() {
    const session = useAuth();
    if (!session?.justConfirmed) return null;
    return <div className="azu-confirmed" dir="rtl" role="status">
        <Icon name="check" size={16} />
        <span>تم تأكيد بريدك الإلكتروني بنجاح. أهلًا بك في المنصة.</span>
        <button type="button" className="azu-iconbtn" aria-label="إغلاق" onClick={() => clearJustConfirmed()}><Icon name="close" size={15} /></button>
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
                document.title = txt && txt !== SITE_TITLE ? `${txt} | ${SITE_TITLE}` : `${SITE_TITLE} | منصة طلاب كلية العلوم جامعة الأزهر`;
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
    useRouteTitle();
    useAcad();
    const NEWS = mergeNews(useLiveNews(), STATIC_NEWS);
    const academicRoutes = FACULTIES.flatMap(f => [
        <Route key={`${f.id}`} path={`/academic/${f.id}`} element={<FacultyPage faculty={f} />} />,
        <Route key={`${f.id}-basic`} path={`/academic/${f.id}/basic`} element={<BasicDepartments faculty={f} />} />,
        <Route key={`${f.id}-special`} path={`/academic/${f.id}/special`} element={<SpecialPrograms faculty={f} />} />,
        ...programsFor(f.id).map(p => <Route key={`${f.id}-special-${p.id}`} path={`/academic/${f.id}/special/${p.id}`} element={<ProgramGate faculty={f} program={p} />} />),
        ...deptsFor(f.id).flatMap(d => [
            <Route key={`${f.id}-${d.id}`} path={`/academic/${f.id}/basic/${d.id}`} element={<DepartmentPage faculty={f} dept={d} />} />,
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
            <TopBar />
            <ConfirmedBanner />
            <TrackNotice />
            <MfaGate />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/academic" element={<Academic />} />
                {academicRoutes}
                <Route path="/tools" element={<ToolsHub />} />
                <Route path="/tools/calculator" element={<Calculator />} />
                <Route path="/tools/schedule" element={<ScheduleTool />} />
                <Route path="/tools/lab" element={<SectionGate k="lab"><LabPage /></SectionGate>} />
                <Route path="/tools/dictionary" element={<DictionaryPage />} />
                <Route path="/tools/periodic" element={<PeriodicTablePage />} />
                <Route path="/tools/models" element={<Models3DPage />} />
                <Route path="/tools/planner" element={<PlannerPage />} />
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
                {RESEARCH_DISCIPLINES.map(d => <Route key={d.id} path={`/research/discipline/${d.id}`} element={<ResearchDiscipline disc={d} />} />)}
                <Route path="/scholarships" element={<ScholarshipsHub />} />
                {SCH_SECTIONS.map(d => <Route key={d.id} path={`/scholarships/${d.id}`} element={<ScholarshipSection sec={d} />} />)}
                <Route path="/opportunities" element={<SectionGate k="opportunities"><OpportunitiesPage /></SectionGate>} />
                <Route path="/news" element={<section className="azu-section azu-flow">
                    <Crumb items={[{ label: 'Home', to: '/' }, { label: 'News' }]} />
                    <div className="azu-kicker">LATEST UPDATES</div>
                    <h1 className="azu-title">News &amp; Announcements</h1>
                    {NEWS.length === 0 && <div className="azu-empty"><Icon name="spark" size={26} /><p dir="rtl">مفيش أخبار منشورة لسه. الإعلانات الرسمية للمنصة هتظهر هنا أول ما تتنشر.</p></div>}
                    <Reveal stagger className="azu-news-grid">
                        {NEWS.map(n => <article key={n.title} className="azu-news-card">
                            {n.image ? <img className="azu-news-img" src={n.image} alt={n.imageAlt || ''} loading="lazy" /> : <PhotoSlot label="صورة الخبر — قريبًا" ratio="16 / 9" />}
                            <div className="azu-news-body">
                                <div className="azu-news-meta"><span className="azu-chip">{n.chip}</span><span className="azu-news-date" dir="rtl">{n.date}</span></div>
                                <div className="azu-news-title" dir="rtl">{n.title}</div>
                                <p className="azu-news-text" dir="rtl">{n.text}</p>
                                {n.points && <ul className="azu-ticks azu-news-points" dir="rtl">{n.points.map(x => <li key={x}>{x}</li>)}</ul>}
                                {n.source && <a className="azu-news-more" href={n.source.href} target="_blank" rel="noopener noreferrer" dir="rtl">{n.source.label} <Icon name="arrow" size={14} /></a>}
                            </div>
                        </article>)}
                    </Reveal>
                    
                </section>} />
                <Route path="/experiences" element={<SectionGate k="experiences"><ExperiencesPage /></SectionGate>} />
                <Route path="/community" element={<SectionGate k="community"><SimplePage kicker="COMMUNITY" title="Community" icon="users"><p>قريبًا.</p></SimplePage></SectionGate>} />
                <Route path="/about" element={<section className="azu-section azu-flow">
                    <Crumb items={[{ label: 'Home', to: '/' }, { label: 'About' }]} />
                    <div className="azu-kicker">ABOUT US</div>
                    <h2 className="azu-title">Built by Students. For Students.</h2>
                    <p className="azu-intro" dir="rtl">AZU Science منصة طلابية اتعملت عشان تسهّل الحياة الأكاديمية في كليات العلوم بجامعة الأزهر.</p>
                    <figure className="azu-about-photo">
                        <img src={aboutPhoto} alt="مصطفى محمود، مؤسس منصة AZU Science" loading="lazy" />
                        <figcaption dir="rtl">
                            <div className="azu-about-founders">مؤسس المنصة</div>
                            <div className="azu-about-names">مصطفى محمود<br />فيزياء ورياضيات</div>
                            <AboutHeart />
                        </figcaption>
                    </figure>
                    <p className="azu-intro azu-about-blurb" dir="rtl">من قلب كليات العلوم بجامعة الأزهر خرجت فكرة هذه المنصة على يد طالب من طلابها آمن بأن زملاءه يستحقون محتوى أقرب إليهم وأسهل وصولًا، فحمل على عاتقه بناءها وجمع ما يحتاجه الطالب في مكان واحد، لتبقى مبادرة طلابية خالصة: من الطلاب، وإليهم.</p>
                    <AboutComments />
                </section>} />
                <Route path="/signin" element={<AuthPage />} />
                <Route path="/account" element={<AuthPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/contact" element={<MessagePage kind="contact" />} />
                <Route path="/report" element={<MessagePage kind="report" />} />
                <Route path="/suggestions" element={<SuggestionsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/year-status" element={<YearStatusPage />} />
                <Route path="*" element={<SimplePage kicker="404" title="Page Not Found" icon="search"><p>الصفحة غير موجودة.</p><p><Link to="/" className="azu-btn azu-btn-outline">العودة للرئيسية</Link></p></SimplePage>} />
            </Routes>
            <Footer />
            <AgentChat />
        </div>
    </FileCard>;
}

/* ---------- No guests ---------- */

function GuestApp() {
    useRouteTitle();
    return <FileCard>
        <div className="azu-page">
            <header className="azu-topbar">
                <Link to="/" className="azu-brand">
                    <img src={logoImg} alt="AZU Science logo" className="azu-brand-logo" />
                    <span className="azu-brand-text">
                        <span className="azu-brand-name">AZU Science</span>
                        <span className="azu-brand-sub">The Student Platform for the Faculty of Science</span>
                    </span>
                </Link>
                <nav className="azu-nav" aria-label="Main">
                    <Link to="/contact">اتصل بنا</Link>
                    <Link to="/report">أبلغ عن مشكلة</Link>
                </nav>
            </header>
            <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/signin" element={<Welcome />} />
                <Route path="/contact" element={<MessagePage kind="contact" />} />
                <Route path="/report" element={<MessagePage kind="report" />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <footer className="azu-footer"><div className="azu-footer-bar"><RightsLine /><span><Link to="/contact">اتصل بنا</Link> · <Link to="/report">أبلغ عن مشكلة</Link></span></div></footer>
        </div>
    </FileCard>;
}

export function App() {
    const session = useAuth();
    if (!session) return <GuestApp />;
    if (session.user.status === 'suspended') return <FileCard><div className="azu-page"><Suspended /></div></FileCard>;
    if (!profileComplete(session.user)) return <FileCard><div className="azu-page"><CompleteProfile /></div></FileCard>;
    return <MemberApp />;
}
