import React from 'react';
import { Crumb } from './ui';
import { useSite } from './siteStore';
import type { El } from './elementsData';
import { readLang, t } from './i18n';
import { pickLang } from './labels';
import './strings_pt';

/* Interactive periodic table. Data: NIH PubChem periodic table dataset (loaded lazily).
   "Color by" has three modes: category, physical state at a chosen temperature
   (derived from the dataset's melting and boiling points), and electronegativity. */

const CAT: Record<string, { ar: string; en: string; arn: string; c: string }> = {
    'Alkali metal': { ar: 'Alkali metals', en: 'Alkali metal', arn: 'الفلزات القلوية', c: 'ak' },
    'Alkaline earth metal': { ar: 'Alkaline earth metals', en: 'Alkaline earth metal', arn: 'الفلزات القلوية الأرضية', c: 'ae' },
    'Transition metal': { ar: 'Transition metals', en: 'Transition metal', arn: 'الفلزات الانتقالية', c: 'tm' },
    'Post-transition metal': { ar: 'Post-transition metals', en: 'Post-transition metal', arn: 'الفلزات بعد الانتقالية', c: 'pt' },
    'Metalloid': { ar: 'Metalloids', en: 'Metalloid', arn: 'أشباه الفلزات', c: 'ml' },
    'Nonmetal': { ar: 'Nonmetals', en: 'Nonmetal', arn: 'اللافلزات', c: 'nm' },
    'Halogen': { ar: 'Halogens', en: 'Halogen', arn: 'الهالوجينات', c: 'hl' },
    'Noble gas': { ar: 'Noble gases', en: 'Noble gas', arn: 'الغازات النبيلة', c: 'ng' },
    'Lanthanide': { ar: 'Lanthanides', en: 'Lanthanide', arn: 'اللانثانيدات', c: 'la' },
    'Actinide': { ar: 'Actinides', en: 'Actinide', arn: 'الأكتينيدات', c: 'ac' },
};

type Mode = 'cat' | 'state' | 'en';

function stateAt(e: El, T: number): 'solid' | 'liquid' | 'gas' | 'unk' {
    if (e.mp == null || e.bp == null) return 'unk';
    if (T < e.mp) return 'solid';
    if (T < e.bp) return 'liquid';
    return 'gas';
}

const STATE_AR = { solid: 'pt.solid', liquid: 'pt.liquid', gas: 'pt.gas', unk: 'pt.unk' } as const;

function fmt(v: number | null, unit = '') {
    return v == null ? t('pt.na') : `${v}${unit ? ' ' + unit : ''}`;
}

export function PeriodicTablePage() {
    const [els, setEls] = React.useState<El[] | null>(null);
    const [err, setErr] = React.useState('');
    const [sel, setSel] = React.useState<El | null>(null);
    const [q, setQ] = React.useState('');
    const [mode, setMode] = React.useState<Mode>('cat');
    const [cat, setCat] = React.useState('');
    const [T, setT] = React.useState(298);
    /* On a phone the 18-column grid is only usable by swiping, so the page opens as a
       list of element cards there and the full table stays one tap away. */
    const [view, setView] = React.useState<'table' | 'list'>(() => (typeof window !== 'undefined' && window.innerWidth < 720 ? 'list' : 'table'));
    const [exam, setExam] = React.useState(false);
    const [revealed, setRevealed] = React.useState(false);
    React.useEffect(() => { setRevealed(false); }, [sel, exam]);

    const site = useSite();
    const ovRef = React.useRef<Record<number, string>>({});
    ovRef.current = site.eln;
    React.useEffect(() => {
        const withNames = (list: El[]) => {
            const ov = ovRef.current;
            return Object.keys(ov).length ? list.map((e) => (ov[e.z] ? { ...e, ar: ov[e.z] } : e)) : list;
        };
        import('./elementsData').then((m) => { const l = withNames(m.ELEMENTS); setEls(l); setSel(l[0]); }).catch(() => setErr(t('pt.load_err')));
    }, []);
    React.useEffect(() => {
        if (!els || !Object.keys(site.eln).length) return;
        setEls((prev) => (prev ? prev.map((e) => (site.eln[e.z] ? { ...e, ar: site.eln[e.z] } : e)) : prev));
    }, [site.eln]);

    const nq = q.trim().toLowerCase();
    const matches = (e: El) => !nq || e.s.toLowerCase() === nq || e.en.toLowerCase().includes(nq) || e.ar.includes(q.trim()) || String(e.z) === nq;
    const xr = React.useMemo(() => {
        const v = (els || []).map((e) => e.x).filter((x): x is number => x != null);
        return { lo: Math.min(...v, 5), hi: Math.max(...v, 0) };
    }, [els]);

    const tint = (e: El): React.CSSProperties => {
        if (mode === 'en') {
            if (e.x == null) return { background: '#eceff1' };
            const t = (e.x - xr.lo) / (xr.hi - xr.lo || 1);
            return { background: `hsl(${220 - t * 190} 70% ${88 - t * 28}%)` };
        }
        return {};
    };

    const cls = (e: El) => {
        const dim = (cat && e.cat !== cat) || !matches(e);
        let k = 'azu-pt-cell';
        if (mode === 'cat') k += ' pt-' + CAT[e.cat].c;
        if (mode === 'state') k += ' pts-' + stateAt(e, T);
        if (dim) k += ' is-dim';
        if (sel && sel.z === e.z) k += ' is-sel';
        return k;
    };

    if (err) return <section className="azu-section azu-flow"><p className="azu-lead" role="alert">{err}</p></section>;
    if (!els) return <section className="azu-section azu-flow"><p className="azu-lead">{t('pt.loading')}</p></section>;

    /* Arabic cells carry the symbol only: an Arabic element name does not fit a cell
       at 390 without shrinking the type, and no English name appears in Arabic mode.
       The full Arabic name is in the detail panel and the button's accessible name. */
    const ar = readLang() === 'ar';
    const cell = (e: El) => <button type="button" key={e.z} className={cls(e)} style={{ gridRow: e.r, gridColumn: e.c, ...tint(e) }}
        onClick={() => setSel(e)} aria-label={exam ? `${e.s} ${e.z}` : `${ar ? e.ar : e.en} ${e.z}`} title={exam ? e.s : (ar ? e.ar : e.en)} aria-pressed={sel?.z === e.z}>
        <span className="azu-pt-z">{e.z}</span>
        <span className="azu-pt-s">{e.s}</span>
        {!ar && !exam && <span className="azu-pt-n">{e.en}</span>}
    </button>;

    const card = (e: El) => <button type="button" key={e.z} className={'azu-pt-card' + (exam ? ' is-exam' : '') + (sel && sel.z === e.z ? ' is-sel' : '')}
        onClick={() => setSel(e)} aria-pressed={sel?.z === e.z} aria-label={exam ? `${e.s} ${e.z}` : `${ar ? e.ar : e.en} ${e.z}`}>
        <span className={'azu-pt-card-sym' + (mode === 'cat' ? ' pt-' + CAT[e.cat].c : '')} style={tint(e)} dir="ltr">{e.s}</span>
        <span className="azu-pt-card-main">
            <span className="azu-pt-card-name">{exam ? t('pt.name_hidden') : pickLang(e.en, e.ar || e.en)}</span>
            <span className="azu-pt-card-meta" dir="auto">{t('pt.atomic_n', { z: e.z, c: pickLang(CAT[e.cat].en, CAT[e.cat].arn) })}</span>
        </span>
    </button>;
    const shown = els.filter((e) => !cat || e.cat === cat);

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('pt.crumb') }]} />
        <div className="azu-kicker">{t('pt.kicker')}</div>
        <h1 className="azu-title">{t('pt.title')}</h1>
        <p className="azu-lead">{t('pt.lead')}</p>

        <div className="azu-pt-controls" dir="auto">
            <input className="azu-pt-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('pt.search_ph')} aria-label={t('pt.search_aria')} />
            <div className="azu-pt-modes" role="group" aria-label={t('pt.colouring')}>
                {([['cat', t('pt.mode_cat')], ['state', t('pt.mode_state')], ['en', t('pt.mode_en')]] as [Mode, string][]).map(([k, l]) =>
                    <button key={k} type="button" className={'azu-pt-mode' + (mode === k ? ' is-on' : '')} onClick={() => setMode(k)} aria-pressed={mode === k}>{l}</button>)}
            </div>
            <div className="azu-pt-modes" role="group" aria-label={t('pt.view')}>
                {([['table', t('pt.view_table')], ['list', t('pt.view_list')]] as ['table' | 'list', string][]).map(([k, l]) =>
                    <button key={k} type="button" className={'azu-pt-mode' + (view === k ? ' is-on' : '')} onClick={() => setView(k)} aria-pressed={view === k}>{l}</button>)}
            </div>
            <button type="button" className={'azu-pt-mode azu-pt-exam' + (exam ? ' is-on' : '')} onClick={() => setExam(!exam)} aria-pressed={exam}>{t('pt.exam')}</button>
        </div>

        {mode === 'state' && <div className="azu-pt-temp" dir="auto">
            <label htmlFor="pt-t">{t('pt.temp')} <b dir="ltr">{T} K</b> <span dir="ltr">({Math.round((T - 273.15) * 10) / 10} °C)</span></label>
            <input id="pt-t" type="range" min={0} max={6000} step={1} value={T} onChange={(e) => setT(Number(e.target.value))} />
            <div className="azu-pt-legend">
                <span><i className="pts-solid" /> {t('pt.solid')}</span><span><i className="pts-liquid" /> {t('pt.liquid')}</span><span><i className="pts-gas" /> {t('pt.gas')}</span><span><i className="pts-unk" /> {t('pt.unk')}</span>
            </div>
        </div>}

        {mode === 'cat' && <div className="azu-pt-legend" dir="auto">
            {Object.entries(CAT).map(([k, v]) => <button key={k} type="button" className={'azu-pt-leg' + (cat === k ? ' is-on' : '')} onClick={() => setCat(cat === k ? '' : k)} aria-pressed={cat === k}>
                <i className={'pt-' + v.c} /> {pickLang(v.ar, v.arn)}</button>)}
        </div>}

        {mode === 'en' && <p className="azu-pt-note" dir="auto">{t('pt.en_note')}</p>}

        {exam && <p className="azu-pt-note azu-pt-exam-note" dir="auto" role="status">{t('pt.exam_on')}</p>}

        {view === 'table' ? <>
            <p className="azu-pt-hint azu-pt-note" dir="auto">{t('pt.hint')}</p>
            <div className="azu-pt-scroll" dir="ltr">
                <div className="azu-pt-grid">
                    {els.map(cell)}
                    <div className="azu-pt-ph" style={{ gridRow: 6, gridColumn: 3 }}>57-71</div>
                    <div className="azu-pt-ph" style={{ gridRow: 7, gridColumn: 3 }}>89-103</div>
                </div>
            </div>
        </> : <>
            <p className="azu-pt-hint azu-pt-note" dir="auto">{t('pt.list_hint')}</p>
            <div className="azu-pt-cards">{shown.map(card)}</div>
        </>}

        {sel && <article className="azu-pt-detail" dir="auto" aria-live="polite">
            <header>
                <span className={'azu-pt-bigsym' + (mode === 'cat' ? ' pt-' + CAT[sel.cat].c : '')}>{sel.s}</span>
                <div>
                    <h3>{exam && !revealed ? t('pt.name_hidden') : pickLang(sel.en, sel.ar || sel.en)} <span dir="ltr">({sel.s})</span></h3>
                    <p>{t('pt.atomic_n', { z: sel.z, c: pickLang(CAT[sel.cat].en, CAT[sel.cat].arn) })}</p>
                    {exam && <button type="button" className="azu-pt-reveal" onClick={() => setRevealed(!revealed)} aria-pressed={revealed}>
                        {revealed ? t('pt.hide_again') : t('pt.reveal')}
                    </button>}
                </div>
            </header>
            <dl>
                <div><dt>{t('pt.mass')}</dt><dd>{fmt(sel.m, 'u')}</dd></div>
                <div><dt>{t('pt.cfg')}</dt><dd dir="ltr">{sel.cfg || t('pt.na')}</dd></div>
                <div><dt>{t('pt.eneg')}</dt><dd>{fmt(sel.x)}</dd></div>
                <div><dt>{t('pt.radius')}</dt><dd>{fmt(sel.rad, 'pm')}</dd></div>
                <div><dt>{t('pt.ie')}</dt><dd>{fmt(sel.ie, 'eV')}</dd></div>
                <div><dt>{t('pt.ea')}</dt><dd>{fmt(sel.ea, 'eV')}</dd></div>
                <div><dt>{t('pt.ox')}</dt><dd dir="ltr">{sel.ox || t('pt.na')}</dd></div>
                <div><dt>{t('pt.std')}</dt><dd>{sel.st === 'Solid' ? t('pt.solid') : sel.st === 'Liquid' ? t('pt.liquid') : sel.st === 'Gas' ? t('pt.gas') : t('pt.pred')}</dd></div>
                <div><dt>{t('pt.mp')}</dt><dd>{fmt(sel.mp, 'K')}</dd></div>
                <div><dt>{t('pt.bp')}</dt><dd>{fmt(sel.bp, 'K')}</dd></div>
                <div><dt>{t('pt.density')}</dt><dd>{fmt(sel.d, 'g/cm³')}</dd></div>
                <div><dt>{t('pt.year')}</dt><dd>{sel.yr === 'Ancient' ? t('pt.ancient') : sel.yr || t('pt.na')}</dd></div>
                {mode === 'state' && <div><dt>{t('pt.state_at', { t: T })}</dt><dd>{t(STATE_AR[stateAt(sel, T)])}</dd></div>}
            </dl>
        </article>}

        <p className="azu-pt-note" dir="auto">{t('pt.src')}</p>
    </section>;
}
