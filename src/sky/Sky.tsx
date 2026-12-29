import React from 'react';
import { readLang } from '../i18n';
import { pickLang } from '../labels';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import { STAR_B64, STAR_COUNT, LINE_B64, LINE_META, CONSTELLATIONS } from './skyData';
import { PHOTOS, DEEP, BODY_PHOTO } from './skyPhotos';
import { HRDiagram } from './HRDiagram';
import { LightPollution, nelm } from './LightPollution';
import { SizeComparison } from './SizeComparison';
import { Quiz } from './Quiz';
import { Tonight, type TonightRow } from './Tonight';
import { Eyepiece } from './Eyepiece';
import './sky.css';

/* ================= data ================= */

type Star = { ra: number; dec: number; mag: number; bv: number };

function b64bytes(s: string): Uint8Array {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function loadStars(): Star[] {
    const b = b64bytes(STAR_B64);
    const dv = new DataView(b.buffer);
    const out: Star[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
        const o = i * 6;
        out.push({ ra: dv.getUint16(o, true) / 100, dec: dv.getInt16(o + 2, true) / 100, mag: (dv.getUint8(o + 4) - 20) / 10, bv: dv.getInt8(o + 5) / 20 });
    }
    return out;
}

/* Constellation line segments, each tagged with its constellation index. */
function loadLines(): { ci: number; pts: [number, number][][] }[] {
    const b = b64bytes(LINE_B64);
    const dv = new DataView(b.buffer);
    let o = 0;
    return LINE_META.map(m => {
        const pts: [number, number][][] = [];
        for (let p = 0; p < m.n; p++) {
            const len = m.s[p];
            const poly: [number, number][] = [];
            for (let k = 0; k < len; k++) {
                poly.push([dv.getUint16(o, true) / 100, dv.getInt16(o + 2, true) / 100]);
                o += 4;
            }
            pts.push(poly);
        }
        return { ci: m.i, pts };
    });
}

/* Bright named stars: [EN, AR, RA deg, Dec deg, distance ly, Bayer designation].
   The Arabic names are the traditional ones the sky has carried for centuries, and the Latin
   designation beside each is the Bayer letter the IAU list of the brightest stars gives for that
   same star (checked against en.wikipedia.org/wiki/List_of_brightest_stars, 17 Dec 2026). */
const NAMED: [string, string, number, number, number, string][] = [
    ['Sirius', 'الشعرى اليمانية', 101.29, -16.72, 8.6, 'α Canis Majoris'],
    ['Canopus', 'سهيل', 95.99, -52.7, 310, 'α Carinae'],
    ['Arcturus', 'السماك الرامح', 213.92, 19.18, 37, 'α Boötis'],
    ['Vega', 'النسر الواقع', 279.23, 38.78, 25, 'α Lyrae'],
    ['Capella', 'العيوق', 79.17, 46.0, 43, 'α Aurigae'],
    ['Rigel', 'رجل الجبار', 78.63, -8.2, 860, 'β Orionis'],
    ['Procyon', 'الشعرى الشامية', 114.83, 5.22, 11.5, 'α Canis Minoris'],
    ['Betelgeuse', 'يد الجوزاء', 88.79, 7.41, 640, 'α Orionis'],
    ['Achernar', 'آخر النهر', 24.43, -57.24, 139, 'α Eridani'],
    ['Hadar', 'رجل القنطور', 210.96, -60.37, 390, 'β Centauri'],
    ['Altair', 'النسر الطائر', 297.7, 8.87, 16.7, 'α Aquilae'],
    ['Acrux', 'نير الصليب', 186.65, -63.1, 320, 'α Crucis'],
    ['Aldebaran', 'الدبران', 68.98, 16.51, 65, 'α Tauri'],
    ['Antares', 'قلب العقرب', 247.35, -26.43, 550, 'α Scorpii'],
    ['Spica', 'السماك الأعزل', 201.3, -11.16, 250, 'α Virginis'],
    ['Pollux', 'رأس التوأم المؤخر', 116.33, 28.03, 34, 'β Geminorum'],
    ['Fomalhaut', 'فم الحوت', 344.41, -29.62, 25, 'α Piscis Austrini'],
    ['Deneb', 'ذنب الدجاجة', 310.36, 45.28, 2600, 'α Cygni'],
    ['Mimosa', 'الميموزا', 191.93, -59.69, 280, 'β Crucis'],
    ['Regulus', 'قلب الأسد', 152.09, 11.97, 79, 'α Leonis'],
    ['Adhara', 'العذارى', 104.66, -28.97, 430, 'ε Canis Majoris'],
    ['Castor', 'رأس التوأم المقدم', 113.65, 31.89, 51, 'α Geminorum'],
    ['Gacrux', 'غاما الصليب', 187.79, -57.11, 89, 'γ Crucis'],
    ['Shaula', 'الشولة', 263.4, -37.1, 570, 'λ Scorpii'],
    ['Bellatrix', 'المرزم', 81.28, 6.35, 250, 'γ Orionis'],
    ['Elnath', 'النطح', 81.57, 28.61, 134, 'β Tauri/γ Aurigae'],
    ['Miaplacidus', 'ميا بلاسيدوس', 138.3, -69.72, 111, 'β Carinae'],
    ['Alnilam', 'النظام', 84.05, -1.2, 2000, 'ε Orionis'],
    ['Alnair', 'النائر', 332.06, -46.96, 101, 'α Gruis'],
    ['Alnitak', 'النطاق', 85.19, -1.94, 1260, 'ζ Orionis'],
    ['Alioth', 'المئزر', 193.51, 55.96, 83, 'ε Ursae Majoris'],
    ['Dubhe', 'الدب', 165.93, 61.75, 123, 'α Ursae Majoris'],
    ['Mirfak', 'المرقب', 51.08, 49.86, 510, 'α Persei'],
    ['Wezen', 'الوزن', 107.1, -26.39, 1600, 'δ Canis Majoris'],
    ['Sargas', 'سرجس', 264.33, -43.0, 270, 'θ Scorpii'],
    ['Kaus Australis', 'القوس الجنوبي', 276.04, -34.38, 143, 'ε Sagittarii'],
    ['Avior', 'أفيور', 125.63, -59.51, 630, 'ε Carinae'],
    ['Alkaid', 'القائد', 206.89, 49.31, 104, 'η Ursae Majoris'],
    ['Menkalinan', 'منكب ذي العنان', 89.88, 44.95, 81, 'β Aurigae'],
    ['Atria', 'أتريا', 252.17, -69.03, 391, 'α Trianguli Australis'],
    ['Alhena', 'الهقعة', 99.43, 16.4, 109, 'γ Geminorum'],
    ['Peacock', 'الطاووس', 306.41, -56.74, 179, 'α Pavonis'],
    ['Mirzam', 'المرزم', 95.67, -17.96, 500, 'β Canis Majoris'],
    ['Alphard', 'قلب الشجاع', 141.9, -8.66, 177, 'α Hydrae'],
    ['Polaris', 'النجم القطبي', 37.95, 89.26, 433, 'α Ursae Minoris'],
    ['Hamal', 'الحمل', 31.79, 23.46, 66, 'α Arietis'],
    ['Diphda', 'الضفدع الثاني', 10.9, -17.99, 96, 'β Ceti'],
    ['Nunki', 'النعيم', 283.82, -26.3, 228, 'σ Sagittarii'],
    ['Mizar', 'العناق', 200.98, 54.93, 83, 'ζ Ursae Majoris'],
    ['Menkent', 'منكب القنطور', 211.67, -36.37, 59, 'θ Centauri'],
    ['Alpheratz', 'المرأة المسلسلة', 2.1, 29.09, 97, 'α Andromedae'],
    ['Rasalhague', 'رأس الحوّاء', 263.73, 12.56, 47, 'α Ophiuchi'],
    ['Kochab', 'الكوكب', 222.68, 74.16, 131, 'β Ursae Minoris'],
    ['Saiph', 'سيف الجبار', 86.94, -9.67, 650, 'κ Orionis'],
    ['Denebola', 'ذنب الأسد', 177.26, 14.57, 36, 'β Leonis'],
    ['Algol', 'الغول', 47.04, 40.96, 90, 'β Persei'],
    ['Algieba', 'الزبانى', 154.99, 19.84, 130, 'γ Leonis'],
    ['Sadr', 'الصدر', 305.56, 40.26, 1800, 'γ Cygni'],
    ['Mintaka', 'المنطقة', 83.0, -0.3, 1200, 'δ Orionis'],
    ['Schedar', 'صدر ذات الكرسي', 10.13, 56.54, 228, 'α Cassiopeiae'],
    ['Eltanin', 'رأس التنين', 269.15, 51.49, 154, 'γ Draconis'],
    ['Alphecca', 'النعش', 233.67, 26.71, 75, 'α Coronae Borealis'],
    ['Rigil Kentaurus', 'رجل القنطور', 219.9, -60.83, 4.4, 'α Centauri'],
];

function namedAt(ra: number, dec: number): [string, string, number, string] | null {
    for (const n of NAMED) {
        const dra = Math.abs(((n[2] - ra + 540) % 360) - 180);
        const ddec = Math.abs(n[3] - dec);
        if (dra < 0.25 && ddec < 0.25) return [n[0], n[1], n[4], n[5]];
    }
    return null;
}

/* ================= sky maths ================= */

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

type AltAz = { az: number; alt: number };

/* RA/Dec (deg) -> horizontal coordinates for an observer at latitude lat, local sidereal time lst (hours). */
function toAltAz(ra: number, dec: number, lat: number, lst: number): AltAz {
    const h = (lst * 15 - ra) * D2R;
    const d = dec * D2R;
    const p = lat * D2R;
    const alt = Math.asin(Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(h));
    const az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(h));
    return { az: (az * R2D + 360) % 360, alt: alt * R2D };
}

/* Stereographic projection of the sphere seen from inside, centred on (az0, alt0). */
function project(az: number, alt: number, az0: number, alt0: number, focal: number, w: number, h: number): [number, number] | null {
    const a = az * D2R, e = alt * D2R;
    const a0 = az0 * D2R, e0 = alt0 * D2R;
    const cosD = Math.sin(e0) * Math.sin(e) + Math.cos(e0) * Math.cos(e) * Math.cos(a - a0);
    if (cosD <= 0.08) return null; /* behind the observer or far outside the view */
    const k = 2 / (1 + cosD);
    const x = k * Math.cos(e) * Math.sin(a - a0);
    const y = k * (Math.cos(e0) * Math.sin(e) - Math.sin(e0) * Math.cos(e) * Math.cos(a - a0));
    return [w / 2 + focal * x, h / 2 - focal * y];
}

function starColor(bv: number): string {
    const t = Math.max(-0.35, Math.min(1.9, bv));
    const r = t < 0.4 ? 170 + Math.round((0.4 - t) * 180) : 255;
    const g = Math.round(205 + (t < 0.4 ? (0.4 - t) * 70 : -(t - 0.4) * 60));
    const b = t < 0.4 ? 255 : Math.round(255 - (t - 0.4) * 95);
    return `rgb(${Math.min(255, r)},${Math.max(150, Math.min(255, g))},${Math.max(110, Math.min(255, b))})`;
}

/* ================= solar system ================= */

type BodyName = 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune';

const BODY_AR: Record<BodyName, string> = {
    Sun: 'الشمس', Moon: 'القمر', Mercury: 'عطارد', Venus: 'الزهرة', Mars: 'المريخ',
    Jupiter: 'المشتري', Saturn: 'زحل', Uranus: 'أورانوس', Neptune: 'نبتون',
};
const BODY_DIAM_KM: Record<BodyName, number> = {
    Sun: 1391400, Moon: 3474.8, Mercury: 4879, Venus: 12104, Mars: 6779,
    Jupiter: 139820, Saturn: 116460, Uranus: 50724, Neptune: 49244,
};
const BODY_COLOR: Record<BodyName, string> = {
    Sun: '#ffd25a', Moon: '#e8e6dd', Mercury: '#b9b2a6', Venus: '#f2e2b8', Mars: '#d9714a',
    Jupiter: '#e3c48f', Saturn: '#e8d9a8', Uranus: '#9fd8dd', Neptune: '#7fa8e8',
};

/* astronomy-engine is loaded on demand so the tool's own chunk stays small. */
type Engine = typeof import('astronomy-engine');
let enginePromise: Promise<Engine> | null = null;
function loadEngine(): Promise<Engine> {
    if (!enginePromise) enginePromise = import('astronomy-engine');
    return enginePromise;
}

/* ================= component ================= */

type Obj = {
    kind: 'star' | 'body' | 'deep' | 'constellation';
    photo?: string;
    key: string;
    nameEn: string;
    nameAr: string;
    az: number;
    alt: number;
    mag: number | null;
    distLy?: number;
    desig?: string;
    distKm?: number;
    diamKm?: number;
    color: string;
    size: number;
    phase?: number;
    phaseAngle?: number;
    constellation?: string;
};

const CITIES: { en: string; ar: string; lat: number; lon: number }[] = [
    { en: 'Cairo', ar: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { en: 'Tanta', ar: 'طنطا', lat: 30.7865, lon: 31.0 },
    { en: 'Alexandria', ar: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { en: 'Asyut', ar: 'أسيوط', lat: 27.1809, lon: 31.1837 },
    { en: 'Makkah', ar: 'مكة', lat: 21.3891, lon: 39.8579 },
];

/* The phone's own compass and tilt, turned into the view the canvas draws.
   iOS hands us a clockwise compass heading; the spec's alpha runs anticlockwise,
   so Android absolute events are flipped. beta 0 is the phone flat facing the
   zenith and beta 90 is upright at the horizon. Landscape swaps tilt to gamma. */
type Tilt = { az: number; alt: number };

function sensorToView(e: DeviceOrientationEvent): Tilt | null {
    const alpha = typeof e.alpha === 'number' ? e.alpha : null;
    const beta = typeof e.beta === 'number' ? e.beta : null;
    const gamma = typeof e.gamma === 'number' ? e.gamma : null;
    const compass = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
    let az: number | null = null;
    if (typeof compass === 'number' && isFinite(compass)) az = compass;
    else if (alpha !== null) az = (360 - alpha) % 360;
    if (az === null) return null;
    const angle = (screen as Screen & { orientation?: { angle?: number } }).orientation?.angle ?? 0;
    let alt: number;
    if (angle === 90 || angle === 270) {
        az = (az + (angle === 90 ? 90 : 270)) % 360;
        alt = 90 - Math.abs(gamma ?? 0);
    } else {
        alt = 90 - (beta ?? 90);
    }
    return { az: (az + 360) % 360, alt: Math.max(-30, Math.min(90, alt)) };
}

/* Great-circle separation between two objects on the sky, in degrees. */
function separation(a: { az: number; alt: number }, b: { az: number; alt: number }): number {
    const r = Math.PI / 180;
    const a1 = a.alt * r, a2 = b.alt * r, daz = (b.az - a.az) * r;
    const cosd = Math.sin(a1) * Math.sin(a2) + Math.cos(a1) * Math.cos(a2) * Math.cos(daz);
    return Math.acos(Math.max(-1, Math.min(1, cosd))) / r;
}

/* Guided tours: each step centres the view on one object and says why it matters.
   Objects are named the same way the sky map names them, so a step that is below
   the horizon can say so instead of moving the view to nothing. */
type TourStep = { en: string; ar: string; noteEn: string; noteAr: string };
type Tour = { id: string; en: string; ar: string; steps: TourStep[] };

const TOURS: Tour[] = [
    {
        id: 'orion', en: 'Winter: Orion', ar: 'الشتاء: كوكبة الجبار',
        steps: [
            { en: 'Betelgeuse', ar: 'يد الجوزاء', noteEn: 'The red supergiant on Orion\'s shoulder; its colour is visible by eye.', noteAr: 'عملاق أحمر على كتف الجبار، ولونه بيبان بالعين.' },
            { en: 'Rigel', ar: 'رجل الجبار', noteEn: 'The blue supergiant at Orion\'s foot, far hotter than Betelgeuse.', noteAr: 'عملاق أزرق عند قدم الجبار، أشد حرارة من يد الجوزاء بكتير.' },
            { en: 'Alnilam', ar: 'النظام', noteEn: 'The middle star of Orion\'s belt, three stars in a near-perfect line.', noteAr: 'النجم الأوسط في حزام الجبار، تلات نجوم على خط واحد تقريبًا.' },
            { en: 'Sirius', ar: 'الشعرى اليمانية', noteEn: 'The brightest star in the night sky, below and left of Orion.', noteAr: 'أسطع نجم في سما الليل، تحت الجبار وعلى شماله.' },
        ],
    },
    {
        id: 'planets', en: 'The planets tonight', ar: 'الكواكب الليلة',
        steps: [
            { en: 'Saturn', ar: 'زحل', noteEn: 'A planet moves against the stars from night to night; a star does not.', noteAr: 'الكوكب بيتحرك بين النجوم من ليلة للتانية، والنجم لأ.' },
            { en: 'Uranus', ar: 'أورانوس', noteEn: 'Barely visible to the eye; the telescope finds it for you.', noteAr: 'بالعافية بالعين المجردة، والتلسكوب بيدلك عليه.' },
            { en: 'Neptune', ar: 'نبتون', noteEn: 'The farthest planet, invisible without a telescope.', noteAr: 'أبعد كوكب، مش بيبان من غير تلسكوب.' },
        ],
    },
    {
        id: 'pole', en: 'Finding the pole star', ar: 'إزاي تلاقي النجم القطبي',
        steps: [
            { en: 'Dubhe', ar: 'الدب', noteEn: 'The front of the Big Dipper\'s bowl, at the outer edge.', noteAr: 'مقدمة مغرفة الدب الأكبر من البرة.' },
            { en: 'Mizar', ar: 'العناق', noteEn: 'The middle star of the Dipper\'s handle, a double star in a telescope.', noteAr: 'النجم الأوسط في يد المغرفة، وبالتلسكوب بيبان نجمين.' },
            { en: 'Polaris', ar: 'النجم القطبي', noteEn: 'Follow the two outer stars of the bowl upwards and you reach it; it sits almost over the north point.', noteAr: 'امشي من نجمتي المغرفة البرّانيين لفوق توصل له، وهو فوق الشمال تقريبًا.' },
        ],
    },
];

/* The engine names eclipse kinds in English; these are the Arabic words. */
function eclipseKind(kind: string, ar: boolean): string {
    const map: Record<string, [string, string]> = {
        total: ['Total', 'كلي'], annular: ['Annular', 'حلقي'], partial: ['Partial', 'جزئي'],
        penumbral: ['Penumbral', 'شبه ظلي'], 'total-penumbral': ['Total penumbral', 'شبه ظلي كلي'],
    };
    const m = map[kind] || [kind, kind];
    return ar ? m[1] : m[0];
}

export function SkyTool() {
    const ar = readLang() === 'ar';
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const wrap = React.useRef<HTMLDivElement>(null);
    const cv = React.useRef<HTMLCanvasElement>(null);
    const [stars, setStars] = React.useState<Star[] | null>(null);
    const [lines, setLines] = React.useState<{ ci: number; pts: [number, number][][] }[] | null>(null);
    const [bodies, setBodies] = React.useState<Obj[]>([]);
    const [ready, setReady] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [sel, setSel] = React.useState<Obj | null>(null);
    const [now, setNow] = React.useState(true);
    const [offsetH, setOffsetH] = React.useState(0);
    const [zoom, setZoom] = React.useState(1);
    const [city, setCity] = React.useState(0);
    const [geo, setGeo] = React.useState<{ lat: number; lon: number; label: string } | null>(null);
    const [labels, setLabels] = React.useState(true);
    const [night, setNight] = React.useState(false);
    const [bortle, setBortle] = React.useState(7);
    const [play, setPlay] = React.useState(false);
    const [q, setQ] = React.useState('');
    const [clock, setClock] = React.useState(() => Date.now());
    const [snapMsg, setSnapMsg] = React.useState('');
    const [tonight, setTonight] = React.useState<{ rows: TonightRow[]; sunset: number | null; sunrise: number | null } | null>(null);
    const [sunPath, setSunPath] = React.useState<{ maxAlt: number; at: number; dec: number; lat: number } | null>(null);
    const [ecl, setEcl] = React.useState<{ solar?: { t: number; kind: string }; lunar?: { t: number; kind: string } } | null>(null);
    const [tourId, setTourId] = React.useState<string | null>(null);
    const [tourStep, setTourStep] = React.useState(0);
    const [tourOpen, setTourOpen] = React.useState(false);
    const [measureOn, setMeasureOn] = React.useState(false);
    const [mA, setMA] = React.useState<Obj | null>(null);
    const [mB, setMB] = React.useState<Obj | null>(null);
    const [arOn, setArOn] = React.useState(false);
    const [arMsg, setArMsg] = React.useState('');
    const [tick, setTick] = React.useState(0);
    const arOff = React.useRef({ az: 0, alt: 0 });
    const arSeen = React.useRef(0);
    const arPaint = React.useRef(0);
    const view = React.useRef({ az: 180, alt: 40 });
    const drag = React.useRef<{ x: number; y: number } | null>(null);
    const objs = React.useRef<Obj[]>([]);

    const loc = geo || { lat: CITIES[city].lat, lon: CITIES[city].lon, label: pickLang(CITIES[city].en, CITIES[city].ar) };

    React.useEffect(() => { setStars(loadStars()); setLines(loadLines()); }, []);

    /* the sky moves: refresh the clock every second while "now" is on */
    React.useEffect(() => {
        if (!now) return;
        const t = window.setInterval(() => setClock(Date.now()), 1000);
        return () => window.clearInterval(t);
    }, [now]);

    const when = React.useMemo(() => new Date(now ? clock : clock + offsetH * 3600e3), [now, clock, offsetH]);

    /* Time-lapse: let the sky turn in front of the visitor. One step is half an
       hour, five steps a second, so an evening passes in a few seconds. */
    React.useEffect(() => {
        if (!play) return;
        const t = window.setInterval(() => {
            setNow(false);
            setOffsetH(v => {
                const next = v + 0.5;
                return next > 48 ? -24 : next;
            });
        }, 200);
        return () => window.clearInterval(t);
    }, [play]);

    /* planets, Sun and Moon from astronomy-engine */
    React.useEffect(() => {
        let dead = false;
        (async () => {
            try {
                const A = await loadEngine();
                if (dead) return;
                const obs = new A.Observer(loc.lat, loc.lon, 20);
                const list: BodyName[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
                const out: Obj[] = list.map(name => {
                    const body = (A.Body as unknown as Record<string, number>)[name] as unknown as Parameters<typeof A.Equator>[0];
                    const eq = A.Equator(body, when, obs, true, true);
                    const hor = A.Horizon(when, obs, eq.ra, eq.dec, 'normal');
                    const vec = A.GeoVector(body, when, true);
                    const auKm = 149597870.7;
                    const ill = name === 'Sun' ? null : A.Illumination(body, when);
                    const phase = name === 'Moon'
                        ? (1 - Math.cos(A.MoonPhase(when) * D2R)) / 2
                        : ill ? (1 + Math.cos(ill.phase_angle * D2R)) / 2 : undefined;
                    const phaseAngle = name === 'Moon' ? A.MoonPhase(when) : undefined;
                    return {
                        kind: 'body' as const,
                        key: 'body:' + name,
                        nameEn: name,
                        nameAr: BODY_AR[name],
                        az: hor.azimuth,
                        alt: hor.altitude,
                        mag: ill ? ill.mag : -26.7,
                        distKm: vec.Length() * auKm,
                        diamKm: BODY_DIAM_KM[name],
                        color: BODY_COLOR[name],
                        size: name === 'Sun' ? 13 : name === 'Moon' ? 12 : name === 'Venus' || name === 'Jupiter' ? 7 : 5.5,
                        phase,
                        phaseAngle,
                        photo: BODY_PHOTO[name],
                    };
                });
                /* Deep-sky objects: fixed on the sky, so the engine only turns
                   their coordinates into a height and a bearing for this hour. */
                for (const d of DEEP) {
                    const hor = A.Horizon(when, obs, d.ra, d.dec, 'normal');
                    out.push({
                        kind: 'deep' as const,
                        key: 'deep:' + d.key,
                        nameEn: d.en,
                        nameAr: d.ar,
                        az: hor.azimuth,
                        alt: hor.altitude,
                        mag: d.mag,
                        color: '#a9c4ff',
                        size: 4.5,
                        photo: d.photo,
                    });
                }
                if (!dead) { setBodies(out); setReady(true); }
            } catch (e) {
                if (!dead) setErr(String((e as Error).message || e));
            }
        })();
        return () => { dead = true; };
    }, [when, loc.lat, loc.lon]);

    /* Latitude from the Sun's own path: at local noon the Sun stands
       90° − |latitude − declination| above the horizon, so its height alone
       gives the latitude. Sampled every five minutes across the local day. */
    const dayKey = React.useMemo(() => new Date(when).toDateString(), [when]);
    React.useEffect(() => {
        let dead = false;
        (async () => {
            try {
                const A = await loadEngine();
                const obs = new A.Observer(loc.lat, loc.lon, 20);
                const day = new Date(when);
                day.setHours(0, 0, 0, 0);
                let best = { alt: -99, t: day.getTime() };
                for (let i = 0; i <= 288; i++) {
                    const t = new Date(day.getTime() + i * 5 * 60000);
                    const eq = A.Equator(A.Body.Sun, t, obs, true, true);
                    const hor = A.Horizon(t, obs, eq.ra, eq.dec, 'normal');
                    if (hor.altitude > best.alt) best = { alt: hor.altitude, t: t.getTime() };
                }
                const at = new Date(best.t);
                const eq = A.Equator(A.Body.Sun, at, obs, true, true);
                const latNorth = eq.dec + (90 - best.alt);
                const latSouth = eq.dec - (90 - best.alt);
                const lat = Math.abs(loc.lat - latNorth) < Math.abs(loc.lat - latSouth) ? latNorth : latSouth;
                if (!dead) setSunPath({ maxAlt: best.alt, at: best.t, dec: eq.dec, lat });
            } catch { /* the panel stays hidden if the engine cannot answer */ }
        })();
        return () => { dead = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayKey, loc.lat, loc.lon]);

    /* The next solar and lunar eclipses, from the same engine that places the planets. */
    React.useEffect(() => {
        let dead = false;
        (async () => {
            try {
                const A = await loadEngine();
                const start = new Date();
                const se = A.SearchGlobalSolarEclipse(start);
                const le = A.SearchLunarEclipse(start);
                if (dead) return;
                setEcl({
                    solar: { t: se.peak.date.getTime(), kind: String(se.kind) },
                    lunar: { t: le.peak.date.getTime(), kind: String(le.kind) },
                });
            } catch { /* the panel simply stays hidden if the engine cannot answer */ }
        })();
        return () => { dead = true; };
    }, []);

    /* AR: while it is on, the device's own compass and tilt drive the view.
       If no reading arrives the tool says so and falls back to the normal view. */
    React.useEffect(() => {
        if (!arOn) return;
        const names = ['deviceorientationabsolute', 'deviceorientation'];
        const onTilt = (ev: Event) => {
            const t = sensorToView(ev as DeviceOrientationEvent);
            if (!t) return;
            arSeen.current = Date.now();
            view.current = {
                az: (t.az + arOff.current.az + 360) % 360,
                alt: Math.max(-20, Math.min(90, t.alt + arOff.current.alt)),
            };
            const ms = Date.now();
            if (ms - arPaint.current > 40) { arPaint.current = ms; setTick(v => v + 1); }
        };
        for (const n of names) window.addEventListener(n, onTilt, true);
        const guard = window.setTimeout(() => {
            if (arSeen.current) return;
            setArOn(false);
            setArMsg(L('This device did not send a compass or tilt reading, so the sky stays in the normal view.', 'الجهاز ده مبعتش قراءة بوصلة أو ميل، فالسماء هتفضل في الوضع العادي.'));
        }, 3000);
        return () => {
            window.clearTimeout(guard);
            for (const n of names) window.removeEventListener(n, onTilt, true);
        };
    }, [arOn]);

    /* draw */
    React.useEffect(() => {
        const canvas = cv.current, box = wrap.current;
        if (!canvas || !box || !stars || !lines) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = box.clientWidth, h = box.clientHeight;
        if (!w || !h) return;
        canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#06101f'); g.addColorStop(1, '#0d2033');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        const fov = 100 / zoom; /* degrees across the view */
        const focal = (Math.min(w, h) / 2) / Math.tan((fov / 2) * D2R);
        const { az: az0, alt: alt0 } = view.current;
        const lat = loc.lat;
        const lst = siderealHours(when, loc.lon);

        /* horizon ring + cardinal points */
        ctx.strokeStyle = 'rgba(150,190,220,0.30)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        let started = false;
        for (let a = 0; a <= 360; a += 3) {
            const p = project(a, 0, az0, alt0, focal, w, h);
            if (!p) { started = false; continue; }
            if (!started) { ctx.moveTo(p[0], p[1]); started = true; } else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();

        const cards: [number, string, string][] = [[0, 'N', 'ش'], [90, 'E', 'ق'], [180, 'S', 'ج'], [270, 'W', 'غ']];
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (const [a, en, arn] of cards) {
            const p = project(a, 0, az0, alt0, focal, w, h);
            if (!p) continue;
            ctx.fillStyle = 'rgba(160,200,230,0.85)';
            ctx.fillText(ar ? arn : en, p[0], p[1]);
        }

        /* Labels are placed only where they do not collide, so a crowded patch of sky
           never turns into unreadable overlapping text. */
        const placed: [number, number, number, number][] = [];
        const fits = (x: number, y: number, wd: number, ht: number) => {
            for (const [px, py, pw, ph] of placed) {
                if (x < px + pw && x + wd > px && y < py + ph && y + ht > py) return false;
            }
            placed.push([x, y, wd, ht]);
            return true;
        };

        /* constellation lines */
        ctx.strokeStyle = 'rgba(120,170,220,0.22)';
        ctx.lineWidth = 1;
        for (const ln of lines) {
            for (const poly of ln.pts) {
                ctx.beginPath();
                let on = false;
                for (const [ra, dec] of poly) {
                    const aa = toAltAz(ra, dec, lat, lst);
                    if (aa.alt < -2) { on = false; continue; }
                    const p = project(aa.az, aa.alt, az0, alt0, focal, w, h);
                    if (!p) { on = false; continue; }
                    if (!on) { ctx.moveTo(p[0], p[1]); on = true; } else ctx.lineTo(p[0], p[1]);
                }
                ctx.stroke();
            }
        }

        /* stars */
        const visible: Obj[] = [];
        /* One row per named star: a double-star pair can put two catalogue entries
           inside the same name's reach, and tapping "Diphda" twice would then read
           1.2′ instead of 0. Keep the brightest row for each name. */
        const nameLimit = w < 480 ? 1.7 : 2.2;
        const bestForName = new Map<string, number>();
        for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            if (s.mag >= nameLimit) continue;
            const nm = namedAt(s.ra, s.dec);
            if (!nm) continue;
            const prev = bestForName.get(nm[0]);
            if (prev === undefined || s.mag < stars[prev].mag) bestForName.set(nm[0], i);
        }
        for (let si = 0; si < stars.length; si++) {
            const s = stars[si];
            const aa = toAltAz(s.ra, s.dec, lat, lst);
            if (aa.alt < -1) continue;
            const p = project(aa.az, aa.alt, az0, alt0, focal, w, h);
            if (!p) continue;
            const r = Math.max(0.6, (2.9 - s.mag * 0.32) * Math.min(1.5, Math.sqrt(zoom)));
            ctx.globalAlpha = Math.max(0.25, Math.min(1, 1.25 - s.mag * 0.13));
            ctx.fillStyle = starColor(s.bv);
            ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            const nm0 = s.mag < nameLimit ? namedAt(s.ra, s.dec) : null;
            const nm = nm0 && bestForName.get(nm0[0]) === si ? nm0 : null;
            if (nm) {
                visible.push({ kind: 'star', key: `star:${s.ra.toFixed(2)},${s.dec.toFixed(2)}`, nameEn: nm[0], nameAr: nm[1], az: aa.az, alt: aa.alt, mag: s.mag, distLy: nm[2], desig: nm[3], color: starColor(s.bv), size: r });
                if (labels) {
                    /* The Arabic name stays the headline; the Latin designation sits beside it in
                       smaller, dimmer type, so the sky reads the way the old star books wrote it. */
                    ctx.font = '500 10px system-ui, sans-serif';
                    const main = ar ? nm[1] : nm[0];
                    const mainW = ctx.measureText(main).width;
                    ctx.font = '400 8.5px system-ui, sans-serif';
                    const desig = nm[3];
                    const desigW = desig ? ctx.measureText(' ' + desig).width : 0;
                    if (fits(p[0] + r + 2, p[1] - 9, mainW + desigW, 12)) {
                        ctx.textAlign = 'left';
                        ctx.font = '500 10px system-ui, sans-serif';
                        ctx.fillStyle = 'rgba(190,215,235,0.82)';
                        ctx.fillText(main, p[0] + r + 3, p[1] - 2);
                        if (desig) {
                            ctx.font = '400 8.5px system-ui, sans-serif';
                            ctx.fillStyle = 'rgba(160,185,210,0.62)';
                            ctx.fillText(desig, p[0] + r + 3 + mainW + 3, p[1] - 2);
                        }
                    }
                }
            }
        }

        /* Sun, Moon, planets */
        for (const b of bodies) {
            if (b.alt < -3) continue;
            const p = project(b.az, b.alt, az0, alt0, focal, w, h);
            if (!p) continue;
            visible.push(b);
            if (b.nameEn === 'Moon' && b.phaseAngle !== undefined) drawMoon(ctx, p[0], p[1], b.size, b.phaseAngle);
            else if (b.nameEn === 'Sun') {
                const glow = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], b.size * 3);
                glow.addColorStop(0, 'rgba(255,220,120,0.55)'); glow.addColorStop(1, 'rgba(255,220,120,0)');
                ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p[0], p[1], b.size * 3, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(p[0], p[1], b.size, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(p[0], p[1], b.size, 0, Math.PI * 2); ctx.fill();
            }
            if (labels) {
                ctx.font = '600 11px system-ui, sans-serif';
                const txt = ar ? b.nameAr : b.nameEn;
                const tw = ctx.measureText(txt).width;
                const lx = p[0] + b.size + 3;
                if (fits(lx, p[1] - 10, tw, 13)) {
                    ctx.fillStyle = 'rgba(235,240,245,0.92)';
                    ctx.textAlign = 'left';
                    ctx.fillText(txt, p[0] + b.size + 4, p[1] - 1);
                } else if (fits(p[0] + b.size + 3, p[1] + 2, tw, 13)) {
                    ctx.fillStyle = 'rgba(235,240,245,0.92)';
                    ctx.textAlign = 'left';
                    ctx.fillText(txt, p[0] + b.size + 4, p[1] + 13);
                }
            }
        }

        /* Constellation names: the Arabic name, with the Latin name beside it the way the
           old atlases printed both, drawn at the middle of the figure the lines make. */
        if (labels && zoom >= 1) {
            const size = w < 480 ? 10 : 11.5;
            ctx.textAlign = 'center';
            for (const ln of lines) {
                const c = CONSTELLATIONS[ln.ci];
                if (!c) continue;
                let sx = 0, sy = 0, n = 0;
                for (const poly of ln.pts) for (const [ra, dec] of poly) {
                    const aa = toAltAz(ra, dec, lat, lst);
                    const p = aa.alt < 0 ? null : project(aa.az, aa.alt, az0, alt0, focal, w, h);
                    if (p) { sx += p[0]; sy += p[1]; n++; }
                }
                if (n < 4) continue;
                const nmTxt = ar ? (c[2] || c[1]) : c[1];
                const latTxt = ar ? c[1] : '';
                ctx.font = `500 ${size}px system-ui, sans-serif`;
                const w1 = ctx.measureText(nmTxt).width;
                ctx.font = `400 ${size - 1.5}px system-ui, sans-serif`;
                const w2 = latTxt ? ctx.measureText('  ' + latTxt).width : 0;
                const total = w1 + w2;
                const x0 = sx / n - total / 2, y0 = sy / n - size;
                if (!fits(x0, y0, total, size + 4)) continue;
                ctx.font = `500 ${size}px system-ui, sans-serif`;
                ctx.fillStyle = 'rgba(155,198,236,0.62)';
                ctx.textAlign = 'left';
                ctx.fillText(nmTxt, x0, sy / n);
                if (latTxt) {
                    ctx.font = `400 ${size - 1.5}px system-ui, sans-serif`;
                    ctx.fillStyle = 'rgba(140,175,205,0.45)';
                    ctx.fillText(latTxt, x0 + w1 + 6, sy / n);
                }
            }
        }

        /* selection ring */
        if (sel) {
            const p = project(sel.az, sel.alt, az0, alt0, focal, w, h);
            if (p) {
                ctx.strokeStyle = 'rgba(255,214,102,0.95)';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(9, sel.size + 6), 0, Math.PI * 2); ctx.stroke();
            }
        }

        /* the measured angle: a dashed line between the two ends and its value */
        if (mA && mB) {
            const p1 = project(mA.az, mA.alt, az0, alt0, focal, w, h);
            const p2 = project(mB.az, mB.alt, az0, alt0, focal, w, h);
            if (p1 && p2) {
                ctx.save();
                ctx.strokeStyle = 'rgba(255,214,102,0.9)';
                ctx.setLineDash([6, 4]);
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
                ctx.restore();
                const txt = `${separation(mA, mB).toFixed(2)}°`;
                const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
                ctx.font = '600 13px system-ui, sans-serif';
                const tw = ctx.measureText(txt).width;
                ctx.fillStyle = 'rgba(6,16,31,0.78)';
                ctx.fillRect(mx - tw / 2 - 7, my - 11, tw + 14, 21);
                ctx.fillStyle = '#ffd666';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(txt, mx, my);
            }
        }

        objs.current = visible;
    }, [stars, lines, bodies, when, zoom, loc.lat, loc.lon, labels, sel, ar, tick, mA, mB]);

    /* keep the canvas correct on resize */
    React.useEffect(() => {
        const box = wrap.current;
        if (!box) return;
        const ro = new ResizeObserver(() => setZoom(z => z)); /* triggers a redraw through state */
        ro.observe(box);
        return () => ro.disconnect();
    }, []);

    function pick(ev: React.PointerEvent<HTMLCanvasElement>) {
        const rect = (ev.target as HTMLCanvasElement).getBoundingClientRect();
        const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
        const box = wrap.current;
        if (!box) return;
        const w = box.clientWidth, h = box.clientHeight;
        const fov = 100 / zoom;
        const focal = (Math.min(w, h) / 2) / Math.tan((fov / 2) * D2R);
        const { az: az0, alt: alt0 } = view.current;
        let best: Obj | null = null; let bestD = 26;
        for (const o of objs.current) {
            const p = project(o.az, o.alt, az0, alt0, focal, w, h);
            if (!p) continue;
            const d = Math.hypot(p[0] - x, p[1] - y);
            const pri = o.kind === 'body' ? -6 : o.kind === 'deep' ? 4 : 0;
            if (d + pri < bestD) { bestD = d + pri; best = o; }
        }
        if (measureOn) {
            /* In measuring mode a tap picks the two ends of the angle instead of just selecting. */
            if (!best) return;
            setSel(best);
            /* Tapping the same object twice would read the sky's own drift between
               the two taps, so the second end must be a different object. */
            if (!mA || mB) { setMA(best); setMB(null); } else if (best.key !== mA.key) { setMB(best); }
            return;
        }
        setSel(best);
    }

    function move(ev: React.PointerEvent<HTMLCanvasElement>) {
        if (!drag.current) return;
        const dx = ev.clientX - drag.current.x, dy = ev.clientY - drag.current.y;
        drag.current = { x: ev.clientX, y: ev.clientY };
        const fov = 100 / zoom;
        const box = wrap.current; if (!box) return;
        const k = fov / Math.max(200, Math.min(box.clientWidth, box.clientHeight));
        if (arOn) {
            /* The sensor owns the view while AR is on, so a drag becomes an alignment offset. */
            arOff.current = {
                az: arOff.current.az + dx * k,
                alt: Math.max(-40, Math.min(40, arOff.current.alt + dy * k)),
            };
            setTick(v => v + 1);
            return;
        }
        view.current = {
            az: (view.current.az + dx * k + 360) % 360,
            alt: Math.max(-20, Math.min(90, view.current.alt + dy * k)),
        };
        setZoom(z => z);
    }

    function wheel(ev: React.WheelEvent<HTMLCanvasElement>) {
        ev.preventDefault();
        setZoom(z => Math.max(0.6, Math.min(14, z * (ev.deltaY < 0 ? 1.12 : 0.89))));
    }

    /* What the current sky lets you see, counted from the catalogue itself:
       stars above the horizon, and how many of them survive a given limiting
       magnitude. The limit comes from the Bortle class the student picks. */
    const lp = React.useMemo(() => {
        if (!stars) return { up: 0, seen: 0, catMax: null as number | null, faintest: null as number | null };
        const lst = siderealHours(when, loc.lon);
        const limit = nelm(bortle);
        let up = 0, seen = 0, catMax = -99;
        let faintest: number | null = null;
        for (const s of stars) {
            const aa = toAltAz(s.ra, s.dec, loc.lat, lst);
            if (aa.alt <= 0) continue;
            up++;
            if (s.mag > catMax) catMax = s.mag;
            if (s.mag < limit) { seen++; if (faintest === null || s.mag > faintest) faintest = s.mag; }
        }
        return { up, seen, catMax: catMax > -99 ? catMax : null, faintest };
    }, [stars, when, loc.lat, loc.lon, bortle]);

    /* The Hertzsprung–Russell points: temperature from the colour index of the
       catalogue star that carries the same name, absolute magnitude from the
       apparent magnitude and the measured distance. */
    const hrStars = React.useMemo(() => {
        if (!stars) return [] as { en: string; ar: string; t: number; m: number; bv: number }[];
        const out: { en: string; ar: string; t: number; m: number; bv: number }[] = [];
        for (const n of NAMED) {
            let near: Star | null = null;
            for (const s of stars) {
                const dra = Math.abs(((n[2] - s.ra + 540) % 360) - 180);
                if (dra < 0.25 && Math.abs(n[3] - s.dec) < 0.25) { near = s; break; }
            }
            if (!near) continue;
            const t = 4600 * (1 / (0.92 * near.bv + 1.7) + 1 / (0.92 * near.bv + 0.62));
            const m = near.mag - 5 * Math.log10(n[4] / 3.2616) + 5;
            if (!isFinite(t) || !isFinite(m)) continue;
            out.push({ en: n[0], ar: n[1], t, m, bv: near.bv });
        }
        return out;
    }, [stars]);

    /* Search by name in either language: stars from the named list, the Sun,
       Moon and planets, and the constellations by their own names. */
    const searchHits = React.useMemo(() => {
        const term = q.trim().toLowerCase();
        if (term.length < 2) return [] as { key: string; en: string; ar: string; az: number; alt: number; kind: string; desig?: string }[];
        const lst = siderealHours(when, loc.lon);
        const out: { key: string; en: string; ar: string; az: number; alt: number; kind: string; desig?: string }[] = [];
        for (const [en, ar, ra, dec, , desig] of NAMED) {
            if (!en.toLowerCase().includes(term) && !ar.includes(term) && !(desig || '').toLowerCase().includes(term)) continue;
            const aa = toAltAz(ra, dec, loc.lat, lst);
            out.push({ key: 'star:' + en, en, ar, az: aa.az, alt: aa.alt, kind: 'star', desig });
        }
        for (const b of bodies) {
            if (!b.nameEn.toLowerCase().includes(term) && !b.nameAr.includes(term)) continue;
            out.push({ key: b.key, en: b.nameEn, ar: b.nameAr, az: b.az, alt: b.alt, kind: 'body' });
        }
        for (const c of CONSTELLATIONS) {
            const nm = c[1], nmAr = c[2] || c[1];
            if (!nm.toLowerCase().includes(term) && !nmAr.includes(term)) continue;
            out.push({ key: 'con:' + nm, en: nm, ar: nmAr, az: NaN, alt: NaN, kind: 'constellation' });
        }
        return out.slice(0, 8);
    }, [q, when, loc.lat, loc.lon, bodies]);

    function jumpTo(hit: { en: string; az: number; alt: number; kind: string }) {
        setQ('');
        if (hit.kind === 'constellation' || Number.isNaN(hit.az)) return;
        view.current = { az: hit.az, alt: Math.max(-10, Math.min(85, hit.alt)) };
        setZoom(2.6);
        setTick(v => v + 1);
        window.setTimeout(() => {
            const o = objs.current.find(x => x.nameEn === hit.en);
            if (o) setSel(o);
        }, 140);
    }

    /* Move the view to a tour step's object, if that object is up right now. */
    function goStep(tour: Tour, i: number) {
        const step = tour.steps[i];
        setTourStep(i);
        const o = objs.current.find(x => x.nameEn === step.en) || objs.current.find(x => x.nameAr === step.ar);
        if (!o) return;
        view.current = { az: o.az, alt: Math.max(-10, Math.min(85, o.alt)) };
        setZoom(2.6);
        setTick(v => v + 1);
    }

    async function toggleAr() {
        if (arOn) { setArOn(false); setArMsg(''); arOff.current = { az: 0, alt: 0 }; return; }
        if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
            setArMsg(L('This browser does not report the phone tilt, so the sky stays in the normal view.', 'المتصفح ده مش بيبلّغ عن ميل الموبايل، فالسماء هتفضل في الوضع العادي.'));
            return;
        }
        const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
        if (typeof DOE.requestPermission === 'function') {
            let answer = '';
            try { answer = await DOE.requestPermission(); } catch { answer = 'error'; }
            if (answer !== 'granted') {
                setArMsg(answer === 'error'
                    ? L('The motion permission could not be requested, so the sky stays in the normal view.', 'مش قادر أطلب إذن الحركة، فالسماء هتفضل في الوضع العادي.')
                    : L('Motion permission was refused, so the sky stays in the normal view. Allow it in the browser settings, then press AR mode again.', 'إذن الحركة مرفوض، فالسماء هتفضل في الوضع العادي. اسمح بيه من إعدادات المتصفح وادوس الواقع المعزز تاني.'));
                return;
            }
        }
        arOff.current = { az: 0, alt: 0 };
        arSeen.current = 0;
        setArMsg(L('Point the phone at the sky and turn around. The direction comes from the device compass and is approximate; drag to correct it.', 'وجّه الموبايل ناحية السما ولف حواليك. الاتجاه جاي من بوصلة الجهاز وهو تقريبي — اسحب لو محتاج تظبطه.'));
        setArOn(true);
    }

    function locate() {
        if (!navigator.geolocation) { setErr(L('This browser does not give a location.', 'المتصفح ده مش بيدّي الموقع.')); return; }
        navigator.geolocation.getCurrentPosition(
            p => { setGeo({ lat: p.coords.latitude, lon: p.coords.longitude, label: L('My location', 'موقعي') }); setErr(''); },
            () => setErr(L('Could not read your location. Pick a city instead.', 'مش قادر أقرأ موقعك. اختار مدينة من القائمة.')),
            { timeout: 8000 },
        );
    }

    /* Tonight's list: rise, highest point and set for every body, the bright named stars and
       the deep-sky objects, for the place the map is showing. Heights are sampled every five
       minutes across the night and each crossing is bisected down to about a minute, so the
       table and the drawn sky are the same calculation. */
    React.useEffect(() => {
        let dead = false;
        (async () => {
            try {
                const A = await loadEngine();
                if (dead) return;
                const obs = new A.Observer(loc.lat, loc.lon, 20);
                const noon = new Date(when);
                noon.setHours(12, 0, 0, 0);
                const bodyOf = (n: string) => (A.Body as unknown as Record<string, number>)[n] as unknown as Parameters<typeof A.Equator>[0];
                const bodyAlt = (n: string) => (t: number) => {
                    const d = new Date(t);
                    const eq = A.Equator(bodyOf(n), d, obs, true, true);
                    return A.Horizon(d, obs, eq.ra, eq.dec, 'normal').altitude;
                };
                const starAlt = (ra: number, dec: number) => (t: number) => {
                    const lst = siderealHours(new Date(t), loc.lon);
                    return toAltAz(ra, dec, loc.lat, lst).alt;
                };
                const STEP = 5 * 60000;
                const cross = (f: (t: number) => number, a: number, b: number) => {
                    let lo = a, hi = b;
                    for (let i = 0; i < 12; i++) {
                        const mid = (lo + hi) / 2;
                        if (f(mid) >= 0) hi = mid; else lo = mid;
                    }
                    return (lo + hi) / 2;
                };
                const scan = (f: (t: number) => number, t0: number, t1: number) => {
                    let rise: number | null = null, set: number | null = null, peakAt = t0, peakAlt = f(t0), prev = peakAlt;
                    for (let t = t0 + STEP; t <= t1; t += STEP) {
                        const a = f(t);
                        if (prev < 0 && a >= 0 && rise === null) rise = cross(f, t - STEP, t);
                        if (prev >= 0 && a < 0 && set === null) set = cross(f, t - STEP, t);
                        if (a > peakAlt) { peakAlt = a; peakAt = t; }
                        prev = a;
                    }
                    return { rise, set, peakAt, peakAlt };
                };
                /* the night: from sunset after local noon to the sunrise that follows it */
                const sun = bodyAlt('Sun');
                const t0 = noon.getTime(), t1 = t0 + 24 * 3600e3;
                let sunset: number | null = null, sunrise: number | null = null, prev = sun(t0);
                for (let t = t0 + STEP; t <= t1; t += STEP) {
                    const a = sun(t);
                    if (sunset === null && prev > 0 && a <= 0) sunset = cross(sun, t - STEP, t);
                    else if (sunset !== null && sunrise === null && prev <= 0 && a > 0) sunrise = cross(sun, t - STEP, t);
                    prev = a;
                }
                const nightStart = sunset ?? (t0 + 18 * 3600e3);
                const nightEnd = sunrise ?? (nightStart + 10 * 3600e3);
                const rows: TonightRow[] = [];
                const tonightBodies: BodyName[] = ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
                for (const name of tonightBodies) {
                    const r = scan(bodyAlt(name), nightStart, nightEnd);
                    rows.push({ key: 'body:' + name, en: name, ar: BODY_AR[name], kind: 'body', mag: 0, ...r });
                }
                for (const n of NAMED) {
                    const r = scan(starAlt(n[2], n[3]), nightStart, nightEnd);
                    rows.push({ key: 'star:' + n[0], en: n[0], ar: n[1], desig: n[5], kind: 'star', mag: 0, ...r });
                }
                for (const d of DEEP) {
                    const r = scan(starAlt(d.ra, d.dec), nightStart, nightEnd);
                    rows.push({ key: 'deep:' + d.key, en: d.en, ar: d.ar, kind: 'deep', mag: d.mag, ...r });
                }
                if (!dead) setTonight({ rows, sunset, sunrise });
            } catch {
                if (!dead) setTonight(null);
            }
        })();
        return () => { dead = true; };
    }, [loc.lat, loc.lon, when]);

    function snap() {
        const c = cv.current;
        if (!c) return;
        try {
            const W = c.width, H = c.height;
            const bar = Math.round(Math.max(70, Math.min(110, H * 0.14)));
            const out = document.createElement('canvas');
            out.width = W;
            out.height = H + bar;
            const g = out.getContext('2d');
            if (!g) throw new Error('no canvas context');
            g.drawImage(c, 0, 0);
            g.fillStyle = '#0d1526';
            g.fillRect(0, H, W, bar);
            const pad = Math.round(W * 0.022) + 8;
            const big = Math.max(13, Math.round(bar * 0.23));
            const small = Math.max(11, Math.round(big * 0.74));
            const font = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
            const dateText = when.toLocaleString(ar ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            g.direction = ar ? 'rtl' : 'ltr';
            g.textBaseline = 'top';
            const y1 = H + Math.round(bar * 0.2);
            const y2 = y1 + Math.round(big * 1.5);
            g.textAlign = ar ? 'right' : 'left';
            const xl = ar ? W - pad : pad;
            g.fillStyle = '#eef3ff';
            g.font = `600 ${big}px ${font}`;
            g.fillText(ar ? 'خريطة السماء — AZU Science' : 'Sky map — AZU Science', xl, y1);
            g.fillStyle = '#a8bcdd';
            g.font = `${small}px ${font}`;
            g.fillText(`${loc.label} · ${Math.abs(loc.lat).toFixed(2)}°${loc.lat >= 0 ? 'N' : 'S'} ${Math.abs(loc.lon).toFixed(2)}°${loc.lon >= 0 ? 'E' : 'W'}`,
                xl, y2);
            g.textAlign = ar ? 'left' : 'right';
            const xr = ar ? pad : W - pad;
            g.fillStyle = '#eef3ff';
            g.font = `600 ${Math.round(big * 0.82)}px ${font}`;
            g.fillText(dateText, xr, y1);
            g.fillStyle = '#a8bcdd';
            g.font = `${small}px ${font}`;
            g.fillText(`${L('field of view', 'مجال الرؤية')} ${(100 / zoom).toFixed(0)}°`, xr, y2);
            const stamp = `${when.getFullYear()}${String(when.getMonth() + 1).padStart(2, '0')}${String(when.getDate()).padStart(2, '0')}-${String(when.getHours()).padStart(2, '0')}${String(when.getMinutes()).padStart(2, '0')}`;
            const a = document.createElement('a');
            a.href = out.toDataURL('image/png');
            a.download = `azu-sky-${stamp}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setSnapMsg(L('Snapshot saved as a PNG with the time, place and field of view on it.', 'اللقطة اتحفظت PNG ومعاها الوقت والمكان ومجال الرؤية.'));
        } catch {
            setSnapMsg(L('The snapshot could not be saved in this browser. Take a screenshot of the screen instead.', 'المتصفح ده مش قادر يحفظ اللقطة. خد لقطة شاشة بدالها.'));
        }
    }

    const fmt = (n: number, d = 1) => n.toLocaleString(ar ? 'ar-EG' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });

    return <section className={`azu-section azu-flow azu-sky${night ? ' azu-sky-night' : ''}`}>
        <Crumb items={[{ label: L('Home', 'الرئيسية'), to: '/' }, { label: L('Tools', 'الأدوات'), to: '/tools' }, { label: L('Sky', 'التلسكوب') }]} />
        <div className="azu-kicker">{L('Tools', 'الأدوات')}</div>
        <h1 className="azu-title">{L('Sky Telescope', 'التلسكوب')}</h1>
        <p className="azu-lead">
            <span className="azu-sky-lead-full">{L(
                'The real sky above you: stars from the Hipparcos catalogue, the Sun, the Moon with its phase, and the planets at their true places. Drag to look around, zoom in, and tap anything to read about it.',
                'السماء الحقيقية فوقك: نجوم من كتالوج هيبارخوس، والشمس، والقمر بطوره، والكواكب في مواضعها الحقيقية. اسحب لتنقل، وقرّب، ودوس على أي جسم تقرا عنه.',
            )}</span>
            <span className="azu-sky-lead-short">{L(
                'Drag, zoom, and tap anything to read about it.',
                'اسحب، وقرّب، ودوس على أي جسم تقرا عنه.',
            )}</span>
        </p>

        <div className="azu-sky-find">
            <input
                className="azu-input azu-sky-q"
                type="search"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={L('Search a star, a planet or a constellation', 'دوّر على نجم أو كوكب أو كوكبة')}
                aria-label={L('Search the sky', 'البحث في السماء')}
            />
            {searchHits.length > 0 && <ul className="azu-sky-hits" role="listbox" aria-label={L('Results', 'النتايج')}>
                {searchHits.map(h => <li key={h.key}>
                    <button type="button" className="azu-sky-hit" onClick={() => jumpTo(h)}>
                        <b>{ar ? h.ar : h.en}</b>
                        <span>{h.kind === 'constellation' ? L('constellation', 'كوكبة') : h.alt < 0 ? L('below the horizon now', 'تحت الأفق دلوقتي') : `${fmt(h.alt)}°`}</span>
                    </button>
                </li>)}
            </ul>}
            {q.trim().length >= 2 && searchHits.length === 0 && <p className="azu-sky-nohit">{L('Nothing by that name.', 'مفيش حاجة بالاسم ده.')}</p>}
        </div>

        {/* الشريط مقسّم لمجموعات بأسماء، عشان الطالب يلاقي اللي بيدوّر عليه بدل 11 زرار ورا بعض. */}
        <div className="azu-sky-bar">
            <div className="azu-sky-group">
                <span className="azu-sky-groupname">{L('The sky', 'السماء')}</span>
                <button type="button" className={`azu-btn${now ? ' azu-btn-primary' : ''}`} onClick={() => { setNow(true); setOffsetH(0); }}>
                    <Icon name="clock" size={15} /> {L('Sky now', 'السماء دلوقتي')}
                </button>
                <button type="button" className={`azu-btn${arOn ? ' azu-btn-primary' : ''}`} onClick={toggleAr} aria-pressed={arOn}>
                    <Icon name="camera" size={15} /> {arOn ? L('AR on', 'الواقع المعزز شغال') : L('AR mode', 'الواقع المعزز')}
                </button>
            </div>
            <div className="azu-sky-group">
                <span className="azu-sky-groupname">{L('View', 'العرض')}</span>
                <button type="button" className="azu-btn" onClick={() => setZoom(z => Math.min(14, z * 1.35))} aria-label={L('Zoom in', 'تكبير')}><Icon name="search" size={15} /></button>
                <button type="button" className="azu-btn" onClick={() => setZoom(z => Math.max(0.6, z / 1.35))} aria-label={L('Zoom out', 'تصغير')}><Icon name="zoomout" size={15} /></button>
                <button type="button" className={`azu-btn${labels ? ' azu-btn-primary' : ''}`} onClick={() => setLabels(v => !v)} aria-pressed={labels}>{labels ? L('Labels on', 'الأسماء ظاهرة') : L('Labels off', 'الأسماء مخفية')}</button>
                <button type="button" className={`azu-btn${night ? ' azu-btn-primary' : ''}`} onClick={() => setNight(v => !v)} aria-pressed={night}>
                    <Icon name="target" size={15} /> {night ? L('Night vision on', 'رؤية ليلية') : L('Night vision', 'الرؤية الليلية')}
                </button>
            </div>
            <div className="azu-sky-group">
                <span className="azu-sky-groupname">{L('Tools', 'أدوات')}</span>
                <button type="button" className={`azu-btn${tourId ? ' azu-btn-primary' : ''}`} onClick={() => setTourOpen(v => !v)} aria-expanded={tourOpen}>
                    <Icon name="books" size={15} /> {L('Tours', 'جولات')}
                </button>
                <button type="button" className={`azu-btn${measureOn ? ' azu-btn-primary' : ''}`} onClick={() => { setMeasureOn(v => !v); setMA(null); setMB(null); }} aria-pressed={measureOn}>
                    <Icon name="target" size={15} /> {measureOn ? L('Measuring', 'بيقيس') : L('Measure', 'قياس الزاوية')}
                </button>
                <button type="button" className={`azu-btn${play ? ' azu-btn-primary' : ''}`} onClick={() => setPlay(v => !v)} aria-pressed={play}>
                    <Icon name={play ? 'close' : 'clock'} size={15} /> {play ? L('Stop', 'وقّف') : L('Time-lapse', 'تسريع الوقت')}
                </button>
                <button type="button" className="azu-btn" onClick={snap}><Icon name="camera" size={15} /> {L('Save snapshot', 'لقطة السما')}</button>
            </div>
            <div className="azu-sky-group">
                <span className="azu-sky-groupname">{L('Place and time', 'المكان والوقت')}</span>
                <button type="button" className="azu-btn" onClick={locate}><Icon name="globe" size={15} /> {L('My location', 'موقعي')}</button>
                <select className="azu-input azu-sky-city" value={city} onChange={e => { setCity(Number(e.target.value)); setGeo(null); }} aria-label={L('City', 'المدينة')}>
                    {CITIES.map((c, i) => <option key={c.en} value={i}>{pickLang(c.en, c.ar)}</option>)}
                </select>
            </div>
        </div>

        {snapMsg && <p className="azu-sky-note" role="status">{snapMsg}</p>}

        {tourOpen && <div className="azu-sky-tours" role="group" aria-label={L('Guided tours', 'جولات مُرشدة')}>
            {TOURS.map(t => <button key={t.id} type="button" className={`azu-btn${tourId === t.id ? ' azu-btn-primary' : ''}`} onClick={() => { setTourId(t.id); setTourOpen(false); goStep(t, 0); }}>
                {ar ? t.ar : t.en}
            </button>)}
        </div>}

        {(() => {
            const t = TOURS.find(x => x.id === tourId);
            if (!t) return null;
            const step = t.steps[tourStep];
            const up = objs.current.some(x => x.nameEn === step.en || x.nameAr === step.ar);
            return <div className="azu-sky-tour-card" role="status">
                <div className="azu-sky-tour-head">
                    <b>{ar ? step.ar : step.en}</b>
                    <span className="azu-tag" dir="ltr">{`${tourStep + 1} / ${t.steps.length}`}</span>
                </div>
                <p>{ar ? step.noteAr : step.noteEn}</p>
                {!up && <p className="azu-sky-tour-down">{L('This one is below the horizon right now — change the time or the city to see it.', 'ده تحت الأفق دلوقتي — غيّر الوقت أو المدينة عشان تشوفه.')}</p>}
                <div className="azu-sky-tour-actions">
                    <button type="button" className="azu-btn azu-btn-outline" disabled={tourStep === 0} onClick={() => goStep(t, tourStep - 1)}>{L('Previous', 'السابق')}</button>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={tourStep >= t.steps.length - 1} onClick={() => goStep(t, tourStep + 1)}>{L('Next', 'التالي')}</button>
                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => setTourId(null)}>{L('End tour', 'إنهاء الجولة')}</button>
                </div>
            </div>;
        })()}

        {arMsg && <p className="azu-sky-ar-note" role="status">{arMsg}</p>}

        <div className="azu-sky-time">
            <span>{L('Time', 'الوقت')}: <b dir="ltr">{when.toLocaleString(ar ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}</b></span>
            <input type="range" min={-12} max={12} step={0.5} value={offsetH} onChange={e => { setOffsetH(Number(e.target.value)); setNow(false); }} aria-label={L('Shift the time', 'غيّر الوقت')} />
            <span>{offsetH === 0 ? L('now', 'الآن') : `${offsetH > 0 ? '+' : ''}${fmt(offsetH)} ${L('h', 'س')}`}</span>
        </div>

        <div className="azu-sky-wrap" ref={wrap}>
            <canvas
                ref={cv}
                className="azu-sky-canvas"
                onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId); }}
                onPointerMove={move}
                onPointerUp={e => { const moved = drag.current; drag.current = null; if (moved && Math.hypot(e.clientX - moved.x, e.clientY - moved.y) < 6) pick(e); }}
                onPointerCancel={() => { drag.current = null; }}
                onWheel={wheel}
                role="img"
                aria-label={L('Sky map', 'خريطة السماء')}
            />
            {arOn && <div className="azu-sky-ar-badge">{L('AR', 'واقع معزز')}</div>}
            {!ready && !err && <div className="azu-sky-loading">{L('Loading the sky…', 'بتحميل السماء…')}</div>}
            {err && <div className="azu-admin-err azu-sky-err">{err}</div>}
        </div>

        {measureOn && <div className="azu-sky-measure" role="status">
            {!mA && <p>{L('Tap the first object, then the second, and the angle between them appears.', 'دوس على أول جسم وبعده التاني، والزاوية بينهم هتظهر.')}</p>}
            {mA && !mB && <p>{L(`First: ${ar ? mA.nameAr : mA.nameEn}. Now tap the second object.`, `الأول: ${ar ? mA.nameAr : mA.nameEn}. دوس على الجسم التاني.`)}</p>}
            {mA && mB && <p>
                <b>{ar ? mA.nameAr : mA.nameEn}</b> <span aria-hidden="true">↔</span> <b>{ar ? mB.nameAr : mB.nameEn}</b>
                {': '}
                <b dir="ltr">{separation(mA, mB).toFixed(2)}°</b>
                {separation(mA, mB) < 1 && <span dir="ltr"> ({(separation(mA, mB) * 60).toFixed(1)}′)</span>}
            </p>}
            {(mA || mB) && <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setMA(null); setMB(null); }}>{L('Clear', 'مسح')}</button>}
        </div>}

        {sel && sel.mag !== null && <div className="azu-sky-mag" role="group" aria-label={L('Brightness scale', 'مقياس السطوع')}>
            <div className="azu-sky-mag-head">
                <b>{L('Brightness', 'السطوع')}</b>
                <span>{L('Apparent magnitude', 'القدر الظاهري')}: <b dir="ltr">{fmt(sel.mag, 2)}</b></span>
            </div>
            <div className="azu-sky-mag-bar" aria-hidden="true">
                <span className="azu-sky-mag-mark" style={{ left: `${((Math.max(-27, Math.min(7, sel.mag)) + 27) / 34) * 100}%` }} />
            </div>
            <div className="azu-sky-mag-ends">
                <span>{L('fainter +6 (the eye limit)', 'أخفت +٦ (حد العين)')}</span>
                <span>{L('brighter −27 (the Sun)', 'أسطع −٢٧ (الشمس)')}</span>
            </div>
        </div>}

        {/* البانلات تحت السما كانت بتتكوم ورا بعض؛ بقت قسم واحد بعنوان وشبكة عمودين. */}
        <section className="azu-sky-panels" aria-label={L('More about the sky tonight', 'حاجات تانية عن سما الليلة')}>
            <h2 className="azu-sky-panels-title">{L('More about the sky tonight', 'حاجات تانية عن سما الليلة')}</h2>
        {sunPath && <div className="azu-sky-sun">
            <b>{L('Your latitude from the Sun', 'خط عرضك من مسار الشمس')}</b>
            <ul>
                <li>{L('Highest the Sun gets today', 'أقصى ارتفاع للشمس النهاردة')}: <b dir="ltr">{fmt(sunPath.maxAlt)}°</b> {L('at', 'الساعة')} <b dir="ltr">{new Date(sunPath.at).toLocaleTimeString(ar ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</b></li>
                <li>{L('Sun declination then', 'ميل الشمس ساعتها')}: <b dir="ltr">{fmt(sunPath.dec, 2)}°</b></li>
                <li>{L('Latitude that gives', 'خط العرض اللي بيطلع منها')}: <b dir="ltr">{fmt(sunPath.lat, 2)}°</b> {L('and your city is at', 'ومدينتك على')} <b dir="ltr">{fmt(loc.lat, 2)}°</b></li>
            </ul>
            <p className="azu-sky-ecl-note">{L('At local noon the Sun stands 90° − |latitude − declination| above the horizon, so its height alone gives the latitude. The two numbers above should match; a gap of about 0.02° is the air bending the light.', 'وقت الظهر الشمس بتبقى على ارتفاع ٩٠° − |خط العرض − الميل|، فالارتفاع لوحده بيدّي خط العرض. الرقمين فوق المفروض يتطابقوا، والفرق اللي حوالي ٠٫٠٢° سببه انكسار الضوء في الهوا.')}</p>
        </div>}

        {hrStars.length > 0 && <div className="azu-sky-hr-card">
            <b>{L('Hertzsprung–Russell diagram', 'مخطط هرتزبرونغ-راسل')}</b>
            <HRDiagram stars={hrStars} ar={ar} />
        </div>}

        <div className="azu-sky-lp-card">
            <LightPollution cls={bortle} setCls={setBortle} up={lp.up} seen={lp.seen} catMax={lp.catMax} faintest={lp.faintest} ar={ar} />
        </div>

        <div className="azu-sky-size-card">
            <SizeComparison ar={ar} />
        </div>

        {tonight && <div className="azu-sky-tonight-card">
            <Tonight rows={tonight.rows} ar={ar} sunset={tonight.sunset} sunrise={tonight.sunrise} place={loc.label} />
        </div>}

        <div className="azu-sky-ep-card">
            <Eyepiece ar={ar} />
        </div>

        <div className="azu-sky-quiz-card">
            <Quiz ar={ar} />
        </div>

        {ecl && <div className="azu-sky-ecl">
            <b>{L('Next eclipses', 'الكسوف والخسوف الجايين')}</b>
            <ul>
                {ecl.solar && <li>{L('Solar', 'كسوف شمسي')}: <b dir="ltr">{new Date(ecl.solar.t).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}</b> <span className="azu-tag">{eclipseKind(ecl.solar.kind, ar)}</span></li>}
                {ecl.lunar && <li>{L('Lunar', 'خسوف قمري')}: <b dir="ltr">{new Date(ecl.lunar.t).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}</b> <span className="azu-tag">{eclipseKind(ecl.lunar.kind, ar)}</span></li>}
            </ul>
            <p className="azu-sky-ecl-note">{L('These are worldwide dates. Whether you can see it from your own city needs a local check.', 'التواريخ دي عالمية. إنك تشوفه من مدينتك محتاج حساب محلي.')}</p>
        </div>}

        </section>

        <div className="azu-sky-info" role="status">
            {sel ? <>
                <div className="azu-sky-info-head">
                    <span className="azu-sky-dot" style={{ background: sel.color }} />
                    <b>{ar ? sel.nameAr : sel.nameEn}</b>
                    <span className="azu-tag">{sel.kind === 'star' ? L('Star', 'نجم') : sel.kind === 'deep' ? L('Deep sky', 'جسم عميق') : L('Solar system', 'مجموعة شمسية')}</span>
                </div>
                {(() => {
                    const ph = sel.photo ? PHOTOS[sel.photo] : null;
                    if (!ph) return null;
                    const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
                    return <figure className="azu-sky-photo">
                        <img src={base.replace(/\/?$/, '/') + ph.src} alt={ar ? ph.captionAr : ph.captionEn} loading="lazy" decoding="async" width={900} height={600} />
                        <figcaption>
                            <span>{ar ? ph.captionAr : ph.captionEn}</span>
                            <span className="azu-sky-photo-credit">
                                {L('Photo', 'الصورة')}: {ph.credit} · <a href={ph.licenceUrl || ph.page} target="_blank" rel="noopener noreferrer">{ph.licence}</a> · <a href={ph.page} target="_blank" rel="noopener noreferrer">{L('source', 'المصدر')}</a>
                            </span>
                        </figcaption>
                    </figure>;
                })()}
                <dl>
                    {sel.mag !== null && <><dt>{L('Apparent magnitude', 'القدر الظاهري')}</dt><dd dir="ltr">{fmt(sel.mag, 2)}</dd></>}
                    {sel.desig && <><dt>{L('Designation', 'التسمية')}</dt><dd dir="ltr">{sel.desig}</dd></>}
                    {sel.distLy && <><dt>{L('Distance', 'المسافة')}</dt><dd dir="ltr">{fmt(sel.distLy)} {L('light years', 'سنة ضوئية')}</dd></>}
                    {sel.distKm && <><dt>{L('Distance from Earth', 'المسافة من الأرض')}</dt><dd dir="ltr">{fmt(sel.distKm / 1e6, 2)} {L('million km', 'مليون كم')}</dd></>}
                    {sel.diamKm && <><dt>{L('Diameter', 'القطر')}</dt><dd dir="ltr">{fmt(sel.diamKm)} {L('km', 'كم')}</dd></>}
                    {sel.phase !== undefined && <><dt>{L('Illuminated', 'نسبة الإضاءة')}</dt><dd dir="ltr">{fmt(sel.phase * 100, 0)}%</dd></>}
                    <dt>{L('Altitude', 'الارتفاع')}</dt><dd dir="ltr">{fmt(sel.alt)}°</dd>
                    <dt>{L('Azimuth', 'السمت')}</dt><dd dir="ltr">{fmt(sel.az)}°</dd>
                </dl>
            </> : <p className="azu-sky-hint">{L('Tap a star or a planet to read its data.', 'دوس على نجم أو كوكب تشوف بياناته.')}</p>}
        </div>

        <p className="azu-sky-note">{L(
            `Observer: ${loc.label} (${fmt(loc.lat, 2)}°, ${fmt(loc.lon, 2)}°) · stars from the Hipparcos catalogue (d3-celestial, BSD-3) · positions computed in your browser with the astronomy-engine library (MIT, VSOP87), checked against JPL Horizons.`,
            `موقع الرصد: ${loc.label} (${fmt(loc.lat, 2)}°، ${fmt(loc.lon, 2)}°) · النجوم من كتالوج هيبارخوس (d3-celestial، BSD-3) · المواضع بتتحسب في متصفحك بمكتبة astronomy-engine (MIT، VSOP87) ومقارنة بـJPL Horizons.`,
        )}</p>

    </section>;
}

/* Greenwich-ish sidereal time in hours for a date and longitude. */
function siderealHours(d: Date, lon: number): number {
    const jd = d.getTime() / 86400000 + 2440587.5;
    const t = (jd - 2451545) / 36525;
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t - (t * t * t) / 38710000;
    return (((gmst + lon) / 15) % 24 + 24) % 24;
}

/* Moon disc with the true phase: bright limb on the sunward side, terminator as a half ellipse. */
function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, phaseAngleDeg: number) {
    const f = (1 + Math.cos(phaseAngleDeg * D2R)) / 2; /* illuminated fraction */
    const rx = Math.max(0.01, r * Math.abs(2 * f - 1));
    const waxing = phaseAngleDeg < 180;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#1b1f26'; ctx.fill();
    /* the half of the disc that is always lit: the limb facing the Sun */
    ctx.beginPath();
    if (waxing) ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
    else ctx.arc(x, y, r, Math.PI / 2, -Math.PI / 2, false);
    ctx.fillStyle = '#e8e6dd'; ctx.fill();
    /* the terminator: a half ellipse that adds the gibbous part or eats the crescent */
    ctx.beginPath();
    if (waxing) ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
    else ctx.ellipse(x, y, rx, r, 0, -Math.PI / 2, Math.PI / 2, true);
    ctx.fillStyle = f > 0.5 ? '#e8e6dd' : '#1b1f26';
    ctx.fill();
    ctx.restore();
}
