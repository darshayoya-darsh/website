import React from 'react';
import { pickLang } from '../labels';

const L = (en: string, ar: string) => pickLang(en, ar);

/* Five questions per round, drawn from this bank. Every answer below is a settled fact of
   observational astronomy (magnitudes from the Hipparcos catalogue, orbital order from the IAU),
   and each one explains itself so a wrong answer still teaches something. */
type Q = {
    id: string;
    qEn: string; qAr: string;
    opts: { en: string; ar: string }[];
    right: number;
    whyEn: string; whyAr: string;
};

const BANK: Q[] = [
    {
        id: 'nearest-star',
        qEn: 'Which star is closest to Earth?',
        qAr: 'أنهي نجم أقرب للأرض؟',
        opts: [
            { en: 'Proxima Centauri', ar: 'بروكسيما سنتوري' },
            { en: 'The Sun', ar: 'الشمس' },
            { en: 'Sirius', ar: 'الشعرى اليمانية' },
            { en: 'Canopus', ar: 'سهيل' },
        ],
        right: 1,
        whyEn: 'The Sun is a star, about 150 million km away; Proxima Centauri is the nearest star after it, at 4.24 light years.',
        whyAr: 'الشمس نجم، وتبعد عننا حوالي ١٥٠ مليون كم؛ بروكسيما سنتوري أقرب نجم بعدها، على ٤٫٢٤ سنة ضوئية.',
    },
    {
        id: 'brightest',
        qEn: 'Which star is the brightest in the night sky?',
        qAr: 'أنهي نجم ألمع نجم في سما الليل؟',
        opts: [
            { en: 'Polaris', ar: 'الجدي' },
            { en: 'Vega', ar: 'النسر الواقع' },
            { en: 'Sirius', ar: 'الشعرى اليمانية' },
            { en: 'Betelgeuse', ar: 'منكب الجوزاء' },
        ],
        right: 2,
        whyEn: 'Sirius shines at magnitude −1.46, the brightest of any star; Vega is about 25 times fainter.',
        whyAr: 'الشعرى اليمانية قدرها −١٫٤٦، ألمع نجم في السما؛ النسر الواقع أخفت منها بحوالي ٢٥ مرة.',
    },
    {
        id: 'farthest-planet',
        qEn: 'Which planet is farthest from the Sun?',
        qAr: 'أنهي كوكب أبعد عن الشمس؟',
        opts: [
            { en: 'Uranus', ar: 'أورانوس' },
            { en: 'Saturn', ar: 'زحل' },
            { en: 'Neptune', ar: 'نبتون' },
            { en: 'Jupiter', ar: 'المشتري' },
        ],
        right: 2,
        whyEn: 'Neptune orbits at about 30 astronomical units; Uranus is at 19, Saturn at 9.6 and Jupiter at 5.2.',
        whyAr: 'نبتون بيدور على حوالي ٣٠ وحدة فلكية؛ أورانوس على ١٩، زحل على ٩٫٦، والمشتري على ٥٫٢.',
    },
    {
        id: 'moon-phases',
        qEn: 'What causes the phases of the Moon?',
        qAr: 'إيه اللي بيعمل أطوار القمر؟',
        opts: [
            { en: 'The Earth’s shadow falling on the Moon', ar: 'ظل الأرض اللي بيقع على القمر' },
            { en: 'How much of the sunlit half faces us as it orbits', ar: 'قد إيه من النص المضيء بيقابلنا وهو بيلف حوالينا' },
            { en: 'Clouds covering part of it', ar: 'سحاب بيغطي جزء منه' },
            { en: 'The Moon spinning on its axis', ar: 'دوران القمر حول نفسه' },
        ],
        right: 1,
        whyEn: 'Half the Moon is always lit; the phase is how much of that lit half we see. The Earth’s shadow only matters at a lunar eclipse.',
        whyAr: 'نص القمر دايمًا مضيء؛ الطور هو قد إيه بنشوف من النص المضيء ده. ظل الأرض مش بيفرق غير وقت الخسوف.',
    },
    {
        id: 'magnitude',
        qEn: 'A star of magnitude 1 compared with one of magnitude 4 is…',
        qAr: 'نجم قدره ١ مقارنة بنجم قدره ٤…',
        opts: [
            { en: 'Brighter', ar: 'ألمع' },
            { en: 'Fainter', ar: 'أخفت' },
            { en: 'The same brightness', ar: 'نفس اللمعان' },
            { en: 'Bigger in size', ar: 'أكبر في الحجم' },
        ],
        right: 0,
        whyEn: 'Smaller magnitude means brighter: five magnitudes are a factor of 100, so three magnitudes are about 16 times.',
        whyAr: 'الرقم الأصغر معناه ألمع: كل ٥ قدرات = ١٠٠ ضعف، فتلاتة قدرات = حوالي ١٦ ضعف.',
    },
    {
        id: 'star-colour',
        qEn: 'A red star compared with a blue one has…',
        qAr: 'النجم الأحمر مقارنة بالأزرق…',
        opts: [
            { en: 'A hotter surface', ar: 'سطح أسخن' },
            { en: 'A cooler surface', ar: 'سطح أبرد' },
            { en: 'The same surface temperature', ar: 'نفس درجة حرارة السطح' },
            { en: 'No relation to temperature', ar: 'مالوش علاقة بالحرارة' },
        ],
        right: 1,
        whyEn: 'Colour follows surface temperature: blue stars sit above 10,000 K, red ones below about 3,500 K.',
        whyAr: 'اللون بيتبع حرارة السطح: النجوم الزرقاء فوق ١٠٠٠٠ كلفن، والحمراء تحت حوالي ٣٥٠٠ كلفن.',
    },
    {
        id: 'light-year',
        qEn: 'A light year measures…',
        qAr: 'السنة الضوئية بتقيس…',
        opts: [
            { en: 'Time', ar: 'زمن' },
            { en: 'Distance', ar: 'مسافة' },
            { en: 'Brightness', ar: 'لمعان' },
            { en: 'Mass', ar: 'كتلة' },
        ],
        right: 1,
        whyEn: 'It is the distance light covers in a year, about 9.46 trillion km.',
        whyAr: 'هي المسافة اللي بيقطعها الضوء في سنة، حوالي ٩٫٤٦ تريليون كم.',
    },
    {
        id: 'longest-day',
        qEn: 'In the northern hemisphere, the longest day falls near…',
        qAr: 'في نصف الكرة الشمالي، أطول نهار بيكون حوالي…',
        opts: [
            { en: '21 March', ar: '٢١ مارس' },
            { en: '21 June', ar: '٢١ يونيو' },
            { en: '23 September', ar: '٢٣ سبتمبر' },
            { en: '21 December', ar: '٢١ ديسمبر' },
        ],
        right: 1,
        whyEn: 'The June solstice is when the Sun reaches its highest declination, so the day is longest.',
        whyAr: 'الانقلاب الصيفي في يونيو هو وقت ما توصل الشمس لأعلى ميل ليها، فيكون النهار أطول.',
    },
    {
        id: 'pleiades',
        qEn: 'The Pleiades (M45) are…',
        qAr: 'الثريا (M45) عبارة عن…',
        opts: [
            { en: 'An open star cluster', ar: 'عنقود نجمي مفتوح' },
            { en: 'A single very bright star', ar: 'نجم واحد شديد اللمعان' },
            { en: 'A planet', ar: 'كوكب' },
            { en: 'A galaxy', ar: 'مجرة' },
        ],
        right: 0,
        whyEn: 'It is a young open cluster of hot blue stars about 444 light years away.',
        whyAr: 'عنقود مفتوح صغير السن من نجوم زرقاء ساخنة، على حوالي ٤٤٤ سنة ضوئية.',
    },
    {
        id: 'daytime-stars',
        qEn: 'Why can’t we see stars in the daytime?',
        qAr: 'ليه مش بنشوف نجوم في النهار؟',
        opts: [
            { en: 'They stop shining', ar: 'بتبطّل تضيء' },
            { en: 'Sunlight scattered by the air outshines them', ar: 'ضوء الشمس المتناثر في الهوا بيطغى عليها' },
            { en: 'They move behind the Sun', ar: 'بتتحرك ورا الشمس' },
            { en: 'The air blocks their light', ar: 'الهوا بيحجب ضوءها' },
        ],
        right: 1,
        whyEn: 'The blue daytime sky is sunlight scattered by air molecules, far brighter than any star; a telescope can still find bright stars.',
        whyAr: 'سما النهار الزرقاء ضوء شمس متناثر من جزيئات الهوا، وألمع بكتير من أي نجم؛ والتلسكوب يقدر يلاقي النجوم اللامعة.',
    },
    {
        id: 'horizon',
        qEn: 'The altitude of a star is measured from…',
        qAr: 'ارتفاع النجم بيتقاس من…',
        opts: [
            { en: 'The horizon', ar: 'الأفق' },
            { en: 'The zenith', ar: 'السِّمت (فوق راسك)' },
            { en: 'The north pole', ar: 'القطب الشمالي' },
            { en: 'The Moon', ar: 'القمر' },
        ],
        right: 0,
        whyEn: 'Altitude runs from 0° at the horizon to 90° at the zenith; the azimuth is the compass direction.',
        whyAr: 'الارتفاع من ٠° عند الأفق لـ ٩٠° عند السِّمت؛ والسمت هو الاتجاه بالبوصلة.',
    },
    {
        id: 'polaris',
        qEn: 'Polaris is useful because…',
        qAr: 'الجدي مفيد لأنه…',
        opts: [
            { en: 'It is the brightest star', ar: 'ألمع نجم' },
            { en: 'It sits almost above the north pole', ar: 'قاعد تقريبًا فوق القطب الشمالي' },
            { en: 'It moves fastest', ar: 'أسرع نجم في الحركة' },
            { en: 'It never twinkles', ar: 'مش بيرفرف أبدًا' },
        ],
        right: 1,
        whyEn: 'It lies within about 0.7° of the north celestial pole, so it hardly moves and marks north.',
        whyAr: 'على حوالي ٠٫٧° من القطب السماوي الشمالي، فتقريبًا مش بيتحرك وبيعيّن الشمال.',
    },
];

function pick5(): Q[] {
    const a = BANK.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, 5);
}

export function Quiz({ ar }: { ar: boolean }) {
    const [round, setRound] = React.useState(0);
    const [qs, setQs] = React.useState<Q[]>(() => pick5());
    const [i, setI] = React.useState(0);
    const [picked, setPicked] = React.useState<number | null>(null);
    const [score, setScore] = React.useState(0);
    const [done, setDone] = React.useState(false);

    const q = qs[i];

    function choose(k: number) {
        if (picked !== null) return;
        setPicked(k);
        if (k === q.right) setScore(s => s + 1);
    }

    function next() {
        if (i + 1 >= qs.length) { setDone(true); return; }
        setI(i + 1);
        setPicked(null);
    }

    function restart() {
        setQs(pick5());
        setI(0);
        setPicked(null);
        setScore(0);
        setDone(false);
        setRound(r => r + 1);
    }

    return <div className="azu-sky-quiz">
        <b>{L('Five questions about the sky', 'خمس أسئلة عن السما')}</b>
        {!done ? <>
            <p className="azu-sky-quiz-count">{L(`Question ${i + 1} of ${qs.length}`, `سؤال ${i + 1} من ${qs.length}`)}</p>
            <p className="azu-sky-quiz-q">{L(q.qEn, q.qAr)}</p>
            <div className="azu-sky-quiz-opts" role="group">
                {q.opts.map((o, k) => {
                    const state = picked === null ? '' : k === q.right ? ' right' : k === picked ? ' wrong' : '';
                    return <button key={o.en} type="button" className={`azu-btn azu-sky-quiz-opt${state}`}
                        onClick={() => choose(k)} aria-pressed={picked === k} disabled={picked !== null}>
                        {L(o.en, o.ar)}
                    </button>;
                })}
            </div>
            {picked !== null && <div className="azu-sky-quiz-why" role="status">
                <b>{picked === q.right ? L('Correct', 'صح') : L('Not quite', 'مش بالظبط')}</b>
                <p>{L(q.whyEn, q.whyAr)}</p>
                <button type="button" className="azu-btn azu-btn-primary" onClick={next}>
                    {i + 1 >= qs.length ? L('See the score', 'شوف النتيجة') : L('Next question', 'السؤال اللي بعده')}
                </button>
            </div>}
        </> : <>
            <p className="azu-sky-quiz-score" dir="ltr">{score} / {qs.length}</p>
            <p className="azu-sky-quiz-q">{score === qs.length
                ? L('All five right. You know this sky.', 'الخمسة صح. إنت عارف السما دي.')
                : score >= 3
                    ? L('A good round. Read the ones you missed, then try again with new questions.', 'جولة كويسة. اقرا اللي غلطت فيه وجرب تاني بأسئلة جديدة.')
                    : L('Every miss above came with the answer. A second round uses different questions.', 'كل غلطة فوق كان معاها الإجابة. الجولة التانية بأسئلة مختلفة.')}</p>
            <button type="button" className="azu-btn azu-btn-primary" onClick={restart}>{L('New round', 'جولة جديدة')}</button>
        </>}
        <span className="azu-sky-quiz-round" aria-hidden="true">{round > 0 ? L(`round ${round + 1}`, `الجولة ${round + 1}`) : ''}</span>
    </div>;
}
