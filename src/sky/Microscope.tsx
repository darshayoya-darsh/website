import React from 'react';
import { readLang } from '../i18n';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import './microscope.css';

declare const __AZU_BUILD__: string;
const BUILD = typeof __AZU_BUILD__ === 'string' ? __AZU_BUILD__ : 'dev';

/* ================= slide data ================= */

type Hotspot = { x: number; y: number; en: string; ar: string; noteEn: string; noteAr: string };
type Slide = {
    id: string;
    file: string;
    w: number;
    h: number;
    en: string;
    ar: string;
    stainEn: string;
    stainAr: string;
    credit: { title: string; author: string; licence: string; licenceUrl: string; page: string };
    spots: Hotspot[];
};

/* Every photograph comes from Wikimedia Commons with a licence that allows reuse; the credit
   under the stage is generated from this table, so a picture can never appear without it. */
const SLIDES: Slide[] = [
    {
        id: 'onion',
        file: 'onion.jpg',
        w: 1600,
        h: 1200,
        en: 'Onion epidermis',
        ar: 'بشرة البصل',
        stainEn: 'Iodine / methylene blue whole mount, 40×',
        stainAr: 'صبغة يود/أزرق الميثيلين، مقطع كامل ٤٠×',
        credit: { title: 'Onion Epidermis Cells W.M. 40x - 183', author: 'loganrickert', licence: 'CC BY 2.0', licenceUrl: 'https://creativecommons.org/licenses/by/2.0', page: 'https://commons.wikimedia.org/wiki/File:Onion_Epidermis_Cells_W.M._40x_-_183.jpg' },
        spots: [
            { x: 0.575, y: 0.1, en: 'Cell wall', ar: 'الجدار الخلوي', noteEn: 'The thick line between two cells: cellulose, and it keeps the plant cell its shape.', noteAr: 'الخط السميك بين خليتين: سليلوز، وهو اللي بيحفظ شكل الخلية النباتية.' },
            { x: 0.238, y: 0.582, en: 'Nucleus', ar: 'النواة', noteEn: 'The dark round body inside the cell, holding the DNA.', noteAr: 'الجسم الدائري الغامق جوه الخلية، وفيه المادة الوراثية.' },
            { x: 0.46, y: 0.42, en: 'Cytoplasm', ar: 'السيتوبلازم', noteEn: 'The living jelly between the nucleus and the wall, where the reactions happen.', noteAr: 'الهلام الحيّ بين النواة والجدار، وفيه بتحدث التفاعلات.' },
        ],
    },
    {
        id: 'blood',
        file: 'blood.jpg',
        w: 1600,
        h: 1255,
        en: 'Human blood smear',
        ar: 'مسحة دم بشري',
        stainEn: 'Stained thin film',
        stainAr: 'فيلم رقيق مصبوغ',
        credit: { title: 'A blood smear with neutropenia in United States', author: 'US Government / CDC', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0', page: 'https://commons.wikimedia.org/wiki/File:A_blood_smear_with_neutropenia_in_United_States.jpg' },
        spots: [
            { x: 0.3, y: 0.35, en: 'Red blood cell', ar: 'خلية دم حمراء', noteEn: 'A biconcave disc full of haemoglobin; it carries oxygen and has no nucleus.', noteAr: 'قرص مقعّر الوجهين مليان هيموجلوبين، بينقل الأكسجين ومالوش نواة.' },
            { x: 0.558, y: 0.44, en: 'White blood cell', ar: 'خلية دم بيضاء', noteEn: 'Stained purple because of its nucleus; this is one of the body defenders.', noteAr: 'اتصبغت بالبنفسجي بسبب نواتها، ودي واحدة من دفاعات الجسم.' },
            { x: 0.08, y: 0.08, en: 'Plasma', ar: 'البلازما', noteEn: 'The pale background: the liquid part of blood the cells float in.', noteAr: 'الخلفية الفاتحة: الجزء السائل من الدم والعناصر عايمة فيه.' },
        ],
    },
    {
        id: 'bacteria',
        file: 'bacteria.jpg',
        w: 1600,
        h: 1200,
        en: 'Bacteria, Gram stain',
        ar: 'بكتيريا، صبغة جرام',
        stainEn: 'Gram-negative rods in a smear',
        stainAr: 'عصويات سالبة الجرام في مسحة',
        credit: { title: 'Numerous Gram-Negative Bacteria in BAL Smear', author: 'Ajay Kumar Chaurasiya', licence: 'CC0', licenceUrl: 'http://creativecommons.org/publicdomain/zero/1.0/', page: 'https://commons.wikimedia.org/wiki/File:Numerous_Gram-Negative_Bacteria_in_BAL_Smear.jpg' },
        spots: [
            { x: 0.665, y: 0.545, en: 'Gram-negative rods', ar: 'عصويات سالبة الجرام', noteEn: 'Small pink rods: Gram-negative bacilli. They lose the first stain and take the counterstain, so they end up red instead of purple.', noteAr: 'عصيّات وردية صغيرة: بكتيريا سالبة الجرام. بتفقد الصبغة الأولى وبتاخد صبغة التمييز، فبتطلع حمرا مش بنفسجي.' },
            { x: 0.245, y: 0.655, en: 'More rods', ar: 'عصويات أخرى', noteEn: 'Another group of the same bacteria, spread out where the smear is thinner.', noteAr: 'مجموعة تانية من نفس البكتيريا، متفرقة في الجزء الرقيق من المسحة.' },
            { x: 0.40, y: 0.45, en: 'Epithelial cell', ar: 'خلية طلائية', noteEn: 'The large pale shape under the bacteria: a cell shed from the airway lining, which is what the smear was taken from.', noteAr: 'الشكل الكبير الفاتح تحت البكتيريا: خلية متساقطة من بطانة الشعب الهوائية، وهي مصدر المسحة.' },
        ],
    },
    {
        id: 'epithelium',
        file: 'epithelium.jpg',
        w: 1600,
        h: 1200,
        en: 'Simple cuboidal epithelium',
        ar: 'نسيج طلائي مكعبي بسيط',
        stainEn: 'H&E stained section',
        stainAr: 'مقطع مصبوغ بالهيماتوكسيلين والإيوسين',
        credit: { title: 'Epith simple cuboidal4', author: 'Echinaceapallida', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Epith_simple_cuboidal4.jpg' },
        spots: [
            { x: 0.44, y: 0.50, en: 'Cuboidal cell', ar: 'خلية مكعبية', noteEn: 'A cell as tall as it is wide, the shape that lines ducts, kidney tubules and glands.', noteAr: 'خلية طولها قد عرضها تقريبًا، وهي شكل الخلايا اللي بتبطّن القنوات وأنابيب الكلى والغدد.' },
            { x: 0.545, y: 0.52, en: 'Nucleus', ar: 'النواة', noteEn: 'The round purple body: the nucleus, stained dark by haematoxylin. In these cells it sits in the middle.', noteAr: 'الجسم البنفسجي الدائري: النواة، اتلونت غامق بالهيماتوكسيلين. في الخلايا دي بتقع في النص.' },
            { x: 0.30, y: 0.38, en: 'Lumen', ar: 'التجويف', noteEn: 'The pale space the cells surround: the channel the duct carries fluid through.', noteAr: 'الفراغ الفاتح اللي الخلايا حواليه: القناة اللي السائل بيمر فيها.' },
        ],
    },
];

const OBJECTIVES = [4, 10, 40];

/* Short tab labels for narrow screens: one row, four tabs, none pushed off the edge. */
const SHORT: Record<string, { en: string; ar: string }> = {
    onion: { en: 'Onion', ar: 'بصل' },
    blood: { en: 'Blood', ar: 'دم' },
    bacteria: { en: 'Bacteria', ar: 'بكتيريا' },
    epithelium: { en: 'Epithelium', ar: 'نسيج' },
};

export function MicroscopeTool() {
    const ar = readLang() === 'ar';
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const [slide, setSlide] = React.useState(0);
    const [obj, setObj] = React.useState(10);
    const [focus, setFocus] = React.useState(45); /* 50 = sharp */
    const [pan, setPan] = React.useState({ x: 0, y: 0 });
    const [spot, setSpot] = React.useState<Hotspot | null>(null);
    const [loaded, setLoaded] = React.useState(false);
    const drag = React.useRef<{ x: number; y: number } | null>(null);
    const stage = React.useRef<HTMLDivElement>(null);

    const s = SLIDES[slide];
    const zoom = obj === 4 ? 1 : obj === 10 ? 2.2 : 6;
    const blur = Math.abs(focus - 50) / 12; /* 0 when sharp */
    const sharp = blur < 0.35;

    React.useEffect(() => { setPan({ x: 0, y: 0 }); setSpot(null); setLoaded(false); setFocus(45); }, [slide]);

    function onDown(e: React.PointerEvent) {
        if (zoom <= 1) return;
        drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
    function onMove(e: React.PointerEvent) {
        if (!drag.current) return;
        const box = stage.current;
        const maxX = box ? (box.clientWidth * (zoom - 1)) / 2 : 0;
        const maxY = box ? (box.clientHeight * (zoom - 1)) / 2 : 0;
        setPan({
            x: Math.max(-maxX, Math.min(maxX, e.clientX - drag.current.x)),
            y: Math.max(-maxY, Math.min(maxY, e.clientY - drag.current.y)),
        });
    }

    return <section className="azu-section azu-flow azu-mic">
        <Crumb items={[{ label: L('Home', 'الرئيسية'), to: '/' }, { label: L('Tools', 'الأدوات'), to: '/tools' }, { label: L('Microscope', 'الميكروسكوب') }]} />
        <div className="azu-kicker">{L('Tools', 'الأدوات')}</div>
        <h1 className="azu-title">{L('Virtual Microscope', 'الميكروسكوب الافتراضي')}</h1>
        <p className="azu-lead">{L(
            'Real slides under a real lens: pick a slide, change the objective, bring the image into focus by hand, and tap any part to read its name.',
            'شرائح حقيقية تحت عدسة حقيقية: اختار شريحة، غيّر العدسة، اضبط البؤرة بإيدك، ودوس على أي جزء تعرف اسمه.',
        )}</p>

        <div className="azu-mic-bar">
            {SLIDES.map((sl, i) => <button key={sl.id} type="button" className={`azu-btn${i === slide ? ' azu-btn-primary' : ''}`} onClick={() => setSlide(i)} title={L(sl.en, sl.ar)}>
                <span className="azu-mic-tab-full">{L(sl.en, sl.ar)}</span>
                <span className="azu-mic-tab-short">{L(SHORT[sl.id].en, SHORT[sl.id].ar)}</span>
            </button>)}
        </div>

        <div className="azu-mic-controls">
            <div className="azu-mic-group">
                <span className="azu-mic-label">{L('Objective', 'العدسة')}</span>
                {OBJECTIVES.map(o => <button key={o} type="button" className={`azu-btn azu-mic-obj${o === obj ? ' on' : ''}`} onClick={() => { setObj(o); setPan({ x: 0, y: 0 }); }} dir="ltr">{o}×</button>)}
            </div>
            <div className="azu-mic-group azu-mic-focus">
                <span className="azu-mic-label">{L('Fine focus', 'ضبط البؤرة')}</span>
                <input type="range" min={0} max={100} value={focus} onChange={e => setFocus(Number(e.target.value))} aria-label={L('Fine focus', 'ضبط البؤرة')} />
                <span className={`azu-mic-sharp${sharp ? ' on' : ''}`}>{sharp ? L('in focus', 'واضحة') : L('out of focus', 'مش واضحة')}</span>
            </div>
        </div>

        <div className="azu-mic-stage" ref={stage}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            <div
                className="azu-mic-frame"
                style={{ aspectRatio: `${s.w} / ${s.h}`, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, filter: `blur(${blur.toFixed(2)}px)`, cursor: zoom > 1 ? 'grab' : 'default' }}
            >
                <img
                    src={`${(import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/'}slides/${s.file}`}
                    alt={L(s.en, s.ar)}
                    className="azu-mic-img"
                    draggable={false}
                    onLoad={() => setLoaded(true)}
                />
                {sharp && s.spots.map(sp => <button
                    key={sp.en}
                    type="button"
                    className="azu-mic-spot"
                    style={{ left: `${sp.x * 100}%`, top: `${sp.y * 100}%` }}
                    onClick={e => { e.stopPropagation(); setSpot(sp); }}
                    aria-label={L(sp.en, sp.ar)}
                ><span /></button>)}
            </div>
            {!loaded && <div className="azu-mic-loading">{L('Loading the slide…', 'بتحميل الشريحة…')}</div>}
        </div>

        <div className="azu-mic-info" role="status">
            {spot ? <>
                <b>{L(spot.en, spot.ar)}</b>
                <p>{L(spot.noteEn, spot.noteAr)}</p>
            </> : <p className="azu-mic-hint">{sharp
                ? L('Tap a marker on the slide to read the name of that part.', 'دوس على علامة في الشريحة تعرف اسم الجزء.')
                : L('Bring the image into focus first, then the markers appear.', 'اضبط البؤرة الأول، وبعدها العلامات بتظهر.')}</p>}
        </div>

        <p className="azu-mic-credit">
            {L('Slide', 'الشريحة')}: <b>{s.credit.title}</b> · {L('by', 'بقلم')} {s.credit.author} ·{' '}
            <a href={s.credit.licenceUrl} target="_blank" rel="noreferrer noopener">{s.credit.licence}</a> ·{' '}
            <a href={s.credit.page} target="_blank" rel="noreferrer noopener">{L('source on Wikimedia Commons', 'المصدر على ويكيميديا كومنز')}</a>
            <br />{L(s.stainEn, s.stainAr)}
        </p>

        <p className="azu-mic-build">{L('Build', 'الإصدار')} <b dir="ltr">{BUILD}</b></p>
    </section>;
}
