import React from 'react';
import { pickLang } from '../labels';

/* Size comparison at one true scale. Every diameter is a measured or published
   value in kilometres; the drawing uses one linear scale for both circles, so the
   ratio on screen is the ratio in space. */

type Item = { key: string; en: string; ar: string; km: number; noteEn?: string; noteAr?: string };

const ITEMS: Item[] = [
    { key: 'sun', en: 'The Sun', ar: 'الشمس', km: 1391400 },
    { key: 'jupiter', en: 'Jupiter', ar: 'المشتري', km: 139820 },
    { key: 'saturn', en: 'Saturn', ar: 'زحل', km: 116460 },
    { key: 'earth', en: 'Earth', ar: 'الأرض', km: 12742 },
    { key: 'venus', en: 'Venus', ar: 'الزهرة', km: 12104 },
    { key: 'mars', en: 'Mars', ar: 'المريخ', km: 6779 },
    { key: 'mercury', en: 'Mercury', ar: 'عطارد', km: 4879 },
    { key: 'moon', en: 'The Moon', ar: 'القمر', km: 3474.8 },
    { key: 'sirius', en: 'Sirius A', ar: 'الشعرى اليمانية أ', km: 2380000, noteEn: '1.71 times the Sun\u2019s radius', noteAr: '١٫٧١ ضعف نصف قطر الشمس' },
    { key: 'rigel', en: 'Rigel', ar: 'رجل الجبار', km: 110000000, noteEn: 'about 79 times the Sun\u2019s radius', noteAr: 'حوالي ٧٩ ضعف نصف قطر الشمس' },
    { key: 'betelgeuse', en: 'Betelgeuse', ar: 'يد الجوزاء', km: 1060000000, noteEn: 'about 760 times the Sun\u2019s radius, and it varies', noteAr: 'حوالي ٧٦٠ ضعف نصف قطر الشمس، والرقم بيتغير' },
    { key: 'proxima', en: 'Proxima Centauri', ar: 'بروكسيما القنطور', km: 214000, noteEn: 'a red dwarf, 0.154 of the Sun\u2019s radius', noteAr: 'قزم أحمر، ٠٫١٥٤ من نصف قطر الشمس' },
    { key: 'siriusb', en: 'Sirius B', ar: 'الشعرى اليمانية ب', km: 11700, noteEn: 'a white dwarf the size of the Earth, with the Sun\u2019s mass', noteAr: 'قزم أبيض بحجم الأرض وكتلة الشمس' },
];

const fmt = (n: number) => n.toLocaleString('en-US');

export function SizeComparison({ ar }: { ar: boolean }) {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const [a, setA] = React.useState('earth');
    const [b, setB] = React.useState('sun');
    const A = ITEMS.find(i => i.key === a) || ITEMS[3];
    const B = ITEMS.find(i => i.key === b) || ITEMS[0];
    const big = A.km >= B.km ? A : B;
    const small = A.km >= B.km ? B : A;
    const ratio = big.km / small.km;

    /* One scale for both: the larger circle is 240 px across, the smaller keeps
       its true proportion. Anything under 2 px is drawn as a marked dot. */
    const R = 120;
    const rBig = R;
    const rSmall = (small.km / big.km) * R;
    /* A tiny circle keeps its label close to it, joined by a dashed leader,
       instead of parking the text at the top and bottom of the frame. */
    const smallNameY = 150 - Math.max(rSmall + 12, 34);
    const smallKmY = 150 + Math.max(rSmall + 20, 40);

    return <div className="azu-sky-size">
        <b>{L('Size comparison at one scale', 'مقارنة الأحجام على مقياس واحد')}</b>
        <div className="azu-sky-size-picks">
            <label>{L('First object', 'الجسم الأول')}
                <select value={a} onChange={e => setA(e.target.value)}>
                    {ITEMS.map(i => <option key={i.key} value={i.key}>{ar ? i.ar : i.en}</option>)}
                </select>
            </label>
            <label>{L('Second object', 'الجسم التاني')}
                <select value={b} onChange={e => setB(e.target.value)}>
                    {ITEMS.map(i => <option key={i.key} value={i.key}>{ar ? i.ar : i.en}</option>)}
                </select>
            </label>
        </div>
        <svg viewBox="0 0 640 300" role="img" aria-label={L(`${big.en} next to ${small.en} at the same scale`, `${ar ? big.ar : big.en} جنب ${ar ? small.ar : small.en} على نفس المقياس`)}>
            <circle cx={170} cy={150} r={rBig} fill="rgba(255,196,86,0.16)" stroke="#ffc456" strokeWidth="1.6" />
            <text x={170} y={150 - rBig - 12} textAnchor="middle" fontSize="13" fill="#e8c37a">{ar ? big.ar : big.en}</text>
            <text x={170} y={150 + rBig + 20} textAnchor="middle" fontSize="11.5" fill="#9fb0c4" direction="ltr">{fmt(big.km)} km</text>
            {rSmall >= 2
                ? <circle cx={470} cy={150} r={rSmall} fill="rgba(140,190,255,0.2)" stroke="#8cbeff" strokeWidth="1.6" />
                : <circle cx={470} cy={150} r={2} fill="#8cbeff" />}
            {rSmall < 26 && <>
                <line x1={470} y1={150 - Math.max(rSmall, 2) - 6} x2={470} y2={smallNameY + 5} stroke="#8cbeff" strokeWidth="1" strokeDasharray="3 3" opacity=".65" />
                <line x1={470} y1={150 + Math.max(rSmall, 2) + 6} x2={470} y2={smallKmY - 12} stroke="#8cbeff" strokeWidth="1" strokeDasharray="3 3" opacity=".65" />
            </>}
            <text x={470} y={smallNameY} textAnchor="middle" fontSize="13" fill="#a9c8ea">{ar ? small.ar : small.en}</text>
            <text x={470} y={smallKmY} textAnchor="middle" fontSize="11.5" fill="#9fb0c4" direction="ltr">{fmt(small.km)} km</text>
        </svg>
        <ul className="azu-sky-size-nums">
            <li>{L('The wider one is', 'الأوسع منهم')} <b dir="ltr">{ratio >= 10 ? Math.round(ratio) : ratio.toFixed(2)}</b> {L('times the other', 'ضعف التاني')}</li>
            <li>{L('If the wider one were 1 metre across, the other would be', 'لو الأوسع قطره متر، التاني هيبقى')} <b dir="ltr">{(1000 / ratio).toFixed(1)}</b> {L('mm', 'مم')}</li>
            {big.noteEn && <li>{ar ? big.noteAr : big.noteEn}</li>}
            {small.noteEn && <li>{ar ? small.noteAr : small.noteEn}</li>}
        </ul>
        <p className="azu-sky-size-note">{L(
            'Diameters are measured values in kilometres: the planets and the Sun from their published radii, the stars from their measured angular size and distance. The two circles share one scale, so what you see is the real proportion.',
            'الأقطار قيم مقاسة بالكيلومتر: الكواكب والشمس من أنصاف أقطارها المنشورة، والنجوم من قطرها الزاوي المقاس ومسافتها. الدايرتين على مقياس واحد، فاللي بتشوفه هو النسبة الحقيقية.',
        )}</p>
    </div>;
}
