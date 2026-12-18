/* تحصين النشر: كوميت اختباري تافه للتأكد إن الدفع على gh-pages لسه شغال. */
import React from 'react';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import './haemo.css';
import { MEDIA_BASE } from '../media';

/* شريحة العد (هيموسيتوميتر) — نيو باور.
   الشريحة الكاملة ٣ × ٣ مم: أربع مربعات كبيرة (١ مم² لكل واحد) في الأركان، ومربع أوسط ١ مم²
   فيه ٢٥ مربع صغير. الكرات البيضاء بتتعدّ في الأركان الأربعة، والكرات الحمراء والصفيحات في
   المربع الأوسط. مفيش صورة واحدة بالميكروسكوب تبيّن الخمسة كلهم وخلايا قابلة للعدّ (مجال عدسة
   ٤٠× حوالي ٠.٤ مم)، فالأداة بتعرض خريطة للشريحة كاملة، وسطح العدّ بيتغيّر مع المنطقة النشطة.

   مفيش رقم بيطلع من عندنا: لو مفيش معامل تخفيف مكتوب، مفيش نتيجة. */

const IMG = `${MEDIA_BASE}slides/haemo-chamber.jpg`;
const CREDIT = {
    title: 'Neubauer improved with cells.jpg',
    author: 'User:Alcibiades',
    licence: 'Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Neubauer_improved_with_cells.jpg',
};

/* حدود الشبكة المحفورة في صورة المربع الأوسط، مقاسة من خطوطها التلاتية (نسبة من عرض/طول الصورة). */
const GX0 = 15.4, GX1 = 87.5;
const GY0 = 15.3, GY1 = 93.1;
const COLS = 5, ROWS = 5;

/* أربع مربعات الأركان في السطح المرسوم: ١ مم² لكل واحد، ومقسوم ٤ × ٤ زي المحفور في الشريحة. */
const CORNERS = [{ x: 4, y: 4 }, { x: 52, y: 4 }, { x: 4, y: 52 }, { x: 52, y: 52 }];
const CORNER_SIDE = 44, CORNER_SUB = 4;

type Mode = 'rbc' | 'wbc' | 'plt';
type Region = 'centre' | 'corners';

/* كل وضع: المنطقة اللي بيتعدّ فيها، ومربعات العدّ، وحجم السائل المعدود، والطريقة القياسية للتخفيف.
   الحجم = عدد المربعات × مساحة المربع (مم²) × عمق الحجرة (0.1 مم) = ميكرولتر. */
const MODES: Record<Mode, {
    region: Region;
    sq: { r: number; c: number }[];
    volUl: number;
    std: string;
    cells: string;
}> = {
    rbc: {
        region: 'centre',
        sq: [{ r: 0, c: 0 }, { r: 0, c: 4 }, { r: 2, c: 2 }, { r: 4, c: 0 }, { r: 4, c: 4 }],
        volUl: 5 * 0.04 * 0.1,          /* 0.02 ميكرولتر */
        std: '1:200',
        cells: 'red',
    },
    plt: {
        region: 'centre',
        sq: [{ r: 0, c: 0 }, { r: 0, c: 4 }, { r: 2, c: 2 }, { r: 4, c: 0 }, { r: 4, c: 4 }],
        volUl: 5 * 0.04 * 0.1,
        std: '1:20',
        cells: 'platelets',
    },
    wbc: {
        /* الطريقة الكلاسيكية: أربع مربعات كبيرة (١ مم² لكل واحد) في أركان الشريحة،
           ٤ × ١ مم² × ٠.١ مم = ٠.٤ ميكرولتر. */
        region: 'corners',
        sq: [],
        volUl: 4 * 1 * 0.1,
        std: '1:20',
        cells: 'white',
    },
};

type Mark = { sq: number; x: number; y: number };

const nf = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
const nf2 = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

/* خريطة الشريحة كاملة بمقياسها: ٣ × ٣ مم، تسعة مربعات، والمنطقة النشطة هي المضوّية. */
function ChamberMap({ region }: { region: Region }) {
    const u = 100;                      /* ١ مم = ١٠٠ وحدة */
    const subs = (x: number, y: number, n: number) => Array.from({ length: n - 1 }, (_, k) => {
        const p = (k + 1) * u / n;
        return <g key={k}>
            <line x1={x + p} y1={y} x2={x + p} y2={y + u} className="azu-haemo-mapsub" />
            <line x1={x} y1={y + p} x2={x + u} y2={y + p} className="azu-haemo-mapsub" />
        </g>;
    });
    return <svg className="azu-haemo-map" viewBox="0 0 300 300" role="img"
        aria-label="Neubauer chamber: 3 by 3 millimetres, four corner squares and the central square">
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => {
            const isCorner = r !== 1 && c !== 1;
            const isCentre = r === 1 && c === 1;
            const on = region === 'corners' ? isCorner : isCentre;
            return <g key={`${r}${c}`}>
                <rect x={c * u} y={r * u} width={u} height={u}
                    className={on ? 'azu-haemo-mapcell on' : 'azu-haemo-mapcell'} />
                {isCorner && subs(c * u, r * u, 4)}
                {isCentre && subs(c * u, r * u, 5)}
            </g>;
        }))}
        <rect x="0" y="0" width="300" height="300" className="azu-haemo-mapframe" />
    </svg>;
}

export function HaemoTool() {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const [mode, setMode] = React.useState<Mode>('rbc');
    const [marks, setMarks] = React.useState<Record<Mode, Mark[]>>({ rbc: [], wbc: [], plt: [] });
    const [dil, setDil] = React.useState<Record<Mode, string>>({ rbc: '', wbc: '', plt: '' });
    const [askDil, setAskDil] = React.useState(false);
    /* قاعدة الحدود: الخلية اللي على الحد العلوي أو الشمال بتتعدّ، واللي على السفلي أو اليمين لأ.
       لما الطالب يدوس على خلية في الناحية المستبعدة بنقولّه السبب ومش بنعدّها. */
    const [edgeWarn, setEdgeWarn] = React.useState<{ mode: Mode; side: 'bottom' | 'right' } | null>(null);
    const [excluded, setExcluded] = React.useState<Record<Mode, number>>({ rbc: 0, wbc: 0, plt: 0 });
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
    const cornerOf = (px: number, py: number) => CORNERS.findIndex((p) =>
        px >= p.x && px <= p.x + CORNER_SIDE && py >= p.y && py <= p.y + CORNER_SIDE);

    const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
        const el = box.current;
        if (!el) return;
        const b = el.getBoundingClientRect();
        const px = ((e.clientX - b.left) / b.width) * 100;
        const py = ((e.clientY - b.top) / b.height) * 100;
        let sq: number;
        let rect: { x: number; y: number; w: number; h: number };
        if (spec.region === 'corners') {
            sq = cornerOf(px, py);
            if (sq < 0) return;      /* برّه الأركان الأربعة مفيش عدّ */
            const p = CORNERS[sq];
            rect = { x: p.x, y: p.y, w: CORNER_SIDE, h: CORNER_SIDE };
        } else {
            const c = Math.floor((px - GX0) / cw);
            const r = Math.floor((py - GY0) / ch);
            if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
            sq = sqOf(r, c);
            if (sq < 0) return;      /* المربعات اللي مش داخلة في الوضع الحالي مش بتستقبل عدّ */
            rect = cellRect(r, c);
        }
        /* عرض شريط الحد: خلية لامسة الخط. المربع الصغير في النص أضيق من الركن، فالشريط بيتقاس بنسبته. */
        const band = Math.max(1.2, Math.min(rect.w, rect.h) * 0.12);
        const onBottom = py >= rect.y + rect.h - band;
        const onRight = px >= rect.x + rect.w - band;
        if (onBottom || onRight) {
            setEdgeWarn({ mode, side: onBottom ? 'bottom' : 'right' });
            setExcluded((prev) => ({ ...prev, [mode]: prev[mode] + 1 }));
            return;
        }
        setEdgeWarn(null);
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

        <div className="azu-haemo-maprow">
            <ChamberMap region={spec.region} />
            <p className="azu-haemo-mapnote" dir="auto">
                {spec.region === 'corners'
                    ? L('The whole chamber, drawn to scale: 3 × 3 mm. The four corner squares are lit — white cells are counted there, 1 mm² each. The central square (red cells and platelets) is dimmed.',
                        'الشَريحة كلها مرسومة بمقياسها: ٣ × ٣ مم. الأركان الأربعة هي المضوّية — هناك بتتعدّ الكرات البيضاء، ١ مم² لكل ركن. المربع الأوسط (الكرات الحمراء والصفيحات) باهت.')
                    : L('The whole chamber, drawn to scale: 3 × 3 mm. The central square is lit — red cells and platelets are counted there, 1 mm² with its 25 small squares. The four corner squares (white cells) are dimmed.',
                        'الشَريحة كلها مرسومة بمقياسها: ٣ × ٣ مم. المربع الأوسط هو المضوّي — هناك بتتعدّ الكرات الحمراء والصفيحات، ١ مم² فيه ٢٥ مربع صغير. الأركان الأربعة (الكرات البيضاء) باهتة.')}
            </p>
        </div>

        <p className="azu-haemo-note" dir="auto">
            <Icon name="slide" size={16} />{' '}
            {spec.region === 'corners'
                ? L('White cells are counted in the four 1 mm² corner squares: 4 × 1 mm² × 0.1 mm = 0.4 µL. There is no free-licence photograph of a corner square with countable white cells, so the surface below is the corner grid drawn to the chamber’s real dimensions — a grid, not a faked photograph. Count at your own eyepiece and tap where you count.',
                    'الكرات البيضاء بتتعدّ في أربع مربعات كبيرة في الأركان، ١ مم² لكل واحد: ٤ × ١ مم² × ٠.١ مم = ٠.٤ ميكرولتر. مفيش صورة حرة الترخيص لركن من الأركان فيها كرات بيضاء قابلة للعدّ، فالسطح اللي تحت هو شبكة الركن مرسومة على أبعاد الشَريحة الحقيقية — شبكة، مش صورة مزوّرة. عُدّ من عين الميكروسكوب بتاعك ودوس في المكان اللي بتعدّه.')
                : L('The photograph is a real Neubauer chamber with its etched grid. The coloured squares are the counting grid the app uses, drawn over the chamber photo; the five squares are the four corners and the centre of the central 1 mm².',
                    'الصورة شريحة نيو باور حقيقية بشبكتها المحفورة. المربعات الملوّنة هي شبكة العدّ بتاعة المنصة مرسومة فوق صورة الشريحة؛ المربعات الخمسة هي الأربع أركان ووسط المربع الأوسط (١ مم²).')}
        </p>

        <div className="azu-haemo-wrap" dir="auto">
            <div className="azu-haemo-stage">
                {spec.region === 'corners'
                    ? <div className="azu-haemo-img azu-haemo-drawn" ref={box} onClick={onTap} role="button" tabIndex={0}
                        aria-label={L('The four corner squares of the Neubauer chamber, drawn to scale', 'أركان شَريحة نيو باور الأربعة مرسومة بمقياسها')}>
                        <svg className="azu-haemo-drawsvg" viewBox="0 0 100 100" aria-hidden="true">
                            {CORNERS.map((p, i) => <g key={i}>
                                <rect x={p.x} y={p.y} width={CORNER_SIDE} height={CORNER_SIDE} className="azu-haemo-corner" />
                                {Array.from({ length: CORNER_SUB - 1 }, (_, k) => {
                                    const d = (k + 1) * CORNER_SIDE / CORNER_SUB;
                                    return <g key={k}>
                                        <line x1={p.x + d} y1={p.y} x2={p.x + d} y2={p.y + CORNER_SIDE} className="azu-haemo-cornerline" />
                                        <line x1={p.x} y1={p.y + d} x2={p.x + CORNER_SIDE} y2={p.y + d} className="azu-haemo-cornerline" />
                                    </g>;
                                })}
                                <text x={p.x + 3} y={p.y + 6} className="azu-haemo-cornerlabel">{i + 1}</text>
                            </g>)}
                            {mine.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={0.9} className="azu-haemo-mark" />)}
                        </svg>
                    </div>
                    : <div className="azu-haemo-img" ref={box} onClick={onTap} role="button" tabIndex={0}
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
                    </div>}
                {edgeWarn && edgeWarn.mode === mode && <p className="azu-admin-err azu-haemo-edge" role="alert" dir="auto">
                    {edgeWarn.side === 'bottom'
                        ? L('That cell sits on the lower boundary of the square. The rule: a cell touching the upper or left line is counted; one touching the lower or right line is not. Tap it inside the square instead.',
                            'الخلية دي على الحد السفلي للمربع. القاعدة: اللي على الخط العلوي أو الشمال بيتعدّ، واللي على السفلي أو اليمين مابيتعدّش. دوس عليها جوه المربع.')
                        : L('That cell sits on the right boundary of the square. The rule: a cell touching the upper or left line is counted; one touching the lower or right line is not. Tap it inside the square instead.',
                            'الخلية دي على الحد اليمين للمربع. القاعدة: اللي على الخط العلوي أو الشمال بيتعدّ، واللي على السفلي أو اليمين مابيتعدّش. دوس عليها جوه المربع.')}
                </p>}
                <div className="azu-haemo-bar">
                    <span className="azu-haemo-total">{L('Counted so far', 'المعدود لحد دلوقتي')}: <b>{nf(total)}</b></span>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setMarks((p) => ({ ...p, [mode]: [] })); setExcluded((p) => ({ ...p, [mode]: 0 })); setEdgeWarn(null); }} disabled={!total}>
                        <Icon name="undo" size={16} /> {L('Clear the count', 'امسح العدّ')}
                    </button>
                </div>
            </div>

            <div className="azu-haemo-panel">
                <h2 className="azu-haemo-h">{L('This mode', 'الوضع الحالي')}</h2>
                <ul className="azu-haemo-facts">
                    <li><span>{L('Region counted', 'المنطقة المعدودة')}</span><b>{spec.region === 'corners' ? L('4 corner squares', '٤ أركان') : L('central square', 'المربع الأوسط')}</b></li>
                    <li><span>{L('Counting squares', 'مربعات العدّ')}</span><b>{spec.region === 'corners' ? L('4 × 1 mm²', '٤ × ١ مم²') : L('5', '٥')}</b></li>
                    <li><span>{L('Volume counted', 'الحجم المعدود')}</span><b>{nf2(spec.volUl)} µL</b></li>
                    <li><span>{L('Standard dilution', 'التخفيف القياسي')}</span><b>{spec.std}</b></li>
                    <li><span>{L('Boundary rule', 'قاعدة الحدود')}</span><b>{L('count upper + left only', 'العلوي والشمال بس')}</b></li>
                    {excluded[mode] > 0 && <li><span>{L('Left out on a boundary', 'مستبعدة على الحد')}</span><b>{nf(excluded[mode])}</b></li>}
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
                    ? <p className="azu-admin-note" dir="auto">{spec.region === 'corners'
                        ? L('Start counting: tap a cell inside one of the four corner squares.', 'ابدأ العدّ: دوس على خلية جوه واحد من الأركان الأربعة.')
                        : L('Start counting: tap a cell inside one of the marked squares.', 'ابدأ العدّ: دوس على خلية جوه واحد من المربعات المعلّمة.')}</p>
                    : !dilOk
                        ? <button type="button" className="azu-btn azu-btn-primary" onClick={() => setAskDil(true)}>
                            {L('Show the result', 'اعرض النتيجة')}
                        </button>
                        : <ol className="azu-haemo-work" dir="auto">
                            <li>{L(`Cells counted = ${nf(total)}`, `الخلايا المعدودة = ${nf(total)}`)}</li>
                            <li>{L(`Volume counted = ${nf2(spec.volUl)} µL`, `الحجم المعدود = ${nf2(spec.volUl)} ميكرولتر`)}</li>
                            <li>{L(`Before dilution = ${nf(total)} ÷ ${nf2(spec.volUl)} µL = ${nf2(before)} cells/µL`,
                                `قبل التخفيف = ${nf(total)} ÷ ${nf2(spec.volUl)} ميكرولتر = ${nf2(before)} خلية/ميكرولتر`)}</li>
                            <li>{L(`After dilution = ${nf2(before)} × ${nf(dilution)} = ${nf(after)} cells/µL`,
                                `بعد التخفيف = ${nf2(before)} × ${nf(dilution)} = ${nf(after)} خلية/ميكرولتر`)}</li>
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
                {spec.region === 'corners' && <p className="azu-haemo-credit" dir="auto">
                    {L('The corner grid above is drawn, not photographed: it carries the chamber’s real dimensions (4 × 1 mm² × 0.1 mm) so the maths stays right.',
                        'شبكة الأركان اللي فوق مرسومة، مش صورة: مبنية على أبعاد الشَريحة الحقيقية (٤ × ١ مم² × ٠.١ مم) عشان الحساب يفضل صح.')}
                </p>}
            </div>
        </div>
    </section>;
}
