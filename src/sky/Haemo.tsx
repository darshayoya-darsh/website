import React from 'react';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import './haemo.css';

/* شريحة العد (هيموسيتوميتر) — نيو باور.
   الطالب بيعدّ الخلايا بإيده جوه المربعات الخمسة، والنظام بيحسب التركيز.
   مفيش أي رقم بيطلع من عندنا: لو مفيش معامل تخفيف مكتوب، مفيش نتيجة.
   الصورة مسحة دم حقيقية بترخيص حر، والشبكة مرسومة فوقها — مش صورة شريحة عد. */

const IMG = `${import.meta.env.BASE_URL}slides/hae-025.webp`;
const CREDIT = {
    title: 'Peripheral blood smear.jpg',
    author: 'Microrao',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    page: 'https://commons.wikimedia.org/wiki/File:Peripheral_blood_smear.jpg',
};

/* هندسة شبكة نيو باور: المربع الأوسط 1 مم² مقسوم 5×5، مساحة المربع الصغير
   0.04 مم²، وعمق الحجرة 0.1 مم. بنعدّ خمسة مربعات: الأربع أركان والوسط. */
const CELLS = 5;
const SQ_MM2 = 0.04;      /* مساحة المربع الصغير */
const DEPTH_MM = 0.1;     /* عمق الحجرة */
const COUNTED = 5;        /* المربعات المعدودة */
const VOL_UL = COUNTED * SQ_MM2 * DEPTH_MM;   /* = 0.02 ميكرولتر */
const PER_UL = 1 / VOL_UL;                    /* = 50 */

/* الشبكة بتحتل من 8% لـ 92% من الصورة عشان تفضل بعيدة عن الحواف. */
const G0 = 8, G1 = 92, SPAN = G1 - G0, CELL = SPAN / CELLS;

type Square = { r: number; c: number };
const COUNT_SQUARES: Square[] = [
    { r: 0, c: 0 }, { r: 0, c: 4 }, { r: 2, c: 2 }, { r: 4, c: 0 }, { r: 4, c: 4 },
];
const sqIndex = (r: number, c: number) => COUNT_SQUARES.findIndex((s) => s.r === r && s.c === c);

type Mark = { sq: number; x: number; y: number };

const nf = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
const nf2 = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

export function HaemoTool() {
    const L = (en: string, arabic: string) => pickLang(en, arabic);

    const [marks, setMarks] = React.useState<Mark[]>([]);
    const [dilRaw, setDilRaw] = React.useState('');
    const [askDil, setAskDil] = React.useState(false);
    const box = React.useRef<HTMLDivElement>(null);

    const dilution = Number(dilRaw.replace(',', '.'));
    const dilOk = dilRaw.trim() !== '' && Number.isFinite(dilution) && dilution >= 1;

    const perSquare = COUNT_SQUARES.map((_, i) => marks.filter((m) => m.sq === i).length);
    const total = marks.length;
    const before = total * PER_UL;
    const after = before * (dilOk ? dilution : 0);

    const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
        const el = box.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * 100;
        const py = ((e.clientY - r.top) / r.height) * 100;
        if (px < G0 || px > G1 || py < G0 || py > G1) return;
        const c = Math.min(CELLS - 1, Math.floor((px - G0) / CELL));
        const row = Math.min(CELLS - 1, Math.floor((py - G0) / CELL));
        const sq = sqIndex(row, c);
        if (sq < 0) return;   /* المربعات غير المعدودة مش بتستقبل عدّ */
        setMarks((prev) => {
            /* ضغطة تانية على نفس الخلية بتمسحها (عدّ بالغلط) */
            const near = prev.findIndex((m) => m.sq === sq && Math.hypot(m.x - px, m.y - py) < 2.4);
            if (near >= 0) return prev.filter((_, i) => i !== near);
            return [...prev, { sq, x: px, y: py }];
        });
    };

    const reset = () => { setMarks([]); };

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: L('Tools', 'الأدوات'), to: '/tools' }, { label: L('Blood cell count', 'عدّ خلايا الدم') }]} />
        <div className="azu-kicker">{L('HAEMATOLOGY', 'علم الدم')}</div>
        <h1 className="azu-title">{L('Blood cell counting — Neubauer chamber', 'عدّ خلايا الدم — شريحة نيو باور')}</h1>
        <p className="azu-pf-lead" dir="auto">
            {L('Load the diluted blood sample, count the cells inside the five squares (the four corners and the centre), and the platform works out the concentration. Tap a cell to count it, tap it again to take it back.',
                'حمّل عينة الدم المخففة، وعُدّ الخلايا جوه المربعات الخمسة (الأربع أركان والوسط)، والمنصة بتحسب التركيز. دوس على الخلية تتحسب، ودوس عليها تاني تتشال.')}
        </p>

        <p className="azu-haemo-note" dir="auto">
            <Icon name="slide" size={16} />{' '}
            {L('The grid is drawn as an overlay on a real blood-smear photo (not a photo of a counting chamber).',
                'الشبكة مرسومة فوق صورة مسحة دم حقيقية، مش صورة شريحة عد.')}
        </p>

        <div className="azu-haemo-wrap" dir="auto">
            <div className="azu-haemo-stage">
                <div className="azu-haemo-img" ref={box} onClick={onTap} role="button" tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Escape') reset(); }}
                    aria-label={L('Counting grid over a blood smear', 'شبكة العد فوق مسحة دم')}>
                    <img src={IMG} alt={L('Peripheral blood smear', 'مسحة دم طرفية')} draggable={false} />
                    <svg className="azu-haemo-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                        {/* المربع الأوسط (1 مم²) */}
                        <rect x={G0} y={G0} width={SPAN} height={SPAN} className="azu-haemo-area" />
                        {/* خطوط 5×5 */}
                        {Array.from({ length: CELLS - 1 }, (_, i) => (
                            <g key={i}>
                                <line x1={G0 + (i + 1) * CELL} y1={G0} x2={G0 + (i + 1) * CELL} y2={G1} className="azu-haemo-line" />
                                <line x1={G0} y1={G0 + (i + 1) * CELL} x2={G1} y2={G0 + (i + 1) * CELL} className="azu-haemo-line" />
                            </g>
                        ))}
                        {/* المربعات المعدودة */}
                        {COUNT_SQUARES.map((s, i) => <rect key={i} x={G0 + s.c * CELL} y={G0 + s.r * CELL}
                            width={CELL} height={CELL} className="azu-haemo-counted" />)}
                        {/* العلامات */}
                        {marks.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={0.85} className="azu-haemo-mark" />)}
                    </svg>
                </div>
                <div className="azu-haemo-bar">
                    <span className="azu-haemo-total">{L('Counted so far', 'المعدود لحد دلوقتي')}: <b>{nf(total)}</b></span>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={reset} disabled={!marks.length}>
                        <Icon name="undo" size={16} /> {L('Clear the count', 'امسح العدّ')}
                    </button>
                </div>
            </div>

            <div className="azu-haemo-panel">
                <h2 className="azu-haemo-h">{L('Per square', 'لكل مربع')}</h2>
                <ul className="azu-haemo-squares">
                    {COUNT_SQUARES.map((s, i) => <li key={i}>
                        <span>{L(`Square ${i + 1}`, `المربع ${i + 1}`)}</span>
                        <b>{nf(perSquare[i])}</b>
                        <button type="button" className="azu-haemo-mini" onClick={() => setMarks((p) => p.filter((m) => m.sq !== i))}
                            disabled={!perSquare[i]} aria-label={L('Clear this square', 'امسح المربع ده')}>×</button>
                    </li>)}
                </ul>

                <h2 className="azu-haemo-h">{L('Dilution factor', 'معامل التخفيف')}</h2>
                <div className="azu-haemo-dil">
                    <input type="text" inputMode="decimal" value={dilRaw} placeholder={L('e.g. 20', 'مثال: 20')}
                        onChange={(e) => { setDilRaw(e.target.value); setAskDil(false); }}
                        aria-label={L('Dilution factor', 'معامل التخفيف')} />
                    <span>{L('×', '×')}</span>
                </div>
                {askDil && <p className="azu-admin-err" role="alert" dir="auto">
                    {L('Enter the dilution factor you used first. The platform will not assume one.',
                        'اكتب معامل التخفيف اللي استخدمته الأول. المنصة مش هتفترض واحد من عندها.')}
                </p>}
                <p className="azu-haemo-hint" dir="auto">
                    {L('A 1:20 dilution is written 20.', 'تخفيف 1:20 بيتكتب 20.')}
                </p>

                <h2 className="azu-haemo-h">{L('The result', 'النتيجة')}</h2>
                {total === 0
                    ? <p className="azu-admin-note" dir="auto">{L('Start counting: tap a cell inside one of the five squares.', 'ابدأ العدّ: دوس على خلية جوه واحد من المربعات الخمسة.')}</p>
                    : !dilOk
                        ? <button type="button" className="azu-btn azu-btn-primary" onClick={() => setAskDil(true)}>
                            {L('Show the result', 'اعرض النتيجة')}
                        </button>
                        : <ol className="azu-haemo-work" dir="auto">
                            <li>
                                {L(`Cells counted in the five squares = ${nf(total)}`,
                                    `الخلايا المعدودة في المربعات الخمسة = ${nf(total)}`)}
                            </li>
                            <li>
                                {L(`Volume counted = 5 × 0.04 mm² × 0.1 mm = ${nf2(VOL_UL)} µL`,
                                    `الحجم المعدود = 5 × 0.04 مم² × 0.1 مم = ${nf2(VOL_UL)} ميكرولتر`)}
                            </li>
                            <li>
                                {L(`Before dilution = ${nf(total)} ÷ ${nf2(VOL_UL)} µL = ${nf(before)} cells/µL`,
                                    `قبل التخفيف = ${nf(total)} ÷ ${nf2(VOL_UL)} ميكرولتر = ${nf(before)} خلية/ميكرولتر`)}
                            </li>
                            <li>
                                {L(`After dilution = ${nf(before)} × ${nf(dilution)} = ${nf(after)} cells/µL`,
                                    `بعد التخفيف = ${nf(before)} × ${nf(dilution)} = ${nf(after)} خلية/ميكرولتر`)}
                            </li>
                        </ol>}
                {total > 0 && dilOk && <div className="azu-haemo-final" dir="auto">
                    <span>{L('Concentration', 'التركيز')}</span>
                    <b>{nf(after)} <small>{L('cells/µL', 'خلية/ميكرولتر')}</small></b>
                </div>}

                <h2 className="azu-haemo-h">{L('The image', 'الصورة')}</h2>
                <p className="azu-haemo-credit" dir="auto">
                    {L('Peripheral blood smear', 'مسحة دم طرفية')} — {CREDIT.author},{' '}
                    <a href={CREDIT.page} target="_blank" rel="noreferrer">{CREDIT.title}</a>,{' '}
                    <a href={CREDIT.licenceUrl} target="_blank" rel="noreferrer">{CREDIT.licence}</a>
                </p>
            </div>
        </div>
    </section>;
}
