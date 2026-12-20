import React from 'react';
import { Crumb } from './ui';
import { Icon } from './Icon';
import './strings_labrpt';
import { AddToDeck } from './deckAdd';
import { TABLE_MAX_COLS, TABLE_MAX_ROWS } from './deckModel';
import { ensureDeckFonts } from './deckModel';
import { t, useLang, readLang } from './i18n';
import { compile, fmtNum, linearFit, stats } from './plotMath';


/* الموديول ده بيتحمّل وقت فتح أداة العروض بس، فده وقته الصح لتحميل خطوطها. */
ensureDeckFonts();
/* Lab report builder. The student fills a ready structure; the table's formula
   columns, the mean and standard deviation of every column, the least-squares line
   and the percentage error are worked out here in the browser. The PDF comes from the
   browser's own print-to-PDF with a sheet that is laid out for A4 in either language,
   the same way the CV page exports. */

type RLang = 'ar' | 'en';

const L = {
    report: { ar: 'تقرير تجربة معملية', en: 'Laboratory report' },
    name: { ar: 'الاسم', en: 'Name' },
    dept: { ar: 'الكلية والقسم', en: 'Faculty and department' },
    course: { ar: 'المقرر', en: 'Course' },
    group: { ar: 'المجموعة', en: 'Group' },
    date: { ar: 'التاريخ', en: 'Date' },
    supervisor: { ar: 'المشرف', en: 'Supervisor' },
    expNo: { ar: 'رقم التجربة', en: 'Experiment no.' },
    title: { ar: 'عنوان التجربة', en: 'Experiment title' },
    objective: { ar: 'الهدف من التجربة', en: 'Objective' },
    theory: { ar: 'الخلفية النظرية', en: 'Theory' },
    equipment: { ar: 'الأدوات والمواد', en: 'Equipment and materials' },
    steps: { ar: 'خطوات العمل', en: 'Procedure' },
    data: { ar: 'البيانات', en: 'Data' },
    calc: { ar: 'الحسابات', en: 'Calculations' },
    results: { ar: 'النتائج', en: 'Results' },
    conclusion: { ar: 'الاستنتاج والمناقشة', en: 'Conclusion and discussion' },
    colName: { ar: 'الاسم', en: 'Name' },
    colUnit: { ar: 'الوحدة', en: 'Unit' },
    colFormula: { ar: 'المعادلة', en: 'Formula' },
    column: { ar: 'عمود', en: 'Column' },
    row: { ar: 'صف', en: 'Row' },
    mean: { ar: 'المتوسط', en: 'Mean' },
    sd: { ar: 'الانحراف المعياري', en: 'SD' },
    min: { ar: 'أقل قيمة', en: 'Min' },
    max: { ar: 'أكبر قيمة', en: 'Max' },
    n: { ar: 'العدد', en: 'n' },
    fit: { ar: 'الخط المستقيم الأقرب للبيانات (أقل المربعات)', en: 'Least-squares line' },
    slope: { ar: 'الميل', en: 'Slope' },
    intercept: { ar: 'الاعتراض', en: 'Intercept' },
    r2: { ar: 'معامل التحديد R²', en: 'R²' },
    err: { ar: 'نسبة الخطأ', en: 'Percentage error' },
    theo: { ar: 'القيمة النظرية', en: 'Theoretical value' },
    measured: { ar: 'القيمة المقاسة', en: 'Measured value' },
    choose: { ar: 'اختر', en: 'Choose' },
    vsX: { ar: 'المتغير المستقل x', en: 'Independent variable x' },
    vsY: { ar: 'المتغير التابع y', en: 'Dependent variable y' },
    eq: { ar: 'المعادلة', en: 'Equation' },
    noData: { ar: 'مفيش بيانات كفاية', en: 'Not enough data' },
    footer: { ar: 'اتعمل بأدوات منصة كليات العلوم', en: 'Prepared with the AZU Science tools' },
    signature: { ar: 'توقيع المشرف', en: 'Supervisor signature' },
    percent: { ar: '٪', en: '%' },
} as const;

type LKey = keyof typeof L;

const COL_IDS = ['A', 'B', 'C', 'D', 'E', 'F'];

type Col = { id: string; name: string; unit: string; formula: string };

type Rep = {
    lang: RLang;
    title: string; student: string; dept: string; course: string; group: string; date: string; supervisor: string; number: string;
    objective: string; theory: string; equipment: string[]; steps: string[];
    cols: Col[]; rows: string[][];
    theoretical: string; measured: string; fitX: string; fitY: string;
    results: string; conclusion: string; decimals: number;
};

const KEY = 'azu-labreport-v1';

function blank(): Rep {
    return {
        lang: readLang(),
        title: '',
        student: '', dept: '', course: '', group: '', date: '', supervisor: '', number: '',
        objective: '',
        theory: '',
        equipment: ['', '', ''],
        steps: ['', '', ''],
        cols: [
            { id: 'A', name: '', unit: '', formula: '' },
            { id: 'B', name: '', unit: '', formula: '' },
            { id: 'C', name: '', unit: '', formula: '' },
        ],
        rows: [['', '', ''], ['', '', ''], ['', '', '']],
        theoretical: '', measured: '', fitX: 'A', fitY: 'B',
        results: '', conclusion: '', decimals: 3,
    };
}

/* A worked example so the page opens on something real; one button clears it. */
function sample(lang: RLang): Rep {
    const r = blank();
    r.lang = lang;
    if (lang === 'ar') {
        r.title = 'قياس كثافة سائل';
        r.course = 'كيمياء عامة';
        r.objective = 'قياس كثافة سائل مجهول من كتلته وحجمه، ومقارنة النتيجة بالقيمة المعروفة.';
        r.theory = 'الكثافة هي الكتلة في وحدة الحجم: ρ = m / V. تُقاس الكتلة بميزان حساس والحجم بمخبار مدرّج.';
        r.equipment = ['ميزان حساس', 'مخبار مدرّج 100 ml', 'سائل مجهول', 'سحاحة'];
        r.steps = ['نزّن المخبار المدرّج فارغًا وسجّل كتلته.', 'أضف 20 ml من السائل وسجّل الكتلة.', 'كرّر الحجم نفسه ثلاث مرات واحسب الكثافة في كل مرة.'];
        r.cols = [
            { id: 'A', name: 'الكتلة', unit: 'g', formula: '' },
            { id: 'B', name: 'الحجم', unit: 'cm³', formula: '' },
            { id: 'C', name: 'الكثافة', unit: 'g/cm³', formula: 'A/B' },
        ];
        r.results = 'متوسط الكثافة المقاسة 2.101 g/cm³، وميل الخط بين الكتلة والحجم 2.095 g/cm³.';
        r.conclusion = 'النتيجة قريبة من القيمة المعروفة بفارق صغير داخل حدود خطأ القياس، وده بيأكد العلاقة الخطية بين الكتلة والحجم.';
    } else {
        r.title = 'Measuring the density of a liquid';
        r.course = 'General Chemistry';
        r.objective = 'Measure the density of an unknown liquid from its mass and volume, and compare the result with the accepted value.';
        r.theory = 'Density is mass per unit volume: ρ = m / V. Mass is read on a sensitive balance and volume on a graduated cylinder.';
        r.equipment = ['Sensitive balance', '100 ml graduated cylinder', 'Unknown liquid', 'Burette'];
        r.steps = ['Weigh the empty graduated cylinder and record its mass.', 'Add 20 ml of the liquid and record the mass.', 'Repeat for three volumes and work out the density each time.'];
        r.cols = [
            { id: 'A', name: 'Mass', unit: 'g', formula: '' },
            { id: 'B', name: 'Volume', unit: 'cm³', formula: '' },
            { id: 'C', name: 'Density', unit: 'g/cm³', formula: 'A/B' },
        ];
        r.results = 'The mean measured density is 2.101 g/cm³, and the slope of mass against volume is 2.095 g/cm³.';
        r.conclusion = 'The result is close to the accepted value, inside the measurement error, which confirms the straight-line relation between mass and volume.';
    }
    r.rows = [['42.10', '20', ''], ['63.05', '30', ''], ['84.00', '40', '']];
    r.fitX = 'B';
    r.fitY = 'A';
    r.theoretical = '2.10';
    r.measured = 'C';
    return r;
}

function load(): Rep {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
            const v = JSON.parse(raw) as Partial<Rep>;
            const base = blank();
            const merged: Rep = { ...base, ...v };
            if (!Array.isArray(merged.cols) || !merged.cols.length) merged.cols = base.cols;
            if (!Array.isArray(merged.rows) || !merged.rows.length) merged.rows = base.rows;
            if (!Array.isArray(merged.equipment)) merged.equipment = [''];
            if (!Array.isArray(merged.steps)) merged.steps = [''];
            return merged;
        }
    } catch { /* first visit or storage blocked */ }
    return sample(readLang());
}

/* Auto-growing text area: what is typed stays visible when the sheet is printed. */
function TA({ value, onChange, placeholder, label, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; label: string; rows?: number }) {
    const ref = React.useRef<HTMLTextAreaElement | null>(null);
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
    }, [value]);
    return <textarea
        ref={ref}
        className="azu-rpt-ta"
        rows={rows}
        dir="auto"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
    />;
}

function num(text: string): number | null {
    const s = text.trim();
    if (!s) return null;
    const direct = Number(s.replace(',', '.'));
    if (Number.isFinite(direct)) return direct;
    const c = compile(s, []);
    if (!c.ok) return null;
    const v = c.fn({});
    return Number.isFinite(v) ? v : null;
}

export function LabReportPage() {
    useLang();
    const [rep, setRep] = React.useState<Rep>(load);
    const [askClear, setAskClear] = React.useState(false);

    React.useEffect(() => {
        try { localStorage.setItem(KEY, JSON.stringify(rep)); } catch { /* storage blocked */ }
    }, [rep]);

    const set = <K extends keyof Rep>(k: K, v: Rep[K]) => setRep((r) => ({ ...r, [k]: v }));
    const rl = (k: LKey) => L[k][rep.lang];

    const cols = rep.cols;
    const ids = cols.map((c) => c.id);
    /* The expression reader lower-cases names, so column letters are matched in lower
       case while the sheet keeps showing A, B, C. */
    const idsLow = ids.map((id) => id.toLowerCase());

    /* One pass over the table: every cell becomes a number, computed columns included. */
    const table = React.useMemo(() => {
        const out: (number | null)[][] = [];
        for (const row of rep.rows) {
            const env: Record<string, number> = {};
            const vals: (number | null)[] = [];
            cols.forEach((c, i) => {
                const raw = c.formula.trim() || (row[i] ?? '');
                let v: number | null;
                if (!raw.trim()) v = null;
                else if (c.formula.trim()) {
                    const comp = compile(c.formula, idsLow);
                    v = comp.ok ? comp.fn(env) : null;
                    if (v !== null && !Number.isFinite(v)) v = null;
                } else v = num(raw);
                vals.push(v);
                if (v !== null) env[c.id.toLowerCase()] = v;
            });
            out.push(vals);
        }
        return out;
    }, [rep.rows, cols, idsLow]);

    const colStats = React.useMemo(() => cols.map((c, i) => {
        const xs = table.map((r) => r[i]).filter((v): v is number => v !== null);
        return { id: c.id, name: c.name, unit: c.unit, st: stats(xs) };
    }), [table, cols]);

    const fit = React.useMemo(() => {
        const xi = ids.indexOf(rep.fitX);
        const yi = ids.indexOf(rep.fitY);
        if (xi < 0 || yi < 0) return null;
        const pts: { x: number; y: number }[] = [];
        for (const r of table) {
            const x = r[xi];
            const y = r[yi];
            if (x !== null && y !== null) pts.push({ x, y });
        }
        return linearFit(pts);
    }, [table, ids, rep.fitX, rep.fitY]);

    const errPct = React.useMemo(() => {
        const theo = num(rep.theoretical);
        const ci = ids.indexOf(rep.measured);
        if (theo === null || theo === 0 || ci < 0) return null;
        const xs = table.map((r) => r[ci]).filter((v): v is number => v !== null);
        const st = stats(xs);
        if (!st) return null;
        return Math.abs((st.mean - theo) / theo) * 100;
    }, [rep.theoretical, rep.measured, table, ids]);

    /* ---------- table edits ---------- */

    const setCell = (ri: number, ci: number, v: string) => setRep((r) => ({
        ...r,
        rows: r.rows.map((row, i) => (i === ri ? row.map((c, j) => (j === ci ? v : c)) : row)),
    }));

    const addRow = () => setRep((r) => (r.rows.length >= 40 ? r : { ...r, rows: [...r.rows, r.cols.map(() => '')] }));
    const delRow = (ri: number) => setRep((r) => (r.rows.length <= 1 ? r : { ...r, rows: r.rows.filter((_, i) => i !== ri) }));

    const setCol = (ci: number, patch: Partial<Col>) => setRep((r) => ({
        ...r,
        cols: r.cols.map((c, i) => (i === ci ? { ...c, ...patch } : c)),
    }));

    const addCol = () => setRep((r) => {
        if (r.cols.length >= COL_IDS.length) return r;
        const id = COL_IDS[r.cols.length];
        return { ...r, cols: [...r.cols, { id, name: '', unit: '', formula: '' }], rows: r.rows.map((row) => [...row, '']) };
    });

    const delCol = (ci: number) => setRep((r) => {
        if (r.cols.length <= 1) return r;
        return { ...r, cols: r.cols.filter((_, i) => i !== ci), rows: r.rows.map((row) => row.filter((_, i) => i !== ci)) };
    });

    const setList = (k: 'equipment' | 'steps', i: number, v: string) => setRep((r) => ({ ...r, [k]: r[k].map((x, j) => (j === i ? v : x)) }));
    const addList = (k: 'equipment' | 'steps') => setRep((r) => ({ ...r, [k]: [...r[k], ''] }));
    const delList = (k: 'equipment' | 'steps', i: number) => setRep((r) => ({ ...r, [k]: r[k].filter((_, j) => j !== i) }));

    /* جدول الشريحة: نفس أعمدة التجربة بأسمائها ووحداتها، وبالقيم المحسوبة زي ما
       هي في الشيت (الأعمدة اللي معادلتها بتتحسب بتطلع بأرقامها، مش فاضية).
       الصفوف الفاضية بتتشال، والزيادة عن سقف الشريحة بتتقص. */
    const deckTable = () => {
        const colsIn = cols.slice(0, TABLE_MAX_COLS);
        const header = colsIn.map((c) => `${c.name}${c.unit ? ` (${c.unit})` : ''}`.trim() || c.id);
        const used = rep.rows
            .map((r, i) => ({ r, i }))
            .filter(({ r }) => r.some((v, ci) => String(v ?? '').trim() || (cols[ci]?.formula || '').trim()))
            .slice(0, TABLE_MAX_ROWS - 1);
        const rows = used.map(({ i }) => colsIn.map((_, ci) => {
            const v = table[i]?.[ci];
            return v === null || v === undefined ? '' : fmtNum(v, d);
        }));
        return { header: true, rows: [header, ...rows] };
    };

    const d = rep.decimals;
    const numCols = colStats.filter((c) => c.st);

    return <section className="azu-section azu-flow azu-rpt">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.labreport') }]} />
        <div className="azu-kicker">{t('lr.kicker')}</div>
        <h1 className="azu-title">{t('lr.title')}</h1>
        <p className="azu-lead">{t('lr.lead')}</p>

        <div className="azu-rpt-tools">
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => window.print()}>
                <Icon name="download" size={16} /> {t('lr.export')}
            </button>
            <AddToDeck table={deckTable()} defaultTitle={t('lr.deck_slide_title')} />
            <div className="azu-rpt-seg" role="group" aria-label={t('lr.lang')}>
                <button type="button" className={`azu-rpt-segbtn${rep.lang === 'ar' ? ' is-on' : ''}`} aria-pressed={rep.lang === 'ar'} onClick={() => set('lang', 'ar')}>عربي</button>
                <button type="button" className={`azu-rpt-segbtn${rep.lang === 'en' ? ' is-on' : ''}`} aria-pressed={rep.lang === 'en'} onClick={() => set('lang', 'en')}>English</button>
            </div>
            <label className="azu-rpt-inline">
                <span>{t('lr.round')}</span>
                <select className="azu-input" value={d} onChange={(e) => set('decimals', Number(e.target.value))}>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                </select>
            </label>
            {askClear
                ? <span className="azu-rpt-confirm">
                    <span>{t('lr.clear_q')}</span>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { setRep(blank()); setAskClear(false); }}>{t('lr.yes')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAskClear(false)}>{t('lr.no')}</button>
                </span>
                : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAskClear(true)}>{t('lr.clear')}</button>}
        </div>
        <p className="azu-rpt-note">{t('lr.print_note')}</p>

        <article className="azu-rpt-sheet" dir={rep.lang === 'ar' ? 'rtl' : 'ltr'} lang={rep.lang}>
            <header className="azu-rpt-head">
                <div className="azu-rpt-headline">
                    <span className="azu-rpt-kicker">{rl('report')}</span>
                    <input className="azu-rpt-in azu-rpt-title" dir="auto" aria-label={rl('title')} placeholder={rl('title')} value={rep.title} onChange={(e) => set('title', e.target.value)} />
                </div>
                <div className="azu-rpt-meta">
                    <label><span>{rl('name')}</span><input className="azu-rpt-in" dir="auto" value={rep.student} onChange={(e) => set('student', e.target.value)} /></label>
                    <label><span>{rl('dept')}</span><input className="azu-rpt-in" dir="auto" value={rep.dept} onChange={(e) => set('dept', e.target.value)} /></label>
                    <label><span>{rl('course')}</span><input className="azu-rpt-in" dir="auto" value={rep.course} onChange={(e) => set('course', e.target.value)} /></label>
                    <label><span>{rl('group')}</span><input className="azu-rpt-in" dir="auto" value={rep.group} onChange={(e) => set('group', e.target.value)} /></label>
                    <label><span>{rl('expNo')}</span><input className="azu-rpt-in" dir="auto" value={rep.number} onChange={(e) => set('number', e.target.value)} /></label>
                    <label><span>{rl('date')}</span><input className="azu-rpt-in" dir="auto" value={rep.date} onChange={(e) => set('date', e.target.value)} /></label>
                    <label className="azu-rpt-meta-wide"><span>{rl('supervisor')}</span><input className="azu-rpt-in" dir="auto" value={rep.supervisor} onChange={(e) => set('supervisor', e.target.value)} /></label>
                </div>
            </header>

            <section className="azu-rpt-sec">
                <h3><i>1</i>{rl('objective')}</h3>
                <TA value={rep.objective} onChange={(v) => set('objective', v)} label={rl('objective')} rows={2} />
            </section>

            <section className="azu-rpt-sec">
                <h3><i>2</i>{rl('equipment')}</h3>
                <ul className="azu-rpt-list">
                    {rep.equipment.map((x, i) => <li key={i}>
                        <span className="azu-rpt-dot" aria-hidden="true" />
                        <input className="azu-rpt-in" dir="auto" aria-label={`${rl('equipment')} ${i + 1}`} value={x} onChange={(e) => setList('equipment', i, e.target.value)} />
                        <button type="button" className="azu-rpt-del noprint" aria-label={t('lr.remove')} onClick={() => delList('equipment', i)}>×</button>
                    </li>)}
                </ul>
                <button type="button" className="azu-rpt-add noprint" onClick={() => addList('equipment')}>+ {t('lr.add')}</button>
            </section>

            <section className="azu-rpt-sec">
                <h3><i>3</i>{rl('theory')}</h3>
                <TA value={rep.theory} onChange={(v) => set('theory', v)} label={rl('theory')} rows={3} />
            </section>

            <section className="azu-rpt-sec">
                <h3><i>4</i>{rl('steps')}</h3>
                <ol className="azu-rpt-steps">
                    {rep.steps.map((x, i) => <li key={i}>
                        <input className="azu-rpt-in" dir="auto" aria-label={`${rl('steps')} ${i + 1}`} value={x} onChange={(e) => setList('steps', i, e.target.value)} />
                        <button type="button" className="azu-rpt-del noprint" aria-label={t('lr.remove')} onClick={() => delList('steps', i)}>×</button>
                    </li>)}
                </ol>
                <button type="button" className="azu-rpt-add noprint" onClick={() => addList('steps')}>+ {t('lr.add')}</button>
            </section>

            <section className="azu-rpt-sec">
                <h3><i>5</i>{rl('data')}</h3>
                <div className="azu-rpt-tablewrap">
                    <table className="azu-rpt-table">
                        <thead>
                            <tr>
                                <th className="azu-rpt-rownum" scope="col">#</th>
                                {cols.map((c, ci) => <th key={c.id} scope="col">
                                    <div className="azu-rpt-th">
                                        <span className="azu-rpt-col" dir="ltr">{c.id}</span>
                                        <input className="azu-rpt-in azu-rpt-in-th" dir="auto" aria-label={`${rl('column')} ${c.id} ${rl('colName')}`} placeholder={rl('colName')} value={c.name} onChange={(e) => setCol(ci, { name: e.target.value })} />
                                        <input className="azu-rpt-in azu-rpt-in-unit" dir="auto" aria-label={`${rl('column')} ${c.id} ${rl('colUnit')}`} placeholder={rl('colUnit')} value={c.unit} onChange={(e) => setCol(ci, { unit: e.target.value })} />
                                        <input className="azu-rpt-in azu-rpt-in-formula" dir="ltr" aria-label={`${rl('column')} ${c.id} ${rl('colFormula')}`} placeholder="= A/B" value={c.formula} onChange={(e) => setCol(ci, { formula: e.target.value })} />
                                        <button type="button" className="azu-rpt-del noprint" aria-label={t('lr.remove')} onClick={() => delCol(ci)}>×</button>
                                    </div>
                                </th>)}
                                <th className="noprint" scope="col" />
                            </tr>
                        </thead>
                        <tbody>
                            {rep.rows.map((row, ri) => <tr key={ri}>
                                <td className="azu-rpt-rownum">{ri + 1}</td>
                                {cols.map((c, ci) => <td key={c.id}>
                                    {c.formula.trim()
                                        ? <span className="azu-rpt-computed" dir="ltr">{table[ri] && table[ri][ci] !== null ? fmtNum(table[ri][ci] as number, d) : '—'}</span>
                                        : <input className="azu-rpt-in azu-rpt-in-cell" dir="ltr" inputMode="decimal" aria-label={`${rl('column')} ${c.id} ${rl('row')} ${ri + 1}`} value={row[ci] ?? ''} onChange={(e) => setCell(ri, ci, e.target.value)} />}
                                </td>)}
                                <td className="noprint"><button type="button" className="azu-rpt-del" aria-label={t('lr.remove')} onClick={() => delRow(ri)}>×</button></td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>
                <div className="azu-rpt-tablebtns noprint">
                    <button type="button" className="azu-rpt-add" onClick={addRow}>+ {t('lr.add_row')}</button>
                    <button type="button" className="azu-rpt-add" onClick={addCol}>+ {t('lr.add_col')}</button>
                    <span className="azu-rpt-hint">{t('lr.formula_hint')}</span>
                </div>
            </section>

            <section className="azu-rpt-sec">
                <h3><i>6</i>{rl('calc')}</h3>
                {numCols.length === 0 ? <p className="azu-rpt-empty">{rl('noData')}</p> : <>
                    <table className="azu-rpt-table azu-rpt-stats">
                        <thead>
                            <tr>
                                <th scope="col">{rl('column')}</th>
                                <th scope="col">{rl('n')}</th>
                                <th scope="col">{rl('mean')}</th>
                                <th scope="col">{rl('sd')}</th>
                                <th scope="col">{rl('min')}</th>
                                <th scope="col">{rl('max')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {numCols.map((c) => <tr key={c.id}>
                                <td><bdi>{c.id}</bdi>{c.name ? <span className="azu-rpt-cname"> — {c.name}{c.unit ? ` (${c.unit})` : ''}</span> : null}</td>
                                <td dir="ltr">{c.st!.n}</td>
                                <td dir="ltr">{fmtNum(c.st!.mean, d)}</td>
                                <td dir="ltr">{fmtNum(c.st!.sd, d)}</td>
                                <td dir="ltr">{fmtNum(c.st!.min, d)}</td>
                                <td dir="ltr">{fmtNum(c.st!.max, d)}</td>
                            </tr>)}
                        </tbody>
                    </table>

                    <div className="azu-rpt-fitrow">
                        <label className="azu-rpt-pick">
                            <span>{rl('vsX')}</span>
                            <select className="azu-input" value={rep.fitX} onChange={(e) => set('fitX', e.target.value)}>
                                {cols.map((c) => <option key={c.id} value={c.id}>{c.id}{c.name ? ` — ${c.name}` : ''}</option>)}
                            </select>
                        </label>
                        <label className="azu-rpt-pick">
                            <span>{rl('vsY')}</span>
                            <select className="azu-input" value={rep.fitY} onChange={(e) => set('fitY', e.target.value)}>
                                {cols.map((c) => <option key={c.id} value={c.id}>{c.id}{c.name ? ` — ${c.name}` : ''}</option>)}
                            </select>
                        </label>
                    </div>
                    <p className="azu-rpt-fit" dir="ltr">
                        {fit
                            ? `y = ${fmtNum(fit.m, d)} x ${fit.b < 0 ? '−' : '+'} ${fmtNum(Math.abs(fit.b), d)}   ·   R² = ${fmtNum(fit.r2, 4)}   ·   n = ${fit.n}`
                            : rl('noData')}
                    </p>
                    {fit ? <p className="azu-rpt-fitlbl">{rl('fit')}: {rl('slope')} {fmtNum(fit.m, d)} · {rl('intercept')} {fmtNum(fit.b, d)} · {rl('r2')} {fmtNum(fit.r2, 4)}</p> : null}

                    <div className="azu-rpt-fitrow">
                        <label className="azu-rpt-pick">
                            <span>{rl('theo')}</span>
                            <input className="azu-input" dir="ltr" inputMode="decimal" value={rep.theoretical} onChange={(e) => set('theoretical', e.target.value)} />
                        </label>
                        <label className="azu-rpt-pick">
                            <span>{rl('measured')}</span>
                            <select className="azu-input" value={rep.measured} onChange={(e) => set('measured', e.target.value)}>
                                <option value="">{rl('choose')}</option>
                                {cols.map((c) => <option key={c.id} value={c.id}>{c.id}{c.name ? ` — ${c.name}` : ''}</option>)}
                            </select>
                        </label>
                    </div>
                    {errPct !== null ? <p className="azu-rpt-err" dir="auto">{rl('err')} = <bdi dir="ltr">{fmtNum(errPct, Math.min(d, 2))}</bdi> <bdi>{rl('percent')}</bdi></p> : null}
                </>}
            </section>

            <section className="azu-rpt-sec">
                <h3><i>7</i>{rl('results')}</h3>
                <TA value={rep.results} onChange={(v) => set('results', v)} label={rl('results')} rows={3} />
            </section>

            <section className="azu-rpt-sec">
                <h3><i>8</i>{rl('conclusion')}</h3>
                <TA value={rep.conclusion} onChange={(v) => set('conclusion', v)} label={rl('conclusion')} rows={3} />
            </section>

            <footer className="azu-rpt-foot">
                <span>{rl('signature')}: ______________________</span>
                <span>{rl('footer')}</span>
            </footer>
        </article>
    </section>;
}
