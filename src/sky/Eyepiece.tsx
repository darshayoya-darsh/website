import React from 'react';
import { pickLang } from '../labels';

const L = (en: string, ar: string) => pickLang(en, ar);

/* Real telescope optics, the way a first-year lab teaches it:
   magnification = telescope focal length ÷ eyepiece focal length
   exit pupil   = aperture ÷ magnification        (never bigger than your own pupil)
   true field   = eyepiece apparent field ÷ magnification
   useful ceiling = 2 × aperture in mm, and the air above us stops helping near 300×. */
const SCOPES = [
    { mm: 700, en: '70 mm refractor, 700 mm focal length', ar: 'كاسر ٧٠ مم، بعد بؤري ٧٠٠ مم', ap: 70 },
    { mm: 900, en: '114 mm reflector, 900 mm focal length', ar: 'عاكس ١١٤ مم، بعد بؤري ٩٠٠ مم', ap: 114 },
    { mm: 1200, en: '150 mm reflector, 1200 mm focal length', ar: 'عاكس ١٥٠ مم، بعد بؤري ١٢٠٠ مم', ap: 150 },
];
const EYEPIECES = [
    { mm: 25, afov: 50 },
    { mm: 10, afov: 52 },
    { mm: 6, afov: 52 },
];

export function Eyepiece({ ar }: { ar: boolean }) {
    const [scope, setScope] = React.useState(1);
    const [ep, setEp] = React.useState(1);
    const [customF, setCustomF] = React.useState('');
    const [customE, setCustomE] = React.useState('');

    const s = SCOPES[scope];
    const F = customF ? Number(customF) : s.mm;
    const f = customE ? Number(customE) : EYEPIECES[ep].mm;
    const afov = EYEPIECES[ep].afov;
    const valid = F > 0 && f > 0;

    const mag = valid ? F / f : 0;
    const exit = valid && mag > 0 ? s.ap / mag : 0;
    const tfov = valid && mag > 0 ? afov / mag : 0;
    const ceiling = s.ap * 2;
    const over = mag > ceiling;
    const tooMuch = mag > 300;

    const n = (v: number, d = 1) => v.toLocaleString(ar ? 'ar-EG' : 'en-US', { maximumFractionDigits: d });

    return <div className="azu-sky-ep">
        <b>{L('What a telescope does with an eyepiece', 'التلسكوب بيعمل إيه مع العدسة')}</b>
        <p className="azu-sky-ep-lead">{L(
            'Pick a telescope and an eyepiece: the numbers below are the real ones that come out of the optics, not a zoom slider.',
            'اختار تلسكوب وعدسة: الأرقام تحت هي الناتج الحقيقي من قوانين البصريات، مش سلايدر تكبير.',
        )}</p>
        <div className="azu-sky-ep-picks">
            <label>{L('Telescope', 'التلسكوب')}
                <select value={scope} onChange={e => setScope(Number(e.target.value))}>
                    {SCOPES.map((x, i) => <option key={x.mm} value={i}>{L(x.en, x.ar)}</option>)}
                </select>
            </label>
            <label>{L('Eyepiece', 'العدسة')}
                <select value={ep} onChange={e => setEp(Number(e.target.value))}>
                    {EYEPIECES.map((x, i) => <option key={x.mm} value={i}>{`${x.mm} mm`}</option>)}
                </select>
            </label>
            <label>{L('Focal length, mm', 'البعد البؤري، مم')}
                <input className="azu-input" inputMode="numeric" dir="ltr" value={customF} placeholder={String(s.mm)}
                    onChange={e => setCustomF(e.target.value.replace(/[^0-9.]/g, ''))} aria-label={L('Telescope focal length in millimetres', 'البعد البؤري للتلسكوب بالمليمتر')} />
            </label>
            <label>{L('Eyepiece focal length, mm', 'بعد العدسة البؤري، مم')}
                <input className="azu-input" inputMode="numeric" dir="ltr" value={customE} placeholder={String(EYEPIECES[ep].mm)}
                    onChange={e => setCustomE(e.target.value.replace(/[^0-9.]/g, ''))} aria-label={L('Eyepiece focal length in millimetres', 'البعد البؤري للعدسة بالمليمتر')} />
            </label>
        </div>
        {valid && <>
            <ul className="azu-sky-ep-nums">
                <li>{L('Magnification', 'التكبير')}: <b dir="ltr">{n(mag, 0)}×</b></li>
                <li>{L('Exit pupil', 'بؤبؤ الخروج')}: <b dir="ltr">{n(exit, 2)} mm</b></li>
                <li>{L('True field of view', 'مجال الرؤية الحقيقي')}: <b dir="ltr">{n(tfov, 2)}°</b></li>
                <li>{L('The aperture carries up to', 'الفتحة بتتحمل لحد')} <b dir="ltr">{n(ceiling, 0)}×</b> {L('before the image goes soft', 'قبل ما الصورة تضعف')}</li>
            </ul>
            <p className={`azu-sky-ep-note${over || tooMuch ? ' warn' : ''}`}>
                {over && <>{L(`At ${n(ceiling, 0)}× this aperture is already at its limit; a smaller eyepiece focal length only makes the image dimmer and softer.`, `عند ${n(ceiling, 0)}× الفتحة دي وصلت لحدها؛ عدسة أقصر بس هتخلي الصورة أغمق وأضيع.`)} </>}
                {tooMuch && <>{L('Above about 300× the air itself blurs the image on most nights.', 'فوق حوالي ٣٠٠× الهوا نفسه بيضبّب الصورة في أغلب الليالي.')} </>}
                {!over && !tooMuch && <>{L('This pairing stays inside what the aperture and the air can carry.', 'التركيبة دي جوه اللي الفتحة والهوا بيقدروا عليه.')} </>}
            </p>
        </>}
        <p className="azu-sky-ep-formula">{L(
            'Magnification = telescope focal length ÷ eyepiece focal length. True field = the eyepiece’s apparent field ÷ magnification. Exit pupil = aperture ÷ magnification, and it should stay at or below your own pupil (about 7 mm dark-adapted, less as you age).',
            'التكبير = البعد البؤري للتلسكوب ÷ البعد البؤري للعدسة. مجال الرؤية الحقيقي = المجال الظاهري للعدسة ÷ التكبير. بؤبؤ الخروج = الفتحة ÷ التكبير، والمفروض ميزيدش عن بؤبؤ عينك (حوالي ٧ مم في الضلمة، وأقل مع التقدم في السن).',
        )}</p>
    </div>;
}
