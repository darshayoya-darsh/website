import React from 'react';
import { Link } from '@app/router';
import { Crumb } from './ui';
import { t, useLang } from './i18n';
import { pickLang, pickList } from './labels';
import { OPP_AR, OPP_SECTION_AR, OPP_STATE_AR2, OPP_VIEW_AR, CAREER_AR } from './ar3';
import {
    OPP_SECTIONS, OPP_STATE_AR, CAREER_GUIDES, oppState, daysLeft, todayCairo, useOpps, isHttps,
    type OppRow, type OppSection, type OppState,
} from './opportunities';

/* Public Opportunities page. Content comes only from the database (super admin publishes after
   checking an official source). Nothing is invented here: no rows means an honest empty state. */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fmtDate = (iso: string | null) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    const d = Number(m[3]), mo = Number(m[2]) - 1, y = m[1];
    return pickLang(`${d} ${MONTHS[mo]} ${y}`, `${d} ${MONTHS_AR[mo]} ${y}`);
};
/* Days left, said the way a student would say it. */
const leftText = (left: number) => pickLang(
    left === 0 ? 'today' : `${left} day${left === 1 ? '' : 's'} left`,
    left === 0 ? OPP_AR.today : left === 1 ? OPP_AR.dayLeft : OPP_AR.daysLeft.replace('{n}', String(left)),
);

type View = 'active' | 'apply' | 'upcoming' | 'review' | 'closed';
const VIEWS: { id: View; ar: string }[] = [
    { id: 'active', ar: 'Active' }, { id: 'apply', ar: 'Open to apply' }, { id: 'upcoming', ar: 'Coming soon' },
    { id: 'review', ar: 'Check the source' }, { id: 'closed', ar: 'Closed (archive)' },
];
const viewMatch = (v: View, s: OppState) =>
    v === 'active' ? s !== 'closed' : v === 'apply' ? s === 'open' || s === 'closing' : v === 'upcoming' ? s === 'upcoming' : v === 'review' ? s === 'review' : s === 'closed';
type Sort = 'close' | 'new';

function StateBadge({ s }: { s: OppState }) {
    useLang();
    return <span className={`azu-opp-badge is-${s}`}>{pickLang(OPP_STATE_AR[s], OPP_STATE_AR2[s])}</span>;
}

function OppCard({ r, today }: { r: OppRow; today: string }) {
    useLang();
    const s = oppState(r, today);
    const left = daysLeft(r.closes_at, today);
    return <article className="azu-opp-card" dir="auto">
        <div className="azu-opp-head">
            <StateBadge s={s} />
            {r.kind && <span className="azu-opp-kind">{r.kind}</span>}
        </div>
        <h3 className="azu-opp-title">{r.title}</h3>
        <div className="azu-opp-org">{r.org}{r.alumni_id ? <span className="azu-comm-pill is-open" style={{ marginInlineStart: 8 }}>{pickLang('Posted by a graduate', 'منشورة من خريج')}</span> : null}</div>
        <p className="azu-opp-desc">{r.description}</p>
        <dl className="azu-opp-meta">
            {r.specialties.length > 0 && <><dt>{pickLang('Specialties', OPP_AR.specialties)}</dt><dd>{r.specialties.join(', ')}</dd></>}
            {r.audience && <><dt>{pickLang('Who it is for', OPP_AR.who)}</dt><dd>{r.audience}</dd></>}
            {r.conditions && <><dt>{pickLang('Conditions', OPP_AR.conditions)}</dt><dd>{r.conditions}</dd></>}
            {r.opens_at && <><dt>{pickLang('Applications open', OPP_AR.opens)}</dt><dd>{fmtDate(r.opens_at)}</dd></>}
            <dt>{pickLang('Deadline', OPP_AR.deadline)}</dt>
            <dd>{r.closes_at ? `${fmtDate(r.closes_at)}${s === 'closing' && left !== null ? ` (${leftText(left)})` : ''}` : pickLang('Not verified, check the official source', OPP_AR.noDeadline)}</dd>
        </dl>
        <div className="azu-opp-actions">
            {r.apply_url && isHttps(r.apply_url) && s !== 'closed' && <a className="azu-btn azu-btn-primary azu-btn-sm" href={r.apply_url} target="_blank" rel="noopener noreferrer">{pickLang('Apply link', OPP_AR.apply)}</a>}
            <a className="azu-btn azu-btn-outline azu-btn-sm" href={r.source_url} target="_blank" rel="noopener noreferrer">{pickLang('Official source', OPP_AR.source)}</a>
        </div>
        <div className="azu-opp-verified">{pickLang('Last verified: ', OPP_AR.verified + ' ')}{fmtDate(r.last_verified)}</div>
    </article>;
}

function CareerGuides({ query }: { query: string }) {
    useLang();
    const q = query.trim().toLowerCase();
    /* Read the guide in the page's language first, then match the search against it. */
    const all = CAREER_GUIDES.map((g) => {
        const a = CAREER_AR[g.id];
        return { ...g, title: pickLang(g.title, a?.title), summary: pickLang(g.summary, a?.summary), points: pickList(g.points, a?.points) };
    });
    const guides = all.filter((g) => !q || (g.title + ' ' + g.summary + ' ' + g.points.join(' ')).toLowerCase().includes(q));
    if (!guides.length) return <div className="azu-empty"><p>{pickLang('No results match the search.', OPP_AR.guideNone)}</p></div>;
    return <div className="azu-opp-guides" dir="auto">
        {guides.map((g) => <details key={g.id} className="azu-opp-guide">
            <summary>{g.title}</summary>
            <p>{g.summary}</p>
            <ul>{g.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            <div className="azu-opp-sources" dir="auto">{pickLang('Sources: ', 'المصادر: ')}{g.sources.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" dir="ltr">{s.label}</a>)}</div>
        </details>)}
    </div>;
}

export function OpportunitiesPage() {
    useLang();
    const { rows, loading, error } = useOpps();
    const today = React.useMemo(() => todayCairo(), []);
    const [section, setSection] = React.useState<OppSection>('scholarships_training');
    const [q, setQ] = React.useState('');
    const [view, setView] = React.useState<View>('active');
    const [kind, setKind] = React.useState('');
    const [spec, setSpec] = React.useState('');
    const [aud, setAud] = React.useState('');
    const [sort, setSort] = React.useState<Sort>('close');
    const inSection = rows.filter((r) => r.section === section);
    const kinds = [...new Set(inSection.map((r) => r.kind).filter((x): x is string => !!x))];
    const specs = [...new Set(inSection.flatMap((r) => r.specialties))];
    const auds = [...new Set(inSection.map((r) => r.audience).filter((x): x is string => !!x))];
    const needle = q.trim().toLowerCase();
    const shown = inSection
        .filter((r) => viewMatch(view, oppState(r, today)))
        .filter((r) => (!kind || r.kind === kind) && (!spec || r.specialties.includes(spec)) && (!aud || r.audience === aud))
        .filter((r) => !needle || [r.title, r.org, r.description, r.kind || '', r.audience || '', r.specialties.join(' ')].join(' ').toLowerCase().includes(needle))
        .sort((a, b) => {
            if (sort === 'new') return b.id - a.id;
            // closest close date first; items without a close date go last
            const ca = a.closes_at || '9999-12-31', cb = b.closes_at || '9999-12-31';
            return view === 'closed' ? cb.localeCompare(ca) : ca.localeCompare(cb) || b.id - a.id;
        });
    const switchSection = (s: OppSection) => { setSection(s); setKind(''); setSpec(''); setAud(''); setQ(''); setView('active'); };
    const isCareer = section === 'career';
    const closedCount = inSection.filter((r) => oppState(r, today) === 'closed').length;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: pickLang('Opportunities', OPP_AR.kicker) }]} />
        <div className="azu-kicker">{pickLang('OPPORTUNITIES', OPP_AR.kicker)}</div>
        <h1 className="azu-title" dir="auto">{pickLang('Opportunities', OPP_AR.title)}</h1>
        <p className="azu-opp-lead" dir="auto">{pickLang('Student and career opportunities, published after their official source has been checked. Always confirm the date and the conditions at the source before you apply.', OPP_AR.lead)}</p>
        <div className="azu-tabs" role="tablist" aria-label={pickLang('Opportunity sections', OPP_AR.tabsAria)} dir="auto">
            {OPP_SECTIONS.map((s) => <button key={s.id} type="button" role="tab" aria-selected={section === s.id} className={`azu-tab${section === s.id ? ' is-on' : ''}`} onClick={() => switchSection(s.id)}>{pickLang(s.en || s.ar, OPP_SECTION_AR[s.id])}</button>)}
        </div>

        <div className="azu-opp-toolbar" dir="auto">
            <label className="azu-opp-field azu-opp-search">{pickLang('Search', OPP_AR.search)}
                <input className="azu-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={pickLang('Opportunity, organisation or specialty', OPP_AR.searchPh)} />
            </label>
            {!isCareer && <>
                <label className="azu-opp-field">{pickLang('Status', OPP_AR.status)}
                    <select className="azu-input" value={view} onChange={(e) => setView(e.target.value as View)}>{VIEWS.map((v) => <option key={v.id} value={v.id}>{pickLang(v.ar, OPP_VIEW_AR[v.id])}</option>)}</select>
                </label>
                {kinds.length > 0 && <label className="azu-opp-field">{pickLang('Type', OPP_AR.type)}
                    <select className="azu-input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{pickLang('All', OPP_AR.all)}</option>{kinds.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                {specs.length > 0 && <label className="azu-opp-field">{pickLang('Specialty', OPP_AR.specialty)}
                    <select className="azu-input" value={spec} onChange={(e) => setSpec(e.target.value)}><option value="">{pickLang('All', OPP_AR.all)}</option>{specs.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                {auds.length > 0 && <label className="azu-opp-field">{pickLang('Audience', OPP_AR.audience)}
                    <select className="azu-input" value={aud} onChange={(e) => setAud(e.target.value)}><option value="">{pickLang('All', OPP_AR.all)}</option>{auds.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                <label className="azu-opp-field">{pickLang('Sort', OPP_AR.sort)}
                    <select className="azu-input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="close">{pickLang('Closing soonest', OPP_AR.sortClose)}</option><option value="new">{pickLang('Newest first', OPP_AR.sortNew)}</option></select>
                </label>
            </>}
        </div>

        {section === 'scholarships_training' && <div className="azu-notice" dir="auto">
            <p>{pickLang('For scholarships verified from their official sources, open the ', OPP_AR.noticeBefore + ' ')}<Link to="/scholarships">{pickLang('Scholarships', OPP_AR.noticeLink)}</Link>{pickLang(' page.', '.')}</p>
        </div>}

        {isCareer && <>
            <h2 className="azu-opp-sub" dir="auto">{pickLang('Career development guides', OPP_AR.careerHead)}</h2>
            <CareerGuides query={q} />
        </>}

        {loading && <p className="azu-opp-note" role="status" dir="auto">{pickLang('One moment…', OPP_AR.loading)}</p>}
        {error && <div className="azu-empty" role="alert"><p>{pickLang('Could not load opportunities right now. Try again in a moment.', OPP_AR.loadErr)}</p></div>}
        {!loading && !error && (!isCareer || inSection.length > 0) && (shown.length === 0
            ? <div className="azu-empty" dir="auto"><p>{inSection.length === 0
                ? pickLang('No opportunities are published in this section yet. Each one is added here after its official source is checked, and it names who offers it, when it runs and the application deadline.', OPP_AR.emptySection)
                 : view === 'closed' ? pickLang('No closed opportunities.', OPP_AR.emptyClosed) : pickLang('No results match. Try changing the search or the filters.', OPP_AR.emptyMatch)}</p></div>
            : <>
                {isCareer && <h2 className="azu-opp-sub" dir="auto">{pickLang('Articles and links', OPP_AR.careerArticles)}</h2>}
                <div className="azu-opp-grid">{shown.map((r) => <OppCard key={r.id} r={r} today={today} />)}</div>
                {view !== 'closed' && closedCount > 0 && !isCareer && <p className="azu-opp-note" dir="auto">{pickLang(`${closedCount} closed opportunities are kept in the archive. Choose "Closed (archive)" in the status filter to see them.`, OPP_AR.archive.replace('{n}', String(closedCount)))}</p>}
            </>)}
    </section>;
}
