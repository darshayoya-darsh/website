import React from 'react';
import { t, useLang } from './i18n';
import { Icon } from './Icon';
import { pickLang } from './labels';
import { Crumb, Reveal } from './ui';
import { Link } from '@app/router';
import { Software, SOFTWARE, SOFTWARE_DISCIPLINES } from './data';
import { SW_AR } from './softwareAr';
const SW_DISC_EN: Record<string, string> = { physics: 'sw.d_physics', astronomy: 'sw.d_astronomy', 'math-cs': 'sw.d_mathcs', chemistry: 'sw.d_chemistry', geology: 'sw.d_geology', biology: 'sw.d_biology' };
const swDisc = (id: string, ar: string) => pickLang(t(SW_DISC_EN[id] || ''), ar);

/* --- Scientific Software Hub --- */

export function SoftwareHub() {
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

export function SoftwarePage({ soft }: { soft: Software }) {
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
