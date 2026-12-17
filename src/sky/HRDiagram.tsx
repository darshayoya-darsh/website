import React from 'react';
import { pickLang } from '../labels';

/* The Hertzsprung–Russell diagram, drawn from the stars the map already holds.
   Every dot is a real star: temperature from its colour index, absolute magnitude
   from its apparent magnitude and its measured distance. Nothing is decorative. */

export type HRStar = { en: string; ar: string; t: number; m: number; bv: number };

const W = 720, H = 440;
const ML = 58, MR = 16, MT = 16, MB = 54;
const PW = W - ML - MR, PH = H - MT - MB;

const T_HI = 30000, T_LO = 2500;
const M_TOP = -9, M_BOT = 17;

/* Only the stars a student is likely to know carry a label; the rest stay dots
   with a tooltip, so the crowded main sequence stays readable. */
const LABELLED = new Set(['Sirius', 'Canopus', 'Arcturus', 'Vega', 'Capella', 'Rigel', 'Betelgeuse', 'Aldebaran', 'Antares', 'Deneb', 'Polaris', 'Procyon']);

const x = (t: number) => ML + ((Math.log10(T_HI) - Math.log10(Math.max(T_LO, Math.min(T_HI, t)))) / (Math.log10(T_HI) - Math.log10(T_LO))) * PW;
const y = (m: number) => MT + ((Math.max(M_TOP, Math.min(M_BOT, m)) - M_TOP) / (M_BOT - M_TOP)) * PH;

function colour(bv: number): string {
    const t = Math.max(-0.35, Math.min(1.9, bv));
    const r = t < 0.4 ? 170 + Math.round((0.4 - t) * 180) : 255;
    const g = Math.round(205 + (t < 0.4 ? (0.4 - t) * 70 : -(t - 0.4) * 60));
    const b = t < 0.4 ? 255 : Math.round(255 - (t - 0.4) * 95);
    return `rgb(${Math.min(255, r)},${Math.max(150, Math.min(255, g))},${Math.max(110, Math.min(255, b))})`;
}

export function HRDiagram({ stars, ar }: { stars: HRStar[]; ar: boolean }) {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const tTicks = [30000, 20000, 10000, 7000, 5000, 4000, 3000];
    const mTicks = [-5, 0, 5, 10, 15];
    const regions: { en: string; ar: string; t: number; m: number }[] = [
        { en: 'Blue supergiants', ar: 'العمالقة العظام الزرق', t: 16000, m: -6.2 },
        { en: 'Red giants', ar: 'العمالقة الحمر', t: 4200, m: -1.4 },
        { en: 'Main sequence', ar: 'التتابع الرئيسي', t: 11000, m: 8.2 },
        { en: 'White dwarfs', ar: 'الأقزام البيض', t: 14000, m: 12.5 },
    ];
    /* Greedy label placement: a name is drawn only where it does not sit on a
       name already drawn, so the crowded main sequence stays readable. A star
       whose name has no room keeps its dot and its tooltip. */
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const labels: { en: string; text: string; x: number; y: number }[] = [];
    const free = (bx: number, by: number, bw: number, bh: number) =>
        bx > ML + 2 && bx + bw < ML + PW - 2 && by > MT + 8 && by + bh < MT + PH - 2 &&
        !placed.some(o => bx < o.x + o.w && bx + bw > o.x && by < o.y + o.h && by + bh > o.y);
    const put = (en: string, text: string, px: number, py: number) => {
        const w = text.length * 5.8 + 4, h = 12;
        const tries = [[px + 7, py - 5], [px + 7, py + 12], [px - w - 7, py - 5], [px - w - 7, py + 12], [px - w / 2, py - 15], [px - w / 2, py + 20]];
        for (const [bx, by] of tries) {
            if (free(bx, by, w, h)) { placed.push({ x: bx, y: by, w, h }); labels.push({ en, text, x: bx, y: by + h - 3 }); return; }
        }
    };
    put('Sun', L('Sun', 'الشمس'), x(5772), y(4.83));
    for (const s of stars) if (LABELLED.has(s.en)) put(s.en, ar ? s.ar : s.en, x(s.t), y(s.m));

    return <div className="azu-sky-hr">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={L('Hertzsprung–Russell diagram: each dot is a real star plotted by temperature and absolute magnitude', 'مخطط هرتزبرونغ-راسل: كل نقطة نجم حقيقي مرسوم حسب حرارته وقدره المطلق')}>
            <rect x={ML} y={MT} width={PW} height={PH} fill="#0b1b2f" stroke="rgba(120,160,200,0.25)" rx="6" />
            {tTicks.map(t => <g key={'t' + t}>
                <line x1={x(t)} y1={MT} x2={x(t)} y2={MT + PH} stroke="rgba(120,160,200,0.14)" />
                <text x={x(t)} y={MT + PH + 16} textAnchor="middle" fontSize="10.5" fill="#8fa6bd" direction="ltr">{t >= 1000 ? t / 1000 + 'k' : t}</text>
            </g>)}
            {mTicks.map(m => <g key={'m' + m}>
                <line x1={ML} y1={y(m)} x2={ML + PW} y2={y(m)} stroke="rgba(120,160,200,0.14)" />
                <text x={ML - 8} y={y(m) + 3.5} textAnchor="end" fontSize="10.5" fill="#8fa6bd" direction="ltr">{m > 0 ? '+' + m : m}</text>
            </g>)}
            {regions.map(r => <text key={r.en} x={x(r.t)} y={y(r.m)} textAnchor="middle" fontSize="11" fill="rgba(150,180,210,0.5)">{ar ? r.ar : r.en}</text>)}
            {/* the Sun, for scale */}
            <circle cx={x(5772)} cy={y(4.83)} r="4.5" fill="#ffd25a" stroke="rgba(255,210,90,0.5)" strokeWidth="1.5" />
            {stars.map(s => <g key={s.en}>
                <circle cx={x(s.t)} cy={y(s.m)} r="4" fill={colour(s.bv)} fillOpacity="0.92" />
                <title>{`${ar ? s.ar : s.en} — ${Math.round(s.t)} K, M ${s.m.toFixed(1)}`}</title>
            </g>)}
            {labels.map(l => <text key={'l' + l.en} x={l.x} y={l.y} fontSize="10" fill="rgba(226,238,250,0.95)" stroke="#0b1b2f" strokeWidth="2.6" paintOrder="stroke" strokeLinejoin="round">{l.text}</text>)}
            <text x={ML + PW / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="#9fb0c4">{L('Surface temperature (K), hotter to the left', 'درجة حرارة السطح (كلفن)، الأسخن على الشمال')}</text>
            <text x={14} y={MT + PH / 2} textAnchor="middle" fontSize="11.5" fill="#9fb0c4" transform={`rotate(-90 14 ${MT + PH / 2})`}>{L('Absolute magnitude, brighter upwards', 'القدر المطلق، الأسطع لفوق')}</text>
        </svg>
        <p className="azu-sky-hr-note">{L(
            `${stars.length} of the map's named stars, each plotted from its own colour and its own measured distance. Absolute magnitude is how bright the star would look from 32.6 light years away, so the diagram compares true output, not how close a star happens to be. Most stars land on one band, the main sequence; the ones above it are giants and supergiants, hundreds of times wider than the Sun.`,
            `${stars.length} نجم من نجوم الخريطة المسمّاة، كل واحدة مرسومة من لونها ومن المسافة المقاسة بتاعتها. القدر المطلق هو سطوع النجم لو كان على بعد ٣٢٫٦ سنة ضوئية، فالمخطط بيقارن الإضاءة الحقيقية مش القرب. أغلب النجوم بتقع على حزمة واحدة، التتابع الرئيسي، واللي فوقها عمالقة أوسع من الشمس بمئات المرات.`,
        )}</p>
    </div>;
}
