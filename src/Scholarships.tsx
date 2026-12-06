import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { Reveal, Crumb } from './ui';
import { SCH_SECTIONS, LEVEL_AR, CHECKED_AR, COUNTRY_NOTES, countriesOf, forSection, openToAll } from './scholarships';
import type { Scholarship, SchSection, SchLevel } from './scholarships';
import { useScholarships } from './schStore';

function List({ title, items }: { title: string; items: string[] }) {
    if (!items.length) return null;
    return <div className="azu-sch-blk">
        <div className="azu-sch-lbl" dir="auto">{title}</div>
        <ul className="azu-ticks" dir="auto">{items.map(i => <li key={i}>{i}</li>)}</ul>
    </div>;
}

function SchCard({ s }: { s: Scholarship }) {
    return <article className="azu-rh-res azu-sch-card">
        <div className="azu-rh-res-names">
            <span className="azu-rh-res-name">{s.name}</span>
            <span className="azu-rh-res-ar" dir="auto">{s.ar}</span>
        </div>
        <div className="azu-rh-badges">
            <span className="azu-rh-badge is-free">{s.country}</span>
            {s.levels.map(l => <span key={l} className="azu-rh-badge azu-rh-level">{LEVEL_AR[l]}</span>)}
        </div>
        {s.status && <p className="azu-sch-status" dir="auto">{s.status}</p>}
        <List title="What it covers" items={s.coverage} />
        <List title="Application conditions" items={s.eligibility} />
        <List title="Notes" items={s.conditions} />
        <div className="azu-sch-blk">
            <div className="azu-sch-lbl" dir="auto">Deadline</div>
            <p className="azu-sch-deadline" dir="auto">{s.deadline || 'Not documented here. Check the official page.'}</p>
        </div>
        <a className="azu-rh-visit" href={s.url} target="_blank" rel="noreferrer">Official page <Icon name="extlink" size={13} /></a>
        {s.extraUrl && <a className="azu-sch-extra" href={s.extraUrl.url} target="_blank" rel="noreferrer" dir="auto">{s.extraUrl.label}</a>}
    </article>;
}

const LEVEL_ORDER: SchLevel[] = ['master', 'phd', 'diploma', 'research'];

function Filters({ list, cty, lvl, setCty, setLvl }: { list: Scholarship[]; cty: string; lvl: string; setCty: (v: string) => void; setLvl: (v: string) => void }) {
    const cs = countriesOf(list);
    const ls = LEVEL_ORDER.map(l => ({ l, n: list.filter(s => s.levels.includes(l)).length })).filter(x => x.n > 0);
    return <div className="azu-sch-filters" dir="auto">
        <div className="azu-sch-filter" role="group" aria-label="Filter by degree">
            <span className="azu-sch-filter-lbl">Degree</span>
            <button type="button" className={`azu-filter${lvl === '' ? ' is-on' : ''}`} onClick={() => setLvl('')}>All</button>
            {ls.map(x => <button key={x.l} type="button" className={`azu-filter${lvl === x.l ? ' is-on' : ''}`} onClick={() => setLvl(x.l)}>{LEVEL_AR[x.l]} ({x.n})</button>)}
        </div>
        <div className="azu-sch-filter" role="group" aria-label="Filter by country">
            <span className="azu-sch-filter-lbl">Country</span>
            <button type="button" className={`azu-filter${cty === '' ? ' is-on' : ''}`} onClick={() => setCty('')}>All ({list.length})</button>
            {cs.map(c => <button key={c.name} type="button" className={`azu-filter${cty === c.name ? ' is-on' : ''}`} onClick={() => setCty(c.name)}>{c.name} ({c.n})</button>)}
        </div>
    </div>;
}

function pass(s: Scholarship, cty: string, lvl: string) {
    return (!cty || s.cc.includes(cty)) && (!lvl || s.levels.includes(lvl as SchLevel));
}

function Note() {
    return <p className="azu-sch-note" dir="auto">Every statement on this page is taken from the scholarship's official page as of {CHECKED_AR}. Dates and conditions change, so check the official link before applying. Anything not stated in the official source is left out rather than guessed.</p>;
}

export function ScholarshipsHub() {
    useScholarships();
    const [cty, setCty] = React.useState('');
    const [lvl, setLvl] = React.useState('');
    const all = openToAll();
    const shown = all.filter(s => pass(s, cty, lvl));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Scholarships' }]} />
        <div className="azu-rh-head">
            <div className="azu-kicker">SCHOLARSHIPS ABROAD</div>
            <h1 className="azu-title">Scholarships abroad</h1>
            <p className="azu-lead" dir="auto">Master's and PhD scholarships abroad for graduates of the Faculty of Science: fully or partly funded. Pick your field to see the scholarships for it, together with the ones open to every field.</p>
        </div>
        <Note />
        <Reveal stagger className="azu-rh-discgrid">
            {SCH_SECTIONS.map((d: SchSection) => <Link key={d.id} to={`/scholarships/${d.id}`} className="azu-rh-disc">
                <span className="azu-rh-disc-icon"><Icon name={d.icon} size={22} /></span>
                <span className="azu-rh-disc-ar" dir="auto">{d.ar}</span>
                <span className="azu-rh-disc-en">{d.en}</span>
                <span className="azu-rh-disc-text" dir="auto">{d.blurb}</span>
                <span className="azu-rh-disc-count">{forSection(d.id).length + openToAll().length} scholarships</span>
            </Link>)}
        </Reveal>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">Open to all fields ({shown.length})</div>
            <Filters list={all} cty={cty} lvl={lvl} setCty={setCty} setLvl={setLvl} />
            <div className="azu-rh-resgrid">{shown.map(s => <SchCard key={s.id} s={s} />)}</div>
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">Countries checked with no scholarship open to Egyptians</div>
            <div className="azu-sch-notes">{COUNTRY_NOTES.map(n => <p key={n.country} className="azu-sch-note" dir="auto"><b>{n.country}:</b> {n.text} <a className="azu-sch-extra" href={n.url} target="_blank" rel="noreferrer">Official source</a></p>)}</div>
        </div>
    </section>;
}

export function ScholarshipSection({ sec }: { sec: SchSection }) {
    useScholarships();
    const [cty, setCty] = React.useState('');
    const [lvl, setLvl] = React.useState('');
    const own = forSection(sec.id);
    const open = openToAll();
    const pool = [...own, ...open];
    const mine = own.filter(s => pass(s, cty, lvl));
    const others = open.filter(s => pass(s, cty, lvl));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Scholarships', to: '/scholarships' }, { label: sec.ar }]} />
        <div className="azu-rh-dishero">
            <span className="azu-rh-dishero-icon"><Icon name={sec.icon} size={30} /></span>
            <div>
                <div className="azu-rh-dishero-ar" dir="auto">{sec.ar}</div>
                <div className="azu-rh-dishero-en">{sec.en}</div>
                <p className="azu-rh-dishero-text" dir="auto">{sec.blurb}</p>
            </div>
        </div>
        <Note />
        <Filters list={pool} cty={cty} lvl={lvl} setCty={setCty} setLvl={setLvl} />
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">Scholarships for {sec.ar} ({mine.length})</div>
            {mine.length
                ? <div className="azu-rh-resgrid">{mine.map(s => <SchCard key={s.id} s={s} />)}</div>
                : (cty || lvl) ? <p className="azu-sch-note" dir="auto">No scholarship specific to this field matches these choices.</p> : <p className="azu-sch-note" dir="auto">لا توجد حاليا منحة خاصة بهذا التخصص تم التحقق منها من مصدر رسمي. المنح المفتوحة لكل التخصصات أدناه تنطبق عليك.</p>}
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">Open to all fields ({others.length})</div>
            <div className="azu-rh-resgrid">{others.map(s => <SchCard key={s.id} s={s} />)}</div>
        </div>
        <div className="azu-backrow">
            <Link to="/scholarships" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> All fields</Link>
        </div>
    </section>;
}
