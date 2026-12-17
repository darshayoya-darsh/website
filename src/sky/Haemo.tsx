import React from 'react';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import './haemo.css';

/* شريحة العد (هيموسيتوميتر) — نيو باور.
   الخلفية صورة حقيقية لشريحة نيو باور محسّنة تحت الميكروسكوب، فيها الشبكة المحفورة والخلايا،
   بترخيص ملكية عامة. الشبكة الملوّنة اللي فوق هي شبكة العدّ بتاعة المنصة، متظبطة على خطوط
   الصورة المحفورة، وبتميّز المربعات المطلوبة في كل وضع.

   مفيش رقم بيطلع من عندنا: لو مفيش معامل تخفيف مكتوب، مفيش نتيجة. */

const IMG = `${import.meta.env.BASE_URL}slides/haemo-chamber.jpg`;
const CREDIT = {
    title: 'Neubauer improved with cells.jpg',
    author: 'User:Alcibiades',
    licence: 'Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Neubauer_improved_with_cells.jpg',
};

/* حدود الشبكة المحفورة في الصورة، مقاسة من خطوطها التلاتية (نسبة من عرض/طول الصورة). */
const GX0 = 15.4, GX1 = 87.5;
const GY0 = 15.3, GY1 = 93.1;
const COLS = 5, ROWS = 5;

type Mode = 'rbc' | 'wbc' | 'plt';

/* كل وضع: مربعات العدّ، وحجم السائل المعدود، والطريقة القياسية للتخفيف.
   الحجم = عدد المربعات × مساحة المربع (مم²) × عمق الحجرة (0.1 مم) = ميكرولتر. */
const MODES: Record<Mode, {
    sq: { r: number; c: number }[];
    volUl: number;
    std: string;
    cells: string;
}> = {
    rbc: {
        sq: [{ r: 0, c: 0 }, { r: 0, c: 4 }, { r: 2, c: 2 }, { r: 4, c: 0 }, { r: 4, c: 4 }],
        volUl: 5 * 0.04 * 0.1,          /* 0.02 ميكرولتر */
        std: '1:200',
        cells: 'red',
    },
    plt: {
        sq: [{ r: 0, c: 0 }, { r: 0, c: 4 }, { r: 2, c: 2 }, { r: 4, c: 0 }, { r: 4, c: 4 }],
        volUl: 5 * 0.04 * 0.1,
        std: '1:20',
        cells: 'platelets',
    },
    wbc: {
        /* الطريقة الكلاسيكية بتعدّ في أربع مربعات كبيرة (١ مم² لكل واحد) في أركان الشريحة،
           والصورة المتاحة بتوضح المربع الأوسط الكامل، فبنستخدم عدّ المربع الكامل:
           ٢٥ مربع صغير × ٠.٠٤ مم² = ١ مم²، × ٠.١ مم = ٠.١ ميكرولتر. */
        sq: Array.from({ length: 25 }, (_, i) => ({ r: Math.floor(i / 5), c: i % 5 })),
        volUl: 1 * 0.1,
        std: '1:20',
        cells: 'white',
    },
};

type Mark = { sq: number; x: number; y: number };

const nf = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
const nf2 = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

export function HaemoTool() {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const [mode, setMode] = React.useState<Mode>('rbc');
    const [marks, setMarks] = React.useState<Record<Mode, Mark[]>>({ rbc: [], wbc: [], plt: [] });
    const [dil, setDil] = React.useState<Record<Mode, string>>({ rbc: '', wbc: '', plt: '' });
    const [askDil, setAskDil] = React.useState(false);
    const box = React.useRef<HTMLDivElement>(null);

    const spec = MODES[mode];
    const mine = marks[mode];
    const dilRaw = dil[mode];
    const dilution = Number(dilRaw.replace(',', '.'));
    const dilOk = dilRaw.trim() !== '' && Number.isFinite(dilution) && dilution >= 1;
    const perUl = 1 / spec.volUl;
    const total = mine.length;
    const before = total * perUl;
    const after = before * (dilOk ? dilution : 0);

    const cw = (GX1 - GX0) / COLS, ch = (GY1 - GY0) / ROWS;
    const cellRect = (r: number, c: number) => ({ x: GX0 + c * cw, y: GY0 + r * ch, w: cw, h: ch });
    const sqOf = (r: number, c: number) => spec.sq.findIndex((s) => s.r === r && s.c === c);

    const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
        const el = box.current;
        if (!el) return;
        const b = el.getBoundingClientRect();
        const px = ((e.clientX - b.left) / b.width) * 100;
        const py = ((e.clientY - b.top) / b.height) * 100;
        const c = Math.floor((px - GX0) / cw);
        const r = Math.floor((py - GY0) / ch);
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
        const sq = sqOf(r, c);
        if (sq < 0) return;   /* المربعات اللي مش داخلة في الوضع الحالي مش بتستقبل عدّ */
        setMarks((prev) => {
            const list = prev[mode];
            const near = list.findIndex((m) => m.sq === sq && Math.hypot(m.x - px, m.y - py) < 2.2);
            const next = near >= 0 ? list.filter((_, i) => i !== near) : [...list, { sq, x: px, y: py }];
            return { ...prev, [mode]: next };
        });
    };

    const setModeSafe = (m: Mode) => { setMode(m); setAskDil(false); };

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: L('Tools', 'الأدوات'), to: '/tools' }, { label: L('Blood cell count', 'عدّ خلايا الدم') }]} />
        <div className="azu-kicker">{L('HAEMATOLOGY', 'علم الدم')}</div>
        <h1 className="azu-title">{L('Blood cell counting — Neubauer chamber', 'عدّ خلايا الدم — شريحة نيو باور')}</h1>
        <p className="azu-pf-lead" dir="auto">
            {L('Pick what you are counting, load the diluted sample, and count the cells inside the marked squares. The platform works out the concentration from the count, the volume and your dilution.',
                'اختار اللي بتعدّه، حمّل العينة المخففة، وعُدّ الخلايا جوه المربعات المعلّمة. المنصة بتحسب التركيز من العدّ والحجم ومعامل التخفيف.')}
        </p>

        <div className="azu-haemo-modes" role="tablist" aria-label={L('What are you counting?', 'بتعدّ إيه؟')}>
            {(['rbc', 'wbc', 'plt'] as Mode[]).map((m) => <button key={m} type="button" role="tab" aria-selected={mode === m}
                className={mode === m ? 'azu-haemo-mode on' : 'azu-haemo-mode'} onClick={() => setModeSafe(m)}>
                {m === 'rbc' ? L('Red cells', 'كرات الدم الحمراء') : m === 'wbc' ? L('White cells', 'كرات الدم البيضاء') : L('Platelets', 'الصفائح الدموية')}
            </button>)}
        </div>

        <p className="azu-haemo-note" dir="auto">
            <Icon name="slide" size={16} />{' '}
            {mode === 'wbc'
                ? L('The photograph is a real Neubauer chamber with its etched grid. The classic white-cell method counts four 1 mm² corner squares; this photograph shows the whole central square, so the app uses the central-square method: all 25 small squares = 1 mm² × 0.1 mm = 0.1 µL.',
                    'الصورة شريحة نيو باور حقيقية بشبكتها المحفورة. الطريقة الكلاسيكية لكرات الدم البيضاء بتعدّ أربع مربعات كبيرة (١ مم² لكل واحد) في الأركان؛ الصورة دي بتوضح المربع الأوسط الكامل، فالمنصة بتستخدم طريقة المربع الكامل: ٢٥ مربع صغير = ١ مم² × ٠.١ مم = ٠.١ ميكرولتر.')
                : L('The photograph is a real Neubauer chamber with its etched grid. The coloured squares are the counting grid the app uses, drawn over the chamber photo; the five squares are the four corners and the centre of the central 1 mm².',
                    'الصورة شريحة نيو باور حقيقية بشبكتها المحفورة. المربعات الملوّنة هي شبكة العدّ بتاعة المنصة مرسومة فوق صورة الشريحة؛ المربعات الخمسة هي الأربع أركان ووسط المربع الأوسط (١ مم²).')}
        </p>

        <div className="azu-haemo-wrap" dir="auto">
            <div className="azu-haemo-stage">
                <div className="azu-haemo-img" ref={box} onClick={onTap} role="button" tabIndex={0}
                    aria-label={L('Counting grid over a real Neubauer chamber', 'شبكة العدّ فوق شريحة نيو باور حقيقية')}>
                    <img src={IMG} alt={L('Neubauer improved counting chamber with cells', 'شريحة نيو باور محسّنة عليها خلايا')} draggable={false} />
                    <svg className="azu-haemo-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                        <rect x={GX0} y={GY0} width={GX1 - GX0} height={GY1 - GY0} className="azu-haemo-area" />
                        {Array.from({ length: COLS - 1 }, (_, i) => (
                            <line key={`v${i}`} x1={GX0 + (i + 1) * cw} y1={GY0} x2={GX0 + (i + 1) * cw} y2={GY1} className="azu-haemo-line" />
                        ))}
                        {Array.from({ length: ROWS - 1 }, (_, i) => (
                            <line key={`h${i}`} x1={GX0} y1={GY0 + (i + 1) * ch} x2={GX1} y2={GY0 + (i + 1) * ch} className="azu-haemo-line" />
                        ))}
                        {spec.sq.map((s, i) => {
                            const rc = cellRect(s.r, s.c);
                            return <rect key={i} x={rc.x} y={rc.y} width={rc.w} height={rc.h} className="azu-haemo-counted" />;
                        })}
                        {mine.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={0.8} className="azu-haemo-mark" />)}
                    </svg>
                </div>
                <div className="azu-haemo-bar">
                    <span className="azu-haemo-total">{L('Counted so far', 'المعدود لحد دلوقتي')}: <b>{nf(total)}</b></span>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => setMarks((p) => ({ ...p, [mode]: [] }))} disabled={!total}>
                        <Icon name="undo" size={16} /> {L('Clear the count', 'امسح العدّ')}
                    </button>
                </div>
            </div>

            <div className="azu-haemo-panel">
                <h2 className="azu-haemo-h">{L('This mode', 'الوضع الحالي')}</h2>
                <ul className="azu-haemo-facts">
                    <li><span>{L('Counting squares', 'مربعات العدّ')}</span><b>{mode === 'wbc' ? L('all 25', '٢٥ كلها') : L('5', '٥')}</b></li>
                    <li><span>{L('Volume counted', 'الحجم المعدود')}</span><b>{nf2(spec.volUl)} µL</b></li>
                    <li><span>{L('Standard dilution', 'التخفيف القياسي')}</span><b>{spec.std}</b></li>
                </ul>

                <h2 className="azu-haemo-h">{L('Dilution factor', 'معامل التخفيف')}</h2>
                <div className="azu-haemo-dil">
                    <input type="text" inputMode="decimal" value={dilRaw} placeholder={L('e.g. 20', 'مثال: 20')}
                        onChange={(e) => { const v = e.target.value; setDil((p) => ({ ...p, [mode]: v })); setAskDil(false); }}
                        aria-label={L('Dilution factor', 'معامل التخفيف')} />
                    <span>×</span>
                </div>
                {askDil && <p className="azu-admin-err" role="alert" dir="auto">
                    {L('Enter the dilution factor you used first. The platform will not assume one.',
                        'اكتب معامل التخفيف اللي استخدمته الأول. المنصة مش هتفترض واحد من عندها.')}
                </p>}
                <p className="azu-haemo-hint" dir="auto">
                    {L(`A 1:${spec.std.split(':')[1]} dilution is written ${spec.std.split(':')[1]}. The standard is a guide, not a default.`,
                        `تخفيف 1:${spec.std.split(':')[1]} بيتكتب ${spec.std.split(':')[1]}. الرقم القياسي ده دليل، مش افتراض.`)}
                </p>

                <h2 className="azu-haemo-h">{L('The result', 'النتيجة')}</h2>
                {total === 0
                    ? <p className="azu-admin-note" dir="auto">{L('Start counting: tap a cell inside one of the marked squares.', 'ابدأ العدّ: دوس على خلية جوه واحد من المربعات المعلّمة.')}</p>
                    : !dilOk
                        ? <button type="button" className="azu-btn azu-btn-primary" onClick={() => setAskDil(true)}>
                            {L('Show the result', 'اعرض النتيجة')}
                        </button>
                        : <ol className="azu-haemo-work" dir="auto">
                            <li>{L(`Cells counted = ${nf(total)}`, `الخلايا المعدودة = ${nf(total)}`)}</li>
                            <li>{L(`Volume counted = ${nf2(spec.volUl)} µL`, `الحجم المعدود = ${nf2(spec.volUl)} ميكرولتر`)}</li>
                            <li>{L(`Before dilution = ${nf(total)} ÷ ${nf2(spec.volUl)} µL = ${nf(before)} cells/µL`,
                                `قبل التخفيف = ${nf(total)} ÷ ${nf2(spec.volUl)} ميكرولتر = ${nf(before)} خلية/ميكرولتر`)}</li>
                            <li>{L(`After dilution = ${nf(before)} × ${nf(dilution)} = ${nf(after)} cells/µL`,
                                `بعد التخفيف = ${nf(before)} × ${nf(dilution)} = ${nf(after)} خلية/ميكرولتر`)}</li>
                        </ol>}
                {total > 0 && dilOk && <div className="azu-haemo-final" dir="auto">
                    <span>{L('Concentration', 'التركيز')}</span>
                    <b>{nf(after)} <small>{L('cells/µL', 'خلية/ميكرولتر')}</small></b>
                </div>}

                <h2 className="azu-haemo-h">{L('The photograph', 'الصورة')}</h2>
                <p className="azu-haemo-credit" dir="auto">
                    {L('Neubauer improved counting chamber with cells', 'شريحة نيو باور محسّنة عليها خلايا')} — {CREDIT.author},{' '}
                    <a href={CREDIT.page} target="_blank" rel="noreferrer">{CREDIT.title}</a>, {CREDIT.licence}
                </p>
            </div>
        </div>
    </section>;
}
