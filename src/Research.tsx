import React from 'react';
import { readLang, t } from './i18n';
import { pickLang } from './labels';
import { DISC_AR, STAGE_AR, FORMAT_AR, TOOLFN_AR, CHECK_AR, JTYPE_AR, JOURNEY_AR, NOTE_AR } from './researchAr';
import { RES_AR } from './researchResAr';
const KIND_LOOKUP: Record<string, { ar: string; en: string } | undefined> = KIND_LABEL;
const ACCESS_LOOKUP: Record<string, { ar: string; en: string } | undefined> = ACCESS_LABEL;
const kLabel = (k: string) => { const key = 'rh.k_' + k; const v = t(key); return v === key ? (KIND_LOOKUP[k]?.en || k) : v; };
const aLabel = (a: string) => { const key = 'rh.a_' + a; const v = t(key); return v === key ? (ACCESS_LOOKUP[a]?.en || a) : v; };
const discName = (id: string, fallback: string) => pickLang(fallback, DISC_AR[id]?.name || fallback);
const discBlurb = (id: string, fallback: string) => pickLang(fallback, DISC_AR[id]?.blurb || fallback);
import { Link, useParams } from '@app/router';
import { Icon } from './Icon';
import { Reveal, Crumb } from './ui';
import {
    RESEARCH_DISCIPLINES, RESOURCES, ACADEMY_STAGES, ACADEMY_FORMATS, TOOL_FUNCTIONS,
    JOURNAL_CHECKS, JOURNAL_TYPES, JOURNEY, FEATURED_IDS, ACCESS_LABEL, LEVEL_LABEL, KIND_LABEL,
    discAr, discById, resourceById, searchResearch, COURSES, COURSE_TOPIC, COURSE_LANG,
} from './research';
import type { Resource, ResKind, ResAccess, Discipline, CourseLang } from './research';
import './strings_rh';

/* ---------- Small pieces ---------- */

function KindBadge({ k }: { k: ResKind }) {
    const l = KIND_LABEL[k];
    return <span className={`azu-rh-badge azu-rh-kind ${l.cls}`}>{pickLang(l.en, l.ar)}</span>;
}

function AccessBadge({ a }: { a: ResAccess }) {
    const l = ACCESS_LABEL[a];
    return <span className={`azu-rh-badge ${l.cls}`}>{pickLang(l.en, l.ar)}</span>;
}

function LevelBadge({ l }: { l: 'beginner' | 'intermediate' | 'advanced' }) {
    const x = LEVEL_LABEL[l];
    return <span className={`azu-rh-badge azu-rh-level ${x.cls}`}>{pickLang(x.en, x.ar)}</span>;
}

function ResCard({ r, withUses = false }: { r: Resource; withUses?: boolean }) {
    return <div className="azu-rh-res">
        <div className="azu-rh-res-top">
            <span className="azu-rh-res-icon"><Icon name={KIND_LABEL[r.kind].icon} size={20} /></span>
            <div className="azu-rh-res-names">
                <span className="azu-rh-res-name">{r.name}</span>
                <span className="azu-rh-res-ar" dir="auto">{r.ar}</span>
            </div>
        </div>
        <div className="azu-rh-badges">
            <KindBadge k={r.kind} />
            <AccessBadge a={r.access} />
            <LevelBadge l={r.level} />
        </div>
        <p className="azu-rh-res-about" dir="auto">{pickLang(r.about, RES_AR[r.id]?.about)}</p>
        <div className="azu-rh-res-disc" dir="auto">
            <Icon name="target" size={13} />
            {r.disc.length ? r.disc.map((x) => discName(x, discById(x)?.en || discAr(x))).join(' · ') : t('sw.all_fields')}
        </div>
        {withUses && r.uses.length > 0 && <ul className="azu-ticks azu-rh-uses" dir="auto">{(RES_AR[r.id]?.uses || r.uses).map(u => <li key={u}>{u}</li>)}</ul>}
        {r.note && <p className="azu-rh-res-note" dir="auto">{pickLang(r.note, NOTE_AR[r.note])}</p>}
        <a className="azu-rh-visit" href={r.url} target="_blank" rel="noreferrer">
            {t('rh.visit')} <Icon name="extlink" size={13} />
        </a>
    </div>;
}

/* ---------- Hero search ---------- */

function HubSearch() {
    const [q, setQ] = React.useState('');
    const hits = React.useMemo(() => searchResearch(q, 7), [q]);
    return <div className="azu-rh-search">
        <div className="azu-rh-searchbar">
            <Icon name="search" size={18} />
            <input className="azu-rh-searchinput" dir="auto" value={q} onChange={e => setQ(e.target.value)}
                placeholder={t('rh.search_ph')} aria-label={t('rh.search_aria')} />
            {q !== '' && <button type="button" className="azu-rh-searchclear" aria-label="Clear the search" onClick={() => setQ('')}>
                <Icon name="close" size={14} />
            </button>}
        </div>
        {q.trim() !== '' && <div className="azu-rh-hits">
            {hits.length === 0
                ? <div className="azu-rh-hit-empty" dir="auto">No matching results. Try another word, like "PubMed" or "data analysis".</div>
                : hits.map(h => <Link key={h.id} to={h.to} className="azu-rh-hit">
                    <span className="azu-rh-hit-k">{h.kind}</span>
                    <span className="azu-rh-hit-t">{h.title}</span>
                    <span className="azu-rh-hit-s" dir="auto">{h.sub}</span>
                </Link>)}
        </div>}
    </div>;
}

/* ---------- 1. Hub ---------- */

const HUB_SECTIONS = [
    { to: '/research/academy', icon: 'cap', en: 'Research Academy', ar: 'Research Academy', text: 'A step-by-step path of 7 stages, from "what is scientific research" to publishing and research ethics.' },
    { to: '/research/resources', icon: 'database', en: 'Scientific Resources', ar: 'Sources and platforms', text: 'A library across 9 fields: databases, research repositories, data sources and journals.' },
    { to: '/research/tools', icon: 'code', en: 'Research Tools', ar: 'Researcher tools', text: 'Tools for discovering research, managing references, academic writing, data analysis and charts.' },
    { to: '/research/journals', icon: 'journal', en: 'Scientific Journals', ar: 'Journals and magazines', text: 'Learn the difference between a peer-reviewed journal and a preprint, and check any journal before you publish.' },
    { to: '/tools/software', icon: 'flask', en: 'Scientific Software Hub', ar: 'Science software library', text: 'A guide to the software used in each field: what it is, what it is used for, and its official links (also in Tools).' },
];


const HUB_AR: Record<string, { title: string; text: string }> = {
    '/research/academy': { title: 'أكاديمية البحث', text: 'مسار متدرج من 7 مراحل، من "إيه هو البحث العلمي" لحد النشر وأخلاقيات البحث.' },
    '/research/resources': { title: 'المصادر العلمية', text: 'مكتبة على 9 مجالات: قواعد بيانات، مستودعات أبحاث، مصادر بيانات، ومجلات.' },
    '/research/tools': { title: 'أدوات الباحث', text: 'أدوات لاكتشاف الأبحاث، وإدارة المراجع، والكتابة الأكاديمية، وتحليل البيانات والرسوم.' },
    '/research/journals': { title: 'المجلات والدوريات', text: 'اعرف الفرق بين مجلة محكمة ومسودة أولية، واتأكد من أي مجلة قبل ما تنشر.' },
    '/tools/software': { title: 'مكتبة برامج العلوم', text: 'دليل البرامج المستخدمة في كل مجال: إيه هي، وبتتستخدم في إيه، ولينكاتها الرسمية (موجودة كمان في الأدوات).' },
};

export function ResearchHub() {
    return <section className="azu-section azu-flow">
        <div className="azu-rh-hero">
            <div className="azu-rh-hero-inner">
                <div className="azu-kicker azu-kicker-light">{t('rh.k_hub')}</div>
                <h1 className="azu-rh-title">{t('rh.t_hub')}</h1>
                <div className="azu-rh-sub">{t('rh.sub_hub')}</div>
                <p className="azu-rh-text" dir="auto">{t('rh.text_hub')}</p>
                <HubSearch />
                <div className="azu-rh-quick">
                    <Link to="/research/academy" className="azu-btn azu-btn-primary">{t('rh.start_academy')} <Icon name="arrow" size={15} /></Link>
                    <Link to="/research/resources" className="azu-btn azu-btn-ghost">{t('rh.explore_lib')}</Link>
                </div>
            </div>
        </div>

        <Reveal stagger className="azu-rh-secgrid">
            {HUB_SECTIONS.map(s => <Link key={s.to} to={s.to} className="azu-rh-sec">
                <span className="azu-rh-sec-icon"><Icon name={s.icon} size={24} /></span>
                {readLang() === 'en' && <span className="azu-rh-sec-en">{s.en}</span>}
                <span className="azu-rh-sec-ar" dir="auto">{pickLang(s.ar, HUB_AR[s.to]?.title)}</span>
                <span className="azu-rh-sec-text" dir="auto">{pickLang(s.text, HUB_AR[s.to]?.text)}</span>
                <span className="azu-rh-sec-go">{t('rh.enter')} <Icon name="arrow" size={14} /></span>
            </Link>)}
        </Reveal>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_disc')}</div>
            <h2 className="azu-title">{t('rh.t_disc')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_disc')}</p>
        </div>
        <Reveal stagger className="azu-rh-discgrid">
            {RESEARCH_DISCIPLINES.map(d => <Link key={d.id} to={`/research/discipline/${d.id}`} className="azu-rh-disc">
                <span className="azu-rh-disc-icon"><Icon name={d.icon} size={22} /></span>
                <span className="azu-rh-disc-ar" dir="auto">{discName(d.id, d.en)}</span>
                <span className="azu-rh-disc-en">{d.en}</span>
                <span className="azu-rh-disc-text" dir="auto">{discBlurb(d.id, d.blurb)}</span>
                <span className="azu-rh-disc-count">{t('rh.sources_n', { n: RESOURCES.filter(r => inDisc(r, d.id)).length })}</span>
            </Link>)}
        </Reveal>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_feat')}</div>
            <h2 className="azu-title">{t('rh.t_feat')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_feat')}</p>
        </div>
        <Reveal stagger className="azu-rh-resgrid">
            {FEATURED_IDS.map(id => resourceById(id)).filter((r): r is Resource => !!r).map(r => <ResCard key={r.id} r={r} />)}
        </Reveal>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_start')}</div>
            <h2 className="azu-title">{t('rh.t_start')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_start')}</p>
        </div>
        <Reveal stagger className="azu-rh-journey">
            {JOURNEY.map((j, ji) => <div key={j.n} className="azu-rh-step">
                <span className="azu-rh-step-n">{j.n}</span>
                <span className="azu-rh-step-title" dir="auto">{pickLang(j.title, JOURNEY_AR[ji]?.title || j.title)}</span>
                <p className="azu-rh-step-text" dir="auto">{pickLang(j.text, JOURNEY_AR[ji]?.text || j.text)}</p>
                <Link to={j.to} className="azu-rh-step-go">{pickLang(j.cta, JOURNEY_AR[ji]?.cta || j.cta)} <Icon name="arrow" size={13} /></Link>
            </div>)}
        </Reveal>

        <div className="azu-notice">
            <span className="azu-tag" dir="auto">{pickLang('Learn · Explore · Research', 'اتعلّم · استكشف · ابحث')}</span>
            <p dir="auto">{pickLang(
                'Section philosophy: learn the basics of research, explore the specialised sources, then use the tools while carrying out your own research.',
                'فلسفة القسم: اتعلّم أساسيات البحث، واستكشف المصادر المتخصصة، وبعدين استخدم الأدوات وإنت بتعمل بحثك بنفسك.',
            )}</p>
        </div>
    </section>;
}

function CoursesSection() {
    const [lang, setLang] = React.useState<'all' | CourseLang>('all');
    const [lvl, setLvl] = React.useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
    const list = COURSES.filter(c => (lang === 'all' || c.lang === lang || c.lang === 'both') && (lvl === 'all' || c.level === lvl));
    const langs: { id: 'all' | CourseLang; t: string }[] = [{ id: 'all', t: 'All' }, { id: 'ar', t: 'Arabic' }, { id: 'en', t: 'English' }];
    const lvls: { id: 'all' | 'beginner' | 'intermediate' | 'advanced'; t: string }[] = [
        { id: 'all', t: 'All levels' }, { id: 'beginner', t: 'Beginner' }, { id: 'intermediate', t: 'Intermediate' }, { id: 'advanced', t: 'Advanced' },
    ];
    return <div id="courses" className="azu-rh-courses">
        <div className="azu-kicker">{t('rh.k_courses')}</div>
        <h3 className="azu-title azu-rh-subtitle">{t('rh.t_courses')}</h3>
        <p className="azu-intro" dir="auto">
            {pickLang("Selected courses in scientific research skills. I opened each course's official page and checked the free-access terms myself. If a certificate is paid or access is time-limited, that is written on the card.", 'كورسات مختارة في مهارات البحث العلمي. فتحت الصفحة الرسمية لكل كورس وتأكدت من شروط الوصول المجاني بنفسي. ولو الشهادة بفلوس أو الوصول محدود بمدة، ده مكتوب على الكارت.')}
        </p>
        <div className="azu-rh-filterrow" dir="auto">
            {langs.map(x => <button key={x.id} type="button" className={`azu-rh-fchip${lang === x.id ? ' is-on' : ''}`} onClick={() => setLang(x.id)}>{pickLang(x.t, x.id === 'all' ? 'الكل' : x.id === 'ar' ? 'عربي' : 'إنجليزي')}</button>)}
            <span className="azu-rh-fsep" />
            {lvls.map(x => <button key={x.id} type="button" className={`azu-rh-fchip${lvl === x.id ? ' is-on' : ''}`} onClick={() => setLvl(x.id)}>{pickLang(x.t, x.id === 'all' ? 'كل المستويات' : x.id === 'beginner' ? 'مبتدئ' : x.id === 'intermediate' ? 'متوسط' : 'متقدم')}</button>)}
        </div>
        {list.length === 0 && <p className="azu-note" dir="auto">{pickLang('No courses match these filters yet.', 'مفيش كورسات مطابقة للفلاتر دي لسه.')}</p>}
        <div className="azu-rh-courselist">
            {list.map(c => <div key={c.id} className="azu-rh-res azu-rh-course">
                <div className="azu-rh-res-top">
                    <span className="azu-rh-res-icon"><Icon name="cap" size={20} /></span>
                    <div className="azu-rh-res-names">
                        <span className="azu-rh-res-name" dir="auto">{c.title}</span>
                        <span className="azu-rh-res-ar" dir="auto">{c.providerAr} · {c.provider}</span>
                    </div>
                </div>
                <div className="azu-rh-badges">
                    <span className="azu-rh-badge azu-rh-kind is-k-index">{COURSE_LANG[c.lang]}</span>
                    <AccessBadge a={c.access} />
                    <LevelBadge l={c.level} />
                </div>
                <p className="azu-rh-res-about" dir="auto">{pickLang(c.about, RES_AR[c.id]?.about)}</p>
                <div className="azu-rh-res-disc" dir="auto"><Icon name="target" size={13} />{COURSE_TOPIC[c.topic]}</div>
                <p className="azu-rh-res-note" dir="auto">{pickLang(c.note, NOTE_AR[c.note])}</p>
                <a className="azu-rh-visit" href={c.url} target="_blank" rel="noreferrer">Open Course <Icon name="extlink" size={13} /></a>
            </div>)}
        </div>
    </div>;
}

/* ---------- 2. Academy ---------- */

export function ResearchAcademy() {
    const [open, setOpen] = React.useState<string>('intro');
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }, { label: t('rh.crumb_academy') }]} />
        <div className="azu-kicker">{t('rh.k_academy')}</div>
        <h1 className="azu-title">{t('rh.t_academy')}</h1>
        <p className="azu-intro" dir="auto">{t('rh.text_academy')}</p>
        {/* زرار بيمرر لقسم الكورسات جوه نفس الصفحة. كان لينك href="#courses"، والـHashRouter
            كان بيقراه مسار (وسط كليك أو فتح في تاب جديد) فيطلع صفحة 404. */}
        <p dir="auto"><button type="button" className="azu-rh-visit azu-rh-jump" onClick={() => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' })}>{t('rh.courses')} <Icon name="down" size={13} /></button></p>
        <div className="azu-rh-levels">
            {(Object.keys(LEVEL_LABEL) as ('beginner' | 'intermediate' | 'advanced')[]).map(l => <span key={l} className="azu-rh-levelkey">
                <LevelBadge l={l} /> <span dir="auto">{l === 'beginner' ? t('rh.lvl_beginner') : l === 'intermediate' ? t('rh.lvl_inter') : t('rh.lvl_adv')}</span>
            </span>)}
        </div>
        <div className="azu-rh-stages">
            {ACADEMY_STAGES.map(s => <div key={s.id} className={`azu-rh-stage${open === s.id ? ' is-open' : ''}`}>
                <button type="button" className="azu-rh-stage-q" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? '' : s.id)}>
                    <span className="azu-rh-stage-n">{s.n}</span>
                    <span className="azu-rh-stage-names">
                        <span className="azu-rh-stage-ar" dir="auto">{pickLang(s.ar, STAGE_AR[s.id]?.title || s.ar)}</span>
                        <span className="azu-rh-stage-en">{s.en}</span>
                    </span>
                    <LevelBadge l={s.level} />
                    <Icon name="down" size={16} />
                </button>
                {open === s.id && <div className="azu-rh-stage-body">
                    <div className="azu-minihead" dir="auto">{t('rh.m_content')}</div>
                    <ul className="azu-ticks" dir="auto">{(STAGE_AR[s.id]?.bullets || s.bullets).map(b => <li key={b}>{b}</li>)}</ul>
                    <div className="azu-rh-outcome" dir="auto"><strong>{t('rh.result')}</strong> {pickLang(s.outcome, STAGE_AR[s.id]?.outcome || s.outcome)}</div>
                </div>}
            </div>)}
        </div>

        <CoursesSection />

        <div className="azu-rh-twocol">
            <div className="azu-block">
                <div className="azu-minihead" dir="auto">{t('rh.m_present')}</div>
                <ul className="azu-ticks" dir="auto">{ACADEMY_FORMATS.map((f, fi) => <li key={f}>{pickLang(f, FORMAT_AR[fi] || f)}</li>)}</ul>
            </div>
            <div className="azu-block">
                <div className="azu-minihead" dir="auto">{t('rh.m_learn')}</div>
                <ul className="azu-ticks azu-links-list" dir="auto">
                    {['inasp', 'coursera', 'edraak', 'rwaq'].map(id => resourceById(id)).filter((r): r is Resource => !!r)
                        .map(r => <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.ar} — {r.name} <Icon name="extlink" size={13} /></a></li>)}
                </ul>
                <p className="azu-note" dir="auto">Check any course before you rely on it: level, language and access terms.</p>
            </div>
        </div>
    </section>;
}

/* ---------- 3. Library ---------- */

const KINDS: ResKind[] = ['database', 'repository', 'data', 'publisher', 'tool', 'index', 'course', 'opportunity'];
const ACCESSES: ResAccess[] = ['free', 'subscription'];
const inDisc = (r: Resource, d: string) => d === 'all' || r.disc.length === 0 || r.disc.includes(d);

export function ResearchLibrary() {
    const [disc, setDisc] = React.useState('all');
    const [kind, setKind] = React.useState<'all' | ResKind>('all');
    const [access, setAccess] = React.useState<'all' | ResAccess>('all');
    const [q, setQ] = React.useState('');

    const list = RESOURCES.filter(r =>
        inDisc(r, disc) &&
        (kind === 'all' || r.kind === kind) &&
        (access === 'all' || r.access === access) &&
        (q.trim() === '' || `${r.name} ${r.ar} ${r.about} ${r.disc.map(discAr).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))
    );

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }, { label: t('rh.crumb_res') }]} />
        <div className="azu-kicker">{t('rh.k_lib')}</div>
        <h1 className="azu-title">{t('rh.t_lib')}</h1>
        <p className="azu-intro" dir="auto">{t('rh.text_lib')}</p>

        <div className="azu-rh-filterbar">
            <div className="azu-rh-searchbar azu-rh-searchbar-inline">
                <Icon name="search" size={17} />
                <input className="azu-rh-searchinput" dir="auto" value={q} onChange={e => setQ(e.target.value)} placeholder={t('rh.search_lib_ph')} aria-label={t('rh.search_lib_aria')} />
                {q !== '' && <button type="button" className="azu-rh-searchclear" aria-label="Clear" onClick={() => setQ('')}><Icon name="close" size={14} /></button>}
            </div>
            <div className="azu-rh-count">{t('rh.count_sources', { n: list.length })}</div>
        </div>

        <div className="azu-rh-filtergroup">
            <span className="azu-rh-filterlabel">{pickLang('Specialty', 'التخصص')}</span>
            <div className="azu-filters">
                <button type="button" className={`azu-filter${disc === 'all' ? ' is-on' : ''}`} onClick={() => setDisc('all')}>{t('rh.all_fields')}</button>
                {RESEARCH_DISCIPLINES.map(d => <button key={d.id} type="button" className={`azu-filter${disc === d.id ? ' is-on' : ''}`} onClick={() => setDisc(d.id)}>
                    <Icon name={d.icon} size={14} /> {discName(d.id, d.en)}
                </button>)}
            </div>
        </div>

        <div className="azu-rh-filtergroup">
            <span className="azu-rh-filterlabel">{pickLang('Source type', 'نوع المصدر')}</span>
            <div className="azu-filters">
                <button type="button" className={`azu-filter${kind === 'all' ? ' is-on' : ''}`} onClick={() => setKind('all')}>{pickLang('All types', 'كل الأنواع')}</button>
                {KINDS.map(k => <button key={k} type="button" className={`azu-filter${kind === k ? ' is-on' : ''}`} onClick={() => setKind(k)}>{kLabel(k)}</button>)}
            </div>
        </div>

        <div className="azu-rh-filtergroup">
            <span className="azu-rh-filterlabel">{pickLang('How it is accessed', 'طريقة الوصول')}</span>
            <div className="azu-filters">
                <button type="button" className={`azu-filter${access === 'all' ? ' is-on' : ''}`} onClick={() => setAccess('all')}>{pickLang('All', 'الكل')}</button>
                {ACCESSES.map(a => <button key={a} type="button" className={`azu-filter${access === a ? ' is-on' : ''}`} onClick={() => setAccess(a)}>{aLabel(a)}</button>)}
            </div>
        </div>

        {list.length === 0
            ? <div className="azu-rh-empty" dir="auto">
                <Icon name="search" size={26} />
                <p>{pickLang('No sources match these filters. Try removing a filter or changing the field.', 'مفيش مصادر مطابقة للفلاتر دي. شيل فلتر أو غيّر التخصص.')}</p>
            </div>
            : <Reveal stagger className="azu-rh-resgrid">{list.map(r => <ResCard key={r.id} r={r} />)}</Reveal>}

        <div className="azu-notice">
            <span className="azu-tag">Adding criteria</span>
            <p dir="auto">
                Every source must belong to a trusted scientific body, the link must go to the official site, and the entry must state the kind of access (free/open/subscription/account),
                and we never present a platform as fully free if part of its services is paid. Links are reviewed periodically.
            </p>
        </div>
    </section>;
}

/* ---------- 4. Tools ---------- */

export function ResearchTools() {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }, { label: t('rh.crumb_tools') }]} />
        <div className="azu-kicker">{t('rh.k_tools')}</div>
        <h1 className="azu-title">{t('rh.t_tools')}</h1>
        <p className="azu-intro" dir="auto">
            {t('rh.tools_intro')}
        </p>
        {TOOL_FUNCTIONS.map(f => {
            const items = f.ids.map(id => resourceById(id)).filter((r): r is Resource => !!r);
            if (!items.length) return null;
            return <div key={f.id} className="azu-block">
                <div className="azu-rh-fnhead">
                    {readLang() === 'en' && <span className="azu-rh-fn-en">{f.en}</span>}
                    <span className="azu-rh-fn-ar" dir="auto">{pickLang(f.ar, TOOLFN_AR[f.id]?.name || f.ar)}</span>
                    <span className="azu-rh-fn-note" dir="auto">{pickLang(f.note, TOOLFN_AR[f.id]?.note || f.note)}</span>
                </div>
                <Reveal stagger className="azu-rh-resgrid">{items.map(r => <ResCard key={r.id} r={r} />)}</Reveal>
            </div>;
        })}
        <div className="azu-notice">
            <span className="azu-tag">Software for the field</span>
            <p dir="auto">Looking for analysis or simulation software for your field (R, Python, SPSS and others)? See the <Link to="/tools/software">Science software library</Link>.</p>
        </div>
        <div className="azu-notice">
            <span className="azu-tag">Tip</span>
            <p dir="auto">Start with Google Scholar for discovery and Zotero for collecting references. Both are free and make a big difference to how your research ranks.</p>
        </div>
    </section>;
}

/* ---------- 5. Journals ---------- */

export function ResearchJournals() {
    const indexes = RESOURCES.filter(r => r.kind === 'index');
    const publishers = RESOURCES.filter(r => r.kind === 'publisher');
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }, { label: t('rh.crumb_journals') }]} />
        <div className="azu-kicker">{t('rh.k_journals')}</div>
        <h1 className="azu-title">{t('rh.t_journals')}</h1>
        <p className="azu-intro" dir="auto">{t('rh.text_journals')}</p>

        <Reveal stagger className="azu-rh-typegrid">
            {JOURNAL_TYPES.map(jt => <div key={jt.en} className="azu-rh-type">
                <span className="azu-rh-type-ar" dir="auto">{pickLang(jt.ar, (JTYPE_AR[jt.en] || jt.ar).split(':')[0])}</span>
                {readLang() === 'en' && <span className="azu-rh-type-en">{jt.en}</span>}
                <p className="azu-rh-type-text" dir="auto">{pickLang(jt.text, (JTYPE_AR[jt.en] || jt.text).split(':').slice(1).join(':').trim() || jt.text)}</p>
            </div>)}
        </Reveal>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_submit')}</div>
            <h2 className="azu-title">{t('rh.t_submit')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_submit')}</p>
        </div>
        <div className="azu-rh-checks">
            {JOURNAL_CHECKS.map((c, i) => <div key={c.q} className="azu-rh-check">
                <span className="azu-rh-check-n"><Icon name="check" size={13} /></span>
                <div>
                    <div className="azu-rh-check-q" dir="auto">{i + 1}. {pickLang(c.q, CHECK_AR[i]?.q || c.q)}</div>
                    <p className="azu-rh-check-a" dir="auto">{pickLang(c.a, CHECK_AR[i]?.a || c.a)}</p>
                </div>
            </div>)}
        </div>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_verify')}</div>
            <h2 className="azu-title">{t('rh.t_verify')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_verify')}</p>
        </div>
        <Reveal stagger className="azu-rh-resgrid">{indexes.map(r => <ResCard key={r.id} r={r} withUses />)}</Reveal>

        <div className="azu-rh-head">
            <div className="azu-kicker">{t('rh.k_pub')}</div>
            <h2 className="azu-title">{t('rh.t_pub')}</h2>
            <p className="azu-lead" dir="auto">{t('rh.l_pub')}</p>
        </div>
        <Reveal stagger className="azu-rh-resgrid">{publishers.map(r => <ResCard key={r.id} r={r} />)}</Reveal>
    </section>;
}

/* ---------- 6. Discipline ---------- */

const KIND_ORDER: ResKind[] = ['database', 'repository', 'data', 'publisher', 'tool', 'index', 'course', 'opportunity'];

/* الراوت بيمرّر المعرّف بس، والتخصص بيتجاب من بيانات البحث نفسها —
   عشان البيانات تفضل في شانك البحث ومتتحمّلش مع الصفحة الرئيسية. */
export function ResearchDisciplineById() {
    const { id } = useParams();
    const disc = RESEARCH_DISCIPLINES.find((d) => d.id === id);
    if (!disc) return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }]} />
        <p className="azu-admin-note">{t('rh.disc_missing')}</p>
    </section>;
    return <ResearchDiscipline disc={disc} />;
}

export function ResearchDiscipline({ disc }: { disc: Discipline }) {
    const mine = RESOURCES.filter(r => r.disc.includes(disc.id));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('rh.crumb_research'), to: '/research' }, { label: t('rh.crumb_res'), to: '/research/resources' }, { label: discName(disc.id, disc.en) }]} />
        <div className="azu-rh-dishero">
            <span className="azu-rh-dishero-icon"><Icon name={disc.icon} size={30} /></span>
            <div>
                <div className="azu-rh-dishero-ar" dir="auto">{discName(disc.id, disc.ar)}</div>
                <div className="azu-rh-dishero-en">{disc.en}</div>
                <p className="azu-rh-dishero-text" dir="auto">{discBlurb(disc.id, disc.blurb)}</p>
            </div>
        </div>

        {KIND_ORDER.map(k => {
            const items = mine.filter(r => r.kind === k);
            if (!items.length) return null;
            return <div key={k} className="azu-block">
                <div className="azu-minihead" dir="auto">{kLabel(k)}</div>
                <Reveal stagger className="azu-rh-resgrid">{items.map(r => <ResCard key={r.id} r={r} withUses />)}</Reveal>
            </div>;
        })}

        <div className="azu-block">
            <div className="azu-minihead" dir="auto">{t('rh.m_any')}</div>
            <Reveal stagger className="azu-rh-resgrid">
                {['google-scholar', 'zotero', 'overleaf', 'inasp'].map(id => resourceById(id)).filter((r): r is Resource => !!r).map(r => <ResCard key={r.id} r={r} />)}
            </Reveal>
        </div>

        <div className="azu-backrow">
            <Link to="/research/resources" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> {t('rh.all_sources')}</Link>
            <Link to="/research" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> {t('rh.hub')}</Link>
        </div>
    </section>;
}
