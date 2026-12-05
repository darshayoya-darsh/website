import React from 'react';
import { Link } from '@app/router';
import { Crumb } from './ui';
import {
    OPP_SECTIONS, OPP_STATE_AR, CAREER_GUIDES, oppState, daysLeft, todayCairo, useOpps, isHttps,
    type OppRow, type OppSection, type OppState,
} from './opportunities';

/* Public Opportunities page. Content comes only from the database (super admin publishes after
   checking an official source). Nothing is invented here: no rows means an honest empty state. */

const fmtDate = (iso: string | null) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
};

type View = 'active' | 'apply' | 'upcoming' | 'review' | 'closed';
const VIEWS: { id: View; ar: string }[] = [
    { id: 'active', ar: 'Active' }, { id: 'apply', ar: 'Open to apply' }, { id: 'upcoming', ar: 'Coming soon' },
    { id: 'review', ar: 'Check the source' }, { id: 'closed', ar: 'Closed (archive)' },
];
const viewMatch = (v: View, s: OppState) =>
    v === 'active' ? s !== 'closed' : v === 'apply' ? s === 'open' || s === 'closing' : v === 'upcoming' ? s === 'upcoming' : v === 'review' ? s === 'review' : s === 'closed';
type Sort = 'close' | 'new';

function StateBadge({ s }: { s: OppState }) {
    return <span className={`azu-opp-badge is-${s}`}>{OPP_STATE_AR[s]}</span>;
}

function OppCard({ r, today }: { r: OppRow; today: string }) {
    const s = oppState(r, today);
    const left = daysLeft(r.closes_at, today);
    return <article className="azu-opp-card" dir="auto">
        <div className="azu-opp-head">
            <StateBadge s={s} />
            {r.kind && <span className="azu-opp-kind">{r.kind}</span>}
        </div>
        <h3 className="azu-opp-title">{r.title}</h3>
        <div className="azu-opp-org">{r.org}</div>
        <p className="azu-opp-desc">{r.description}</p>
        <dl className="azu-opp-meta">
            {r.specialties.length > 0 && <><dt>Specialties</dt><dd>{r.specialties.join(', ')}</dd></>}
            {r.audience && <><dt>Who it is for</dt><dd>{r.audience}</dd></>}
            {r.conditions && <><dt>Conditions</dt><dd>{r.conditions}</dd></>}
            {r.opens_at && <><dt>Applications open</dt><dd>{fmtDate(r.opens_at)}</dd></>}
            <dt>Deadline</dt>
            <dd>{r.closes_at ? `${fmtDate(r.closes_at)}${s === 'closing' && left !== null ? ` (${left === 0 ? 'today' : `${left} day${left === 1 ? '' : 's'} left`})` : ''}` : 'Not verified, check the official source'}</dd>
        </dl>
        <div className="azu-opp-actions">
            {r.apply_url && isHttps(r.apply_url) && s !== 'closed' && <a className="azu-btn azu-btn-primary azu-btn-sm" href={r.apply_url} target="_blank" rel="noopener noreferrer">Apply link</a>}
            <a className="azu-btn azu-btn-outline azu-btn-sm" href={r.source_url} target="_blank" rel="noopener noreferrer">Official source</a>
        </div>
        <div className="azu-opp-verified">Last verified: {fmtDate(r.last_verified)}</div>
    </article>;
}

function CareerGuides({ query }: { query: string }) {
    const q = query.trim().toLowerCase();
    const guides = CAREER_GUIDES.filter((g) => !q || (g.title + ' ' + g.summary + ' ' + g.points.join(' ')).toLowerCase().includes(q));
    if (!guides.length) return <div className="azu-empty"><p>No results match the search.</p></div>;
    return <div className="azu-opp-guides" dir="auto">
        {guides.map((g) => <details key={g.id} className="azu-opp-guide">
            <summary>{g.title}</summary>
            <p>{g.summary}</p>
            <ul>{g.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            <div className="azu-opp-sources">Sources: {g.sources.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" dir="ltr">{s.label}</a>)}</div>
        </details>)}
    </div>;
}

export function OpportunitiesPage() {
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
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Opportunities' }]} />
        <div className="azu-kicker">OPPORTUNITIES</div>
        <h1 className="azu-title" dir="auto">Opportunities</h1>
        <p className="azu-opp-lead" dir="auto">Student and career opportunities, published after their official source has been checked. Always confirm the date and the conditions at the source before you apply.</p>
        <div className="azu-tabs" role="tablist" aria-label="Opportunity sections" dir="auto">
            {OPP_SECTIONS.map((s) => <button key={s.id} type="button" role="tab" aria-selected={section === s.id} className={`azu-tab${section === s.id ? ' is-on' : ''}`} onClick={() => switchSection(s.id)}>{s.en || s.ar}</button>)}
        </div>

        <div className="azu-opp-toolbar" dir="auto">
            <label className="azu-opp-field azu-opp-search">Search
                <input className="azu-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Opportunity, organisation or specialty" />
            </label>
            {!isCareer && <>
                <label className="azu-opp-field">Status
                    <select className="azu-input" value={view} onChange={(e) => setView(e.target.value as View)}>{VIEWS.map((v) => <option key={v.id} value={v.id}>{v.ar}</option>)}</select>
                </label>
                {kinds.length > 0 && <label className="azu-opp-field">Type
                    <select className="azu-input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All</option>{kinds.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                {specs.length > 0 && <label className="azu-opp-field">Specialty
                    <select className="azu-input" value={spec} onChange={(e) => setSpec(e.target.value)}><option value="">All</option>{specs.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                {auds.length > 0 && <label className="azu-opp-field">Audience
                    <select className="azu-input" value={aud} onChange={(e) => setAud(e.target.value)}><option value="">All</option>{auds.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </label>}
                <label className="azu-opp-field">Sort
                    <select className="azu-input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="close">Closing soonest</option><option value="new">Newest first</option></select>
                </label>
            </>}
        </div>

        {section === 'scholarships_training' && <div className="azu-notice" dir="auto">
            <p>For scholarships verified from their official sources, open the <Link to="/scholarships">Scholarships</Link> page.</p>
        </div>}

        {isCareer && <>
            <h2 className="azu-opp-sub" dir="auto">Career development guides</h2>
            <CareerGuides query={q} />
        </>}

        {loading && <p className="azu-opp-note" role="status" dir="auto">One moment…</p>}
        {error && <div className="azu-empty" role="alert"><p>Could not load opportunities right now. Try again in a moment.</p></div>}
        {!loading && !error && (!isCareer || inSection.length > 0) && (shown.length === 0
            ? <div className="azu-empty" dir="auto"><p>{inSection.length === 0
                ? 'No opportunities are published in this section yet. They are added once their official source is checked.'
                 : view === 'closed' ? 'No closed opportunities.' : 'No results match. Try changing the search or the filters.'}</p></div>
            : <>
                {isCareer && <h2 className="azu-opp-sub" dir="auto">Articles and links</h2>}
                <div className="azu-opp-grid">{shown.map((r) => <OppCard key={r.id} r={r} today={today} />)}</div>
                {view !== 'closed' && closedCount > 0 && !isCareer && <p className="azu-opp-note" dir="auto">{closedCount} closed opportunities are kept in the archive. Choose "Closed (archive)" in the status filter to see them.</p>}
            </>)}
    </section>;
}
