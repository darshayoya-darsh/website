import React from 'react';
import { pickLang } from '../labels';

/* Light pollution, honestly done. The tool does not pretend to measure the sky
   above a city: the student sets a Bortle class, the class gives a naked-eye
   limiting magnitude from Bortle's own published scale, and the counts come from
   the catalogue stars that are above the horizon right now. */

export type BortleRow = { cls: number; lo: number; hi: number; en: string; ar: string };

export const BORTLE: BortleRow[] = [
    { cls: 1, lo: 7.6, hi: 8.0, en: 'Excellent dark sky, the Milky Way casts shadows', ar: 'سما مظلمة تمامًا، درب التبانة بيلقي ظل' },
    { cls: 2, lo: 7.1, hi: 7.5, en: 'Typical truly dark site', ar: 'موقع مظلم حقيقي' },
    { cls: 3, lo: 6.6, hi: 7.0, en: 'Rural sky, the Milky Way still complex', ar: 'سما ريفية، درب التبانة لسه واضح' },
    { cls: 4, lo: 6.1, hi: 6.5, en: 'Rural or suburban edge, the Milky Way visible but flat', ar: 'أطراف الريف أو الضواحي، درب التبانة باين بس مسطح' },
    { cls: 5, lo: 5.6, hi: 6.0, en: 'Suburban sky, the Milky Way faint at the zenith', ar: 'سما ضواحي، درب التبانة باهت في السمت' },
    { cls: 6, lo: 5.1, hi: 5.5, en: 'Bright suburban sky, the Milky Way only seen near the zenith', ar: 'ضواحي منوّرة، درب التبانة بالعافية قرب السمت' },
    { cls: 7, lo: 4.6, hi: 5.0, en: 'Suburban to urban, the Milky Way invisible', ar: 'بين الضواحي والمدينة، درب التبانة مش باين' },
    { cls: 8, lo: 4.1, hi: 4.5, en: 'City sky, only the bright constellations are left', ar: 'سما مدينة، باقي الكوكبات اللامعة بس' },
    { cls: 9, lo: 3.5, hi: 4.0, en: 'Inner city, the sky glows and few stars survive', ar: 'قلب المدينة، السما منوّرة ونجوم قليلة' },
];

export const nelm = (cls: number) => {
    const r = BORTLE[Math.max(0, Math.min(8, cls - 1))];
    return (r.lo + r.hi) / 2;
};

type Props = {
    cls: number;
    setCls: (n: number) => void;
    up: number;
    seen: number;
    catMax: number | null;
    faintest: number | null;
};

export function LightPollution({ cls, setCls, up, seen, catMax, faintest, ar }: Props & { ar: boolean }) {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const row = BORTLE[Math.max(0, Math.min(8, cls - 1))];
    const limit = nelm(cls);
    return <div className="azu-sky-lp">
        <b>{L('Light pollution and what you can see', 'التلوث الضوئي وإنت شايف إيه')}</b>
        <div className="azu-sky-lp-row">
            <label htmlFor="azu-lp">{L('Sky brightness (Bortle class)', 'سطوع السما (درجة بورتل)')}</label>
            <input id="azu-lp" type="range" min={1} max={9} step={1} value={cls} onChange={e => setCls(Number(e.target.value))} />
            <b dir="ltr">{cls}</b>
        </div>
        <p className="azu-sky-lp-desc">{ar ? row.ar : row.en}</p>
        <ul className="azu-sky-lp-nums">
            <li>{L('Faintest star your eye can reach', 'أخفت نجم عينك توصله')}: <b dir="ltr">{limit.toFixed(1)}</b> {L('magnitude', 'قدر')}</li>
            <li>{L('Catalogue stars above your horizon now', 'نجوم الكتالوج فوق الأفق دلوقتي')}: <b dir="ltr">{up}</b></li>
            <li>{L('Of those, your sky lets you see', 'منهم اللي سماك هتوريك')}: <b dir="ltr">{seen}</b> ({up ? Math.round((seen / up) * 100) : 0}%)</li>
            {catMax !== null && <li>{L('The faintest star this map carries is magnitude', 'أخفت نجم في الخريطة دي قدره')} <b dir="ltr">{catMax.toFixed(1)}</b>{L(', so a darker sky than that is beyond what the map can show.', '، فأي سما أغمق من كده الخريطة مش هتوريه.')}</li>}
            {faintest !== null && <li>{L('The faintest one you can still see is magnitude', 'أخفت واحد لسه شايفه قدره')} <b dir="ltr">{faintest.toFixed(1)}</b></li>}
        </ul>
        <p className="azu-sky-lp-note">{L(
            'This is not a measurement of your street. The Bortle scale is a published eye test, and the magnitudes and counts are computed from the catalogue stars above your horizon at this minute. To judge your own sky: can you see the Milky Way at all? If yes, you are around class 4 or 5; if you can only count a handful of stars in the whole sky, you are at 8 or 9.',
            'ده مش قياس لشارعك. مقياس بورتل اختبار بالعين ومنشور، والأقدار والأعداد محسوبة من نجوم الكتالوج فوق أفقك في الدقيقة دي. عشان تعرف سماك: تشوف درب التبانة أصلاً؟ لو أيوة، إنت حوالي ٤ أو ٥؛ لو مش شايف غير كام نجم في السما كلها، إنت على ٨ أو ٩.',
        )}</p>
    </div>;
}
