/* تحصين النشر: كوميت اختباري تافه للتأكد إن الدفع على gh-pages لسه شغال. */
import React from 'react';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import './haemo.css';
import { MEDIA_BASE } from '../media';
import { Link } from '@app/router';
import { useAuth } from '../auth';
import { humanErr } from '../errs';
import { saveHaemo } from './haemoStore';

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

/* سطح العدّ للمربع الأوسط مرسوم، مش صورة فوقها شبكة: المربع ١ مم² كامل، مقسوم ٥ × ٥ مربع
   متوسط (٠.٢ مم لكل واحد)، وكل مربع متوسط مقسوم ٤ × ٤ = ١٦ مربع صغير (٠.٠٥ مم).
   السبب: الصورة المتاحة بتظهر ٤ صفوف بس من الخمسة (الصف الخامس مقصوص عند حد الصورة)، فأي شبكة
   مرسومة فوقها بتخرج منحرفة رأسيًا — والمربع الواحد كان بيبان ٤ أفقي × ٣ رأسي. */
const GX0 = 0, GX1 = 100;
const GY0 = 0, GY1 = 100;
const COLS = 5, ROWS = 5;
const MED_SUB = 4;              /* ٤ × ٤ مربعات صغيرة جوّه كل مربع متوسط */

/* أربع مربعات الأركان في السطح المرسوم: ١ مم² لكل واحد، ومقسوم ٤ × ٤ زي المحفور في الشريحة. */
const CORNERS = [{ x: 4, y: 4 }, { x: 52, y: 4 }, { x: 4, y: 52 }, { x: 52, y: 52 }];
const CORNER_SIDE = 44, CORNER_SUB = 4;

type Mode = 'rbc' | 'wbc' | 'plt';
type Region = 'centre' | 'corners';

/* كل وضع: المنطقة اللي بيتعدّ فيها، ومربعات العدّ، وحجم السائل المعدود، والطريقة القياسية للتخفيف.
   الحجم = عدد المربعات × مساحة المربع (مم²) × عمق الحجرة (0.1 مم) = ميكرولتر. */
export const HAEMO_MODES: Record<Mode, {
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

/* الطريقتين المسجّلتين لعدّ كرات الدم الحمراء والصفيحات في المربع الأوسط:
   ٥ مربعات (القياسي) = ٨٠ مربع صغير = ٠.٠٢ ميكرولتر، أو الـ٢٥ مربع كلهم = ٠.١ ميكرولتر. */
export type Squares = 5 | 25;
const ALL25 = Array.from({ length: 25 }, (_, i) => ({ r: Math.floor(i / 5), c: i % 5 }));

/* حجم السائل المعدود بالميكرولتر حسب المنطقة وعدد المربعات.
   المربع المتوسط ٠.٢ مم = ٠.٠٤ مم²، والركن ١ مم²، والعمق ٠.١ مم. */
export const haemoVolume = (mode: Mode, squares: Squares | 4) =>
    mode === 'wbc' ? 4 * 1 * 0.1 : squares * 0.04 * 0.1;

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
    /* الشريحة التانية: عدّ مستقل تمامًا. بنحفظ نتيجة الشريحة الأولى هنا، وبنمسح العدّ
       الحالي عشان الطالب يعدّ من جديد — مفيش نسخ ولا تكرار. */
    const [slide, setSlide] = React.useState<1 | 2>(1);
    const [first, setFirst] = React.useState<{ cells: number; before: number; mode: Mode; dilution: number } | null>(null);
    const [saving, setSaving] = React.useState(false);
    const [saved, setSaved] = React.useState<{ ok: boolean; text: string } | null>(null);
    /* اختيار عدد المربعات المعدودة في المربع الأوسط: ٥ (القياسي) أو ٢٥. */
    const [squares, setSquares] = React.useState<Squares>(5);
    const session = useAuth();
    const box = React.useRef<HTMLDivElement>(null);

    const spec = HAEMO_MODES[mode];
    const mine = marks[mode];
    const dilRaw = dil[mode];
    const dilution = Number(dilRaw.replace(',', '.'));
    const dilOk = dilRaw.trim() !== '' && Number.isFinite(dilution) && dilution >= 1;
    const volUl = haemoVolume(mode, squares);
    const perUl = 1 / volUl;
    const activeSq = spec.region === 'centre' && squares === 25 ? ALL25 : spec.sq;
    const total = mine.length;
    const before = total * perUl;
    const after = before * (dilOk ? dilution : 0);
    const complete = total > 0 && dilOk;
    const firstAfter = first ? first.before * first.dilution : null;
    const finalAfter = first ? ((first.before + before) / 2) * dilution : after;
    const diffPct = first && first.before > 0 && before > 0
        ? Math.abs(first.before - before) / ((first.before + before) / 2) * 100
        : null;

    const cw = (GX1 - GX0) / COLS, ch = (GY1 - GY0) / ROWS;
    const cellRect = (r: number, c: number) => ({ x: GX0 + c * cw, y: GY0 + r * ch, w: cw, h: ch });
    const sqOf = (r: number, c: number) => activeSq.findIndex((s) => s.r === r && s.c === c);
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

    const setModeSafe = (m: Mode) => {
        setMode(m); setAskDil(false);
        /* تغيير الوضع بيلغي مقارنة الشريحتين: العدّتين لازم يكونوا نفس الوضع. */
        if (m !== mode) { setFirst(null); setSlide(1); setSaved(null); }
    };

    /* تغيير عدد المربعات بيلغي العدّ والمقارنة: عدّ الـ٥ مش هو عدّ الـ٢٥. */
    const setSquaresSafe = (n: Squares) => {
        if (n === squares) return;
        setSquares(n);
        setMarks((p) => ({ ...p, [mode]: [] }));
        setExcluded((p) => ({ ...p, [mode]: 0 }));
        setEdgeWarn(null);
        setFirst(null); setSlide(1); setSaved(null);
    };

    const startSecondSlide = () => {
        if (!complete) return;
        setFirst({ cells: total, before, mode, dilution });
        setMarks((p) => ({ ...p, [mode]: [] }));
        setExcluded((p) => ({ ...p, [mode]: 0 }));
        setEdgeWarn(null);
        setSlide(2);
        setSaved(null);
    };

    const restart = () => {
        setFirst(null); setSlide(1); setSaved(null);
        setMarks((p) => ({ ...p, [mode]: [] }));
        setExcluded((p) => ({ ...p, [mode]: 0 }));
        setEdgeWarn(null);
    };

    const doSave = async () => {
        if (!session) { setSaved({ ok: false, text: L('Sign in to save the result on your account.', 'سجل دخولك عشان تحفظ النتيجة على حسابك.') }); return; }
        if (!complete) { setSaved({ ok: false, text: L('A count and a dilution factor are required before saving.', 'لازم عدّ ومعامل تخفيف قبل الحفظ.') }); return; }
        setSaving(true); setSaved(null);
        try {
            await saveHaemo({
                mode, dilution,
                squares: mode === 'wbc' ? 4 : squares,
                cells1: first ? first.cells : total,
                result1: first ? first.before : before,
                cells2: first ? total : null,
                result2: first ? before : null,
                resultFinal: finalAfter,
            });
            setSaved({ ok: true, text: L('Saved on your account. Open the saved results to download the lab report.', 'اتحفظت على حسابك. افتح النتائج المحفوظة عشان تنزّل تقرير المعمل.') });
        } catch (e) {
            setSaved({ ok: false, text: humanErr(e, L('The result was not saved. Try again.', 'النتيجة ماتحفظتش. جرّب تاني.')) });
        } finally { setSaving(false); }
    };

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

        {spec.region === 'centre' && <div className="azu-haemo-span" role="group"
            aria-label={L('How many squares are you counting?', 'بتعدّ كام مربع؟')}>
            <button type="button" aria-pressed={squares === 5} onClick={() => setSquaresSafe(5)}
                className={squares === 5 ? 'azu-haemo-spanbtn on' : 'azu-haemo-spanbtn'}>
                {L('5 squares (standard) · 0.02 µL', '٥ مربعات (القياسي) · ٠.٠٢ ميكرولتر')}
            </button>
            <button type="button" aria-pressed={squares === 25} onClick={() => setSquaresSafe(25)}
                className={squares === 25 ? 'azu-haemo-spanbtn on' : 'azu-haemo-spanbtn'}>
                {L('25 squares · 0.1 µL', '٢٥ مربع · ٠.١ ميكرولتر')}
            </button>
        </div>}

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
                : L('The surface below is the central 1 mm² drawn to the chamber’s real ruling: 25 squares of 0.2 mm, each split 4 × 4 into 16 small squares of 0.05 mm. The five counting squares are the four corners and the middle one — 80 small squares in all, 0.02 µL. The shaded strip on the lower and right edge of each counting square is the no-count strip: a cell touching the upper or left line counts, one touching the lower or right line does not.',
                    'السطح اللي تحت هو المربع الأوسط ١ مم² مرسوم بحفره الحقيقي: ٢٥ مربع ٠.٢ مم، وكل واحد مقسوم ٤ × ٤ = ١٦ مربع صغير ٠.٠٥ مم. المربعات الخمسة هي الأربع أركان والوسط — ٨٠ مربع صغير، ٠.٠٢ ميكرولتر. الشريط المظلّل على الحد السفلي واليمين في كل مربع عدّ هو شريط الاستبعاد: الخلية اللامسة للخط العلوي أو الشمال بتتعدّ، واللامسة للسفلي أو اليمين لأ.')}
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
                    : <div className="azu-haemo-img azu-haemo-drawn" ref={box} onClick={onTap} role="button" tabIndex={0}
                        aria-label={L('The central 1 mm² of the Neubauer chamber drawn to scale: 25 squares of 0.2 mm, each split four by four',
                            'المربع الأوسط ١ مم² في شَريحة نيو باور مرسوم بمقياسه: ٢٥ مربع ٠.٢ مم، وكل واحد مقسوم ٤ × ٤')}>
                        <svg className="azu-haemo-drawsvg" viewBox="0 0 100 100" aria-hidden="true">
                            {Array.from({ length: COLS * MED_SUB - 1 }, (_, i) => {
                                const px = GX0 + (i + 1) * (GX1 - GX0) / (COLS * MED_SUB);
                                const medium = (i + 1) % MED_SUB === 0;
                                return <line key={`sv${i}`} x1={px} y1={GY0} x2={px} y2={GY1}
                                    className={medium ? 'azu-haemo-mline' : 'azu-haemo-sline'} />;
                            })}
                            {Array.from({ length: ROWS * MED_SUB - 1 }, (_, i) => {
                                const py = GY0 + (i + 1) * (GY1 - GY0) / (ROWS * MED_SUB);
                                const medium = (i + 1) % MED_SUB === 0;
                                return <line key={`sh${i}`} x1={GX0} y1={py} x2={GX1} y2={py}
                                    className={medium ? 'azu-haemo-mline' : 'azu-haemo-sline'} />;
                            })}
                            <rect x={GX0} y={GY0} width={GX1 - GX0} height={GY1 - GY0} className="azu-haemo-outer" />
                            {activeSq.map((s, i) => {
                                const rc = cellRect(s.r, s.c);
                                const bw = rc.w * 0.12, bh = rc.h * 0.12;
                                return <g key={i}>
                                    <rect x={rc.x} y={rc.y} width={rc.w} height={rc.h} className="azu-haemo-counted" />
                                    <rect x={rc.x} y={rc.y + rc.h - bh} width={rc.w} height={bh} className="azu-haemo-band" />
                                    <rect x={rc.x + rc.w - bw} y={rc.y} width={bw} height={rc.h} className="azu-haemo-band" />
                                </g>;
                            })}
                            {mine.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={0.9} className="azu-haemo-mark" />)}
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
                    <li><span>{L('Counting squares', 'مربعات العدّ')}</span><b>{spec.region === 'corners' ? L('4 × 1 mm²', '٤ × ١ مم²') : nf(squares)}</b></li>
                    <li><span>{L('Volume counted', 'الحجم المعدود')}</span><b>{nf2(volUl)} µL</b></li>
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
                            <li>{L(`Volume counted = ${nf2(volUl)} µL`, `الحجم المعدود = ${nf2(volUl)} ميكرولتر`)}</li>
                            <li>{L(`Before dilution = ${nf(total)} ÷ ${nf2(volUl)} µL = ${nf2(before)} cells/µL`,
                                `قبل التخفيف = ${nf(total)} ÷ ${nf2(volUl)} ميكرولتر = ${nf2(before)} خلية/ميكرولتر`)}</li>
                            <li>{L(`After dilution = ${nf2(before)} × ${nf(dilution)} = ${nf(after)} cells/µL`,
                                `بعد التخفيف = ${nf2(before)} × ${nf(dilution)} = ${nf(after)} خلية/ميكرولتر`)}</li>
                        </ol>}
                {complete && <div className="azu-haemo-final" dir="auto">
                    <span>{first ? L('Concentration (mean of the two slides)', 'التركيز (متوسط الشريحتين)') : L('Concentration', 'التركيز')}</span>
                    <b>{nf(finalAfter)} <small>{L('cells/µL', 'خلية/ميكرولتر')}</small></b>
                </div>}

                <h2 className="azu-haemo-h">{L('Two slides', 'شريحتين')}</h2>
                {slide === 1 && !first && <>
                    <p className="azu-haemo-hint" dir="auto">
                        {L('A second, independent count in another slide makes the result more reliable. Finish this slide, then start the second one.',
                            'عدّ تاني مستقل في شريحة تانية بيخلي النتيجة أدق. خلّص الشريحة دي، وبعدين ابدأ التانية.')}
                    </p>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={!complete} onClick={startSecondSlide}>
                        {L('Save slide 1 and start a second slide', 'احفظ الشريحة ١ وابدأ شريحة تانية')}
                    </button>
                </>}

                {first && <div className="azu-haemo-slide1" dir="auto">
                    <span className="azu-haemo-badge">{L('Slide 1', 'الشريحة ١')}</span>
                    <span>{L('Cells', 'الخلايا')}: <b>{nf(first.cells)}</b></span>
                    <span>{L('Result', 'النتيجة')}: <b>{nf(firstAfter ?? 0)}</b> {L('cells/µL', 'خلية/ميكرولتر')}</span>
                </div>}

                {slide === 2 && <p className="azu-haemo-slide2note" dir="auto">
                    <b>{L('Slide 2', 'الشريحة ٢')}</b> — {L('an independent count, not a copy of the first. Count from scratch.', 'عدّ مستقل، مش نسخة من الأول. عُدّ من الأول خالص.')}
                </p>}

                {first && complete && <div className={diffPct != null && diffPct > 20 ? 'azu-haemo-compare is-warn' : 'azu-haemo-compare'} dir="auto">
                    <div className="azu-haemo-compare-row">
                        <div><span>{L('Slide 1', 'الشريحة ١')}</span><b>{nf(firstAfter ?? 0)}</b></div>
                        <div><span>{L('Slide 2', 'الشريحة ٢')}</span><b>{nf(after)}</b></div>
                        <div><span>{L('Mean', 'المتوسط')}</span><b>{nf(finalAfter)}</b></div>
                    </div>
                    {diffPct != null && <p className="azu-haemo-diff">
                        {L(`Difference between the two slides: ${nf2(diffPct)}%`, `الفرق بين الشريحتين: ${nf2(diffPct)}%`)}
                    </p>}
                    {diffPct != null && diffPct > 20 && <p className="azu-admin-err" role="alert">
                        {L('The difference is over 20%, too wide for a reliable count. Repeat the count in a fresh slide before you use this result.',
                            'الفرق أكبر من ٢٠٪، وده كبير على نتيجة موثوقة. أعد العدّ في شريحة جديدة قبل ما تستخدم النتيجة دي.')}
                    </p>}
                </div>}

                <div className="azu-haemo-save">
                    <button type="button" className="azu-btn azu-btn-primary" disabled={!complete || saving} onClick={() => { void doSave(); }}>
                        <Icon name="check" size={15} /> {saving ? L('Saving…', 'بيتحفظ…') : L('Save the result', 'احفظ النتيجة')}
                    </button>
                    <Link to="/tools/blood-count/saved" className="azu-btn azu-btn-outline">{L('Saved results', 'النتائج المحفوظة')}</Link>
                    {first && <button type="button" className="azu-btn azu-btn-outline" onClick={restart}>{L('Start over', 'ابدأ من الأول')}</button>}
                    {saved && <p className={saved.ok ? 'azu-admin-ok' : 'azu-admin-err'} role={saved.ok ? 'status' : 'alert'} dir="auto">{saved.text}</p>}
                </div>

                <h2 className="azu-haemo-h">{L('The photograph', 'الصورة')}</h2>
                <figure className="azu-haemo-photo">
                    <img src={IMG} alt={L('Neubauer improved counting chamber with cells', 'شريحة نيو باور محسّنة عليها خلايا')} loading="lazy" draggable={false} />
                    <figcaption className="azu-haemo-credit" dir="auto">
                        {L('Neubauer improved counting chamber with cells', 'شريحة نيو باور محسّنة عليها خلايا')} — {CREDIT.author},{' '}
                        <a href={CREDIT.page} target="_blank" rel="noreferrer">{CREDIT.title}</a>, {CREDIT.licence}
                    </figcaption>
                </figure>
                {spec.region === 'centre' && <p className="azu-haemo-credit" dir="auto">
                    {L('Reference only: this frame shows four of the five rows of the central square, so the counting surface above is drawn to the real ruling instead of laid over the photo.',
                        'للمرجع بس: الإطار ده بيظهر أربع صفوف من خمسة في المربع الأوسط، عشان كده سطح العدّ فوق مرسوم على الحفر الحقيقي بدل ما يكون شبكة فوق الصورة.')}
                </p>}
                {spec.region === 'corners' && <p className="azu-haemo-credit" dir="auto">
                    {L('The corner grid above is drawn, not photographed: it carries the chamber’s real dimensions (4 × 1 mm² × 0.1 mm) so the maths stays right.',
                        'شبكة الأركان اللي فوق مرسومة، مش صورة: مبنية على أبعاد الشَريحة الحقيقية (٤ × ١ مم² × ٠.١ مم) عشان الحساب يفضل صح.')}
                </p>}
            </div>
        </div>
    </section>;
}
