import React from 'react';
import { readLang, t } from './i18n';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { pickLang, pickList } from './labels';
import { SCH_AR } from './scholarshipsAr';
import { Reveal, Crumb } from './ui';
import { SCH_SECTIONS, LEVEL_AR, CHECKED, CHECKED_AR, COUNTRY_NOTES, COUNTRY_EN, countriesOf, forSection, openToAll } from './scholarships';
import type { Scholarship, SchSection, SchLevel } from './scholarships';
import { useScholarships, schDataInfo } from './schStore';

const lvlLabel = (l: string) => t('sch.lvl_' + l);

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
            <span className="azu-rh-badge is-free">{readLang() === 'ar' ? s.country : (COUNTRY_EN[s.country] || s.country)}</span>
            {s.levels.map(l => <span key={l} className="azu-rh-badge azu-rh-level">{lvlLabel(l)}</span>)}
        </div>
        {s.status && <p className="azu-sch-status" dir="auto">{pickLang(s.status, SCH_AR[s.id]?.status)}</p>}
        <List title={t('sch.covers')} items={pickList(s.coverage, SCH_AR[s.id]?.coverage)} />
        <List title={t('sch.cond')} items={pickList(s.eligibility, SCH_AR[s.id]?.eligibility)} />
        <List title={t('sch.notes')} items={pickList(s.conditions, SCH_AR[s.id]?.conditions)} />
        <div className="azu-sch-blk">
            <div className="azu-sch-lbl" dir="auto">Deadline</div>
            <p className="azu-sch-deadline" dir="auto">{pickLang(s.deadline, SCH_AR[s.id]?.deadline) || t('sch.not_documented')}</p>
        </div>
        <a className="azu-rh-visit" href={s.url} target="_blank" rel="noreferrer">Official page <Icon name="extlink" size={13} /></a>
        {s.extraUrl && <a className="azu-sch-extra" href={s.extraUrl.url} target="_blank" rel="noreferrer" dir="auto">{pickLang(s.extraUrl.label, SCH_AR[s.id]?.extraLabel)}</a>}
    </article>;
}

const LEVEL_ORDER: SchLevel[] = ['master', 'phd', 'diploma', 'research'];

function Filters({ list, cty, lvl, setCty, setLvl }: { list: Scholarship[]; cty: string; lvl: string; setCty: (v: string) => void; setLvl: (v: string) => void }) {
    const cs = countriesOf(list);
    const ls = LEVEL_ORDER.map(l => ({ l, n: list.filter(s => s.levels.includes(l)).length })).filter(x => x.n > 0);
    return <div className="azu-sch-filters" dir="auto">
        <div className="azu-sch-filter" role="group" aria-label={pickLang('Filter by degree', 'فلتر الدرجة')}>
            <span className="azu-sch-filter-lbl">{t('sch.degree')}</span>
            <button type="button" className={`azu-filter${lvl === '' ? ' is-on' : ''}`} onClick={() => setLvl('')}>{pickLang('All', 'الكل')}</button>
            {ls.map(x => <button key={x.l} type="button" className={`azu-filter${lvl === x.l ? ' is-on' : ''}`} onClick={() => setLvl(x.l)}>{lvlLabel(x.l)} ({x.n})</button>)}
        </div>
        <div className="azu-sch-filter" role="group" aria-label={pickLang('Filter by country', 'فلتر البلد')}>
            <span className="azu-sch-filter-lbl">{t('sch.country')}</span>
            <button type="button" className={`azu-filter${cty === '' ? ' is-on' : ''}`} onClick={() => setCty('')}>{pickLang('All', 'الكل')} ({list.length})</button>
            {cs.map(c => <button key={c.name} type="button" className={`azu-filter${cty === c.name ? ' is-on' : ''}`} onClick={() => setCty(c.name)}>{c.name} ({c.n})</button>)}
        </div>
    </div>;
}

function pass(s: Scholarship, cty: string, lvl: string) {
    return (!cty || s.cc.includes(cty)) && (!lvl || s.levels.includes(lvl as SchLevel));
}

function Note() {
    /* The date the list on screen was last changed: the newest row in the table, or the fallback's own check date. */
    const info = schDataInfo();
    const iso = info.fromTable && info.updatedAt ? info.updatedAt : CHECKED;
    const d = new Date(iso);
    const date = isNaN(d.getTime()) ? iso : d.toLocaleDateString(readLang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return <p className="azu-sch-note" dir="auto">{t('sch.page_note', { date })}</p>;
}

export function ScholarshipsHub() {
    useScholarships();
    const [cty, setCty] = React.useState('');
    const [lvl, setLvl] = React.useState('');
    const all = openToAll();
    const shown = all.filter(s => pass(s, cty, lvl));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('sch.crumb') }]} />
        <div className="azu-rh-head">
            <div className="azu-kicker">{t('sc.k_hub')}</div>
            <h1 className="azu-title">{t('sc.t_hub')}</h1>
            <p className="azu-lead" dir="auto">{t('sc.l_hub')}</p>
        </div>
        <Note />
        <Reveal stagger className="azu-rh-discgrid">
            {SCH_SECTIONS.map((d: SchSection) => <Link key={d.id} to={`/scholarships/${d.id}`} className="azu-rh-disc">
                <span className="azu-rh-disc-icon"><Icon name={d.icon} size={22} /></span>
                <span className="azu-rh-disc-ar" dir="auto">{d.ar}</span>
                {readLang() === 'en' && <span className="azu-rh-disc-en">{d.en}</span>}
                <span className="azu-rh-disc-text" dir="auto">{pickLang(d.blurb, t('sch.blurb_' + d.id))}</span>
                <span className="azu-rh-disc-count">{t('sch.count', { n: forSection(d.id).length + openToAll().length })}</span>
            </Link>)}
        </Reveal>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">{pickLang('Open to all fields', 'مفتوحة لكل التخصصات')} ({shown.length})</div>
            <Filters list={all} cty={cty} lvl={lvl} setCty={setCty} setLvl={setLvl} />
            <div className="azu-rh-resgrid">{shown.map(s => <SchCard key={s.id} s={s} />)}</div>
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">{pickLang('Countries checked with no scholarship open to Egyptians', 'دول اتفحصت ومفيش فيها منحة مفتوحة للمصريين')}</div>
            <div className="azu-sch-notes">{COUNTRY_NOTES.map(n => <p key={n.country} className="azu-sch-note" dir="auto"><b>{pickLang(n.country, n.countryAr)}:</b> {pickLang(n.text, n.textAr)} <a className="azu-sch-extra" href={n.url} target="_blank" rel="noreferrer">{pickLang('Official source', 'المصدر الرسمي')}</a></p>)}</div>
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
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('sch.crumb'), to: '/scholarships' }, { label: sec.ar }]} />
        <div className="azu-rh-dishero">
            <span className="azu-rh-dishero-icon"><Icon name={sec.icon} size={30} /></span>
            <div>
                <div className="azu-rh-dishero-ar" dir="auto">{sec.ar}</div>
                {readLang() === 'en' && <div className="azu-rh-dishero-en">{sec.en}</div>}
                <p className="azu-rh-dishero-text" dir="auto">{pickLang(sec.blurb, t('sch.blurb_' + sec.id))}</p>
            </div>
        </div>
        <Note />
        <Filters list={pool} cty={cty} lvl={lvl} setCty={setCty} setLvl={setLvl} />
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">{t('sch.for_section', { name: sec.ar, n: mine.length })}</div>
            {mine.length
                ? <div className="azu-rh-resgrid">{mine.map(s => <SchCard key={s.id} s={s} />)}</div>
                : (cty || lvl) ? <p className="azu-sch-note" dir="auto">No scholarship specific to this field matches these choices.</p> : <p className="azu-sch-note" dir="auto">لا توجد حاليا منحة خاصة بهذا التخصص تم التحقق منها من مصدر رسمي. المنح المفتوحة لكل التخصصات أدناه تنطبق عليك.</p>}
        </div>
        <div className="azu-block">
            <div className="azu-minihead" dir="auto">{pickLang('Open to all fields', 'مفتوحة لكل التخصصات')} ({others.length})</div>
            <div className="azu-rh-resgrid">{others.map(s => <SchCard key={s.id} s={s} />)}</div>
        </div>
        <div className="azu-backrow">
            <Link to="/scholarships" className="azu-btn azu-btn-outline"><Icon name="back" size={15} /> {pickLang('All fields', 'كل التخصصات')}</Link>
        </div>
    </section>;
}
