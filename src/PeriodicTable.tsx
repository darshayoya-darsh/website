import React from 'react';
import { Crumb } from './ui';
import { useSite } from './siteStore';
import type { El } from './elementsData';

/* Interactive periodic table. Data: NIH PubChem periodic table dataset (loaded lazily).
   "Color by" has three modes: category, physical state at a chosen temperature
   (derived from the dataset's melting and boiling points), and electronegativity. */

const CAT: Record<string, { ar: string; en: string; c: string }> = {
    'Alkali metal': { ar: 'فلزات قلوية', en: 'Alkali metal', c: 'ak' },
    'Alkaline earth metal': { ar: 'فلزات قلوية ترابية', en: 'Alkaline earth metal', c: 'ae' },
    'Transition metal': { ar: 'فلزات انتقالية', en: 'Transition metal', c: 'tm' },
    'Post-transition metal': { ar: 'فلزات ما بعد الانتقالية', en: 'Post-transition metal', c: 'pt' },
    'Metalloid': { ar: 'أشباه فلزات', en: 'Metalloid', c: 'ml' },
    'Nonmetal': { ar: 'لافلزات', en: 'Nonmetal', c: 'nm' },
    'Halogen': { ar: 'هالوجينات', en: 'Halogen', c: 'hl' },
    'Noble gas': { ar: 'غازات نبيلة', en: 'Noble gas', c: 'ng' },
    'Lanthanide': { ar: 'لانثانيدات', en: 'Lanthanide', c: 'la' },
    'Actinide': { ar: 'أكتينيدات', en: 'Actinide', c: 'ac' },
};

type Mode = 'cat' | 'state' | 'en';

function stateAt(e: El, T: number): 'solid' | 'liquid' | 'gas' | 'unk' {
    if (e.mp == null || e.bp == null) return 'unk';
    if (T < e.mp) return 'solid';
    if (T < e.bp) return 'liquid';
    return 'gas';
}

const STATE_AR = { solid: 'صلب', liquid: 'سائل', gas: 'غاز', unk: 'غير معروف' };

function fmt(v: number | null, unit = '') {
    return v == null ? 'غير متاح' : `${v}${unit ? ' ' + unit : ''}`;
}

export function PeriodicTablePage() {
    const [els, setEls] = React.useState<El[] | null>(null);
    const [err, setErr] = React.useState('');
    const [sel, setSel] = React.useState<El | null>(null);
    const [q, setQ] = React.useState('');
    const [mode, setMode] = React.useState<Mode>('cat');
    const [cat, setCat] = React.useState('');
    const [T, setT] = React.useState(298);

    const site = useSite();
    const ovRef = React.useRef<Record<number, string>>({});
    ovRef.current = site.eln;
    React.useEffect(() => {
        const withNames = (list: El[]) => {
            const ov = ovRef.current;
            return Object.keys(ov).length ? list.map((e) => (ov[e.z] ? { ...e, ar: ov[e.z] } : e)) : list;
        };
        import('./elementsData').then((m) => { const l = withNames(m.ELEMENTS); setEls(l); setSel(l[0]); }).catch(() => setErr('تعذر تحميل البيانات. أعد المحاولة.'));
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
            if (e.x == null) return { background: '#f5eedb' };
            const t = (e.x - xr.lo) / (xr.hi - xr.lo || 1);
            /* Electronegativity heat map in logo tones: light cream (low) to sage to mid teal (high). Text stays dark. */
            const stops = [[249, 242, 221], [151, 175, 166], [48, 102, 105]];
            const k = t < 0.5 ? 0 : 1, u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
            const c = stops[k].map((a, i) => Math.round(a + (stops[k + 1][i] - a) * u));
            return { background: `rgb(${c[0]},${c[1]},${c[2]})` };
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
    if (!els) return <section className="azu-section azu-flow"><p className="azu-lead">جارٍ التحميل...</p></section>;

    const cell = (e: El) => <button type="button" key={e.z} className={cls(e)} style={{ gridRow: e.r, gridColumn: e.c, ...tint(e) }}
        onClick={() => setSel(e)} aria-label={`${e.en} ${e.ar} ${e.z}`} aria-pressed={sel?.z === e.z}>
        <span className="azu-pt-z">{e.z}</span>
        <span className="azu-pt-s">{e.s}</span>
        <span className="azu-pt-n">{e.en}</span>
    </button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Periodic Table' }]} />
        <div className="azu-kicker">PERIODIC TABLE</div>
        <h1 className="azu-title">الجدول الدوري التفاعلي</h1>
        <p className="azu-lead">اضغط على أي عنصر لتشوف خصائصه. غيّر التلوين لتشوف الفئات، أو الحالة الفيزيائية عند أي درجة حرارة، أو السالبية الكهربية.</p>

        <div className="azu-pt-controls" dir="auto">
            <input className="azu-pt-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو الرمز أو العدد الذري" aria-label="بحث عن عنصر" />
            <div className="azu-pt-modes" role="group" aria-label="التلوين">
                {([['cat', 'الفئات'], ['state', 'الحالة الفيزيائية'], ['en', 'السالبية الكهربية']] as [Mode, string][]).map(([k, l]) =>
                    <button key={k} type="button" className={'azu-pt-mode' + (mode === k ? ' is-on' : '')} onClick={() => setMode(k)} aria-pressed={mode === k}>{l}</button>)}
            </div>
        </div>

        {mode === 'state' && <div className="azu-pt-temp" dir="auto">
            <label htmlFor="pt-t">درجة الحرارة: <b dir="ltr">{T} K</b> <span dir="ltr">({Math.round((T - 273.15) * 10) / 10} °C)</span></label>
            <input id="pt-t" type="range" min={0} max={6000} step={1} value={T} onChange={(e) => setT(Number(e.target.value))} />
            <div className="azu-pt-legend">
                <span><i className="pts-solid" /> صلب</span><span><i className="pts-liquid" /> سائل</span><span><i className="pts-gas" /> غاز</span><span><i className="pts-unk" /> غير معروف (لا توجد بيانات)</span>
            </div>
        </div>}

        {mode === 'cat' && <div className="azu-pt-legend" dir="auto">
            {Object.entries(CAT).map(([k, v]) => <button key={k} type="button" className={'azu-pt-leg' + (cat === k ? ' is-on' : '')} onClick={() => setCat(cat === k ? '' : k)} aria-pressed={cat === k}>
                <i className={'pt-' + v.c} /> {v.ar}</button>)}
        </div>}

        {mode === 'en' && <p className="azu-pt-note" dir="auto">اللون الأزرق للسالبية الأقل، والأحمر للأعلى (مقياس باولنج). الرمادي: لا توجد بيانات.</p>}

        <p className="azu-pt-hint azu-pt-note" dir="auto">اسحب الجدول يمينًا ويسارًا لعرض كل العناصر.</p>
        <div className="azu-pt-scroll" dir="ltr">
            <div className="azu-pt-grid">
                {els.map(cell)}
                <div className="azu-pt-ph" style={{ gridRow: 6, gridColumn: 3 }}>57-71</div>
                <div className="azu-pt-ph" style={{ gridRow: 7, gridColumn: 3 }}>89-103</div>
            </div>
        </div>

        {sel && <article className="azu-pt-detail" dir="auto" aria-live="polite">
            <header>
                <span className={'azu-pt-bigsym' + (mode === 'cat' ? ' pt-' + CAT[sel.cat].c : '')}>{sel.s}</span>
                <div>
                    <h3>{sel.ar} <span dir="ltr">({sel.en})</span></h3>
                    <p>العدد الذري {sel.z} · {CAT[sel.cat].ar}</p>
                </div>
            </header>
            <dl>
                <div><dt>الكتلة الذرية</dt><dd>{fmt(sel.m, 'u')}</dd></div>
                <div><dt>التوزيع الإلكتروني</dt><dd dir="ltr">{sel.cfg || 'غير متاح'}</dd></div>
                <div><dt>السالبية الكهربية (باولنج)</dt><dd>{fmt(sel.x)}</dd></div>
                <div><dt>نصف القطر الذري</dt><dd>{fmt(sel.rad, 'pm')}</dd></div>
                <div><dt>طاقة التأين الأولى</dt><dd>{fmt(sel.ie, 'eV')}</dd></div>
                <div><dt>الألفة الإلكترونية</dt><dd>{fmt(sel.ea, 'eV')}</dd></div>
                <div><dt>أعداد التأكسد</dt><dd dir="ltr">{sel.ox || 'غير متاح'}</dd></div>
                <div><dt>الحالة القياسية</dt><dd>{sel.st === 'Solid' ? 'صلب' : sel.st === 'Liquid' ? 'سائل' : sel.st === 'Gas' ? 'غاز' : 'متوقعة (لم تُقَس)'}</dd></div>
                <div><dt>درجة الانصهار</dt><dd>{fmt(sel.mp, 'K')}</dd></div>
                <div><dt>درجة الغليان</dt><dd>{fmt(sel.bp, 'K')}</dd></div>
                <div><dt>الكثافة</dt><dd>{fmt(sel.d, 'g/cm³')}</dd></div>
                <div><dt>سنة الاكتشاف</dt><dd>{sel.yr === 'Ancient' ? 'قديم (معروف منذ القدم)' : sel.yr || 'غير متاح'}</dd></div>
                {mode === 'state' && <div><dt>الحالة عند {T} K</dt><dd>{STATE_AR[stateAt(sel, T)]}</dd></div>}
            </dl>
        </article>}

        <p className="azu-pt-note" dir="auto">المصدر: مجموعة بيانات الجدول الدوري في PubChem (المكتبة الوطنية الأمريكية للطب NIH). "غير متاح" تعني أن المصدر لا يحتوي القيمة. الأسماء العربية هي الصيغ الشائعة ولم تُراجع بواسطة متخصص. الحالة عند درجة حرارة معينة محسوبة من درجتي الانصهار والغليان وتفترض الضغط الجوي القياسي.</p>
    </section>;
}
