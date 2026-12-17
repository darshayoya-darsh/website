import React from 'react';
import { pickLang } from '../labels';

const L = (en: string, ar: string) => pickLang(en, ar);

export type TonightRow = {
    key: string;
    en: string;
    ar: string;
    desig?: string;
    kind: 'body' | 'star' | 'deep';
    rise: number | null;
    set: number | null;
    peakAt: number;
    peakAlt: number;
    mag: number;
};

/* What is actually above the horizon tonight, with the times it comes up and goes down.
   The times come from the same astronomy engine the map uses, for the place the map is
   showing, so the list and the sky never disagree. */
export function Tonight({ rows, ar, sunset, sunrise, place }: {
    rows: TonightRow[];
    ar: boolean;
    sunset: number | null;
    sunrise: number | null;
    place: string;
}) {
    const clock = (t: number | null) => t === null ? L('—', '—')
        : new Date(t).toLocaleTimeString(ar ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });

    const shown = rows.filter(r => r.peakAlt > 0).sort((a, b) => a.peakAt - b.peakAt);
    const n = (v: number) => v.toLocaleString(ar ? 'ar-EG' : 'en-US', { maximumFractionDigits: 0 });

    return <div className="azu-sky-tonight">
        <b>{L('Visible tonight', 'ظاهر الليلة')} <span className="azu-sky-tonight-place">{place}</span></b>
        <p className="azu-sky-tonight-lead">
            {L('Night runs from', 'الليل من')} <b dir="ltr">{clock(sunset)}</b> {L('to', 'لحد')} <b dir="ltr">{clock(sunrise)}</b>
            {L('. Times are local; “highest” is when the object stands tallest above the horizon.', '. التوقيت محلي؛ «أعلى نقطة» هي وقت ما الجسم بيكون أعلى حاجة فوق الأفق.')}
        </p>
        {shown.length === 0
            ? <p className="azu-sky-tonight-lead">{L('Nothing in this list clears the horizon tonight.', 'مفيش حاجة من القائمة دي بتطلع فوق الأفق الليلة.')}</p>
            : <div className="azu-sky-tonight-scroll">
                <table className="azu-sky-tonight-table">
                    <thead>
                        <tr>
                            <th>{L('Object', 'الجسم')}</th>
                            <th>{L('Rises', 'الشروق')}</th>
                            <th>{L('Highest', 'أعلى نقطة')}</th>
                            <th>{L('Sets', 'الغروب')}</th>
                            <th>{L('Peak height', 'أقصى ارتفاع')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map(r => <tr key={r.key}>
                            <td>
                                <b>{ar ? r.ar : r.en}</b>
                                {r.desig && <span className="azu-sky-tonight-desig" dir="ltr"> {r.desig}</span>}
                            </td>
                            <td dir="ltr">{r.rise !== null ? clock(r.rise)
                                : r.set !== null ? L('already up at dusk', 'فوق الأفق من أول الليل')
                                    : L('up all night', 'فوق الأفق طول الليل')}</td>
                            <td dir="ltr">{clock(r.peakAt)}</td>
                            <td dir="ltr">{r.set !== null ? clock(r.set)
                                : r.rise !== null ? L('up past dawn', 'فوق الأفق لحد الفجر')
                                    : L('up all night', 'فوق الأفق طول الليل')}</td>
                            <td dir="ltr">{n(r.peakAlt)}°</td>
                        </tr>)}
                    </tbody>
                </table>
            </div>}
        <p className="azu-sky-tonight-note">{L(
            'Rise and set use the object’s centre at the horizon, with the air’s refraction allowed for. A star that never sets is listed as up all night; the Moon and the planets shift a little from night to night.',
            'الشروق والغروب محسوبين لمركز الجسم عند الأفق مع حساب انكسار الهوا. النجم اللي مش بيغيب بيتكتب «فوق الأفق طول الليل»؛ والقمر والكواكب بيتحركوا شوية من ليلة للتانية.',
        )}</p>
    </div>;
}
