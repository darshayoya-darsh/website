import React from 'react';
import { readLang } from '../i18n';
import { pickLang } from '../labels';
import { SampleSuggest } from './SampleSuggest';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import { Link } from '@app/router';
import './microscope.css';
import { CURRENT_NAMES } from './formerNames';

/** The credit link has to name the site it actually opens. */
function sourceLabel(url: string) {
    const u = (url || '').toLowerCase();
    if (u.includes('phil.cdc.gov')) return pickLang('source on CDC PHIL', 'المصدر على CDC PHIL');
    if (u.includes('flickr.com')) return pickLang('source on Flickr', 'المصدر على فليكر');
    if (u.includes('commons.wikimedia.org')) return pickLang('source on Wikimedia Commons', 'المصدر على ويكيميديا كومنز');
    if (u.includes('bioslides') || u.includes('biolucida')) return pickLang('source page', 'صفحة المصدر');
    return pickLang('source', 'المصدر');
}

/** The PHIL number inside a record URL, or '' when the source is not PHIL. */
function philId(url: string) {
    const m = /[?&]pid=(\d+)/.exec(url || '');
    return m ? m[1] : '';
}

/* ================= slide data ================= */

type Hotspot = { x: number; y: number; en: string; ar: string; noteEn: string; noteAr: string };
type Credit = { title: string; author: string; licence: string; licenceUrl: string; page: string };
type Slide = {
    id: string;
    course?: string;
    file: string;
    w: number;
    h: number;
    titleEn: string;
    titleAr: string;
    stainEn?: string;
    stainAr?: string;
    credit: Credit;
    spots?: Hotspot[];
};
type Meta = { id: string; course: string; titleEn: string; titleAr: string; stainEn: string; stainAr: string; hasSpots: boolean };
type CourseRow = { id: string; en: string; ar: string; count: number; file: string };
type Index = { version: number; total: number; courses: CourseRow[]; slides: Meta[] };

/** A fungus slide is one whose title names a fungal genus or a fungal structure. "Spores"
    alone is not enough, because bacteria and ferns form spores too; every genus below is one a
    mycology course actually teaches. */
const FUNGUS = /\b(Aspergillus|Aspergilloma|Aspergillosis|Penicillium|Talaromyces|Mucor|Rhizomucor|Rhizopus|Absidia|Cunninghamella|Candida|Cryptococcus|Histoplasma|Blastomyces|Paracoccidioides|Coccidioides|Sporothrix|Sporotrichum|Trichophyton|Microsporum|Epidermophyton|Nannizzia|Paraphyton|Arthroderma|Malassezia|Trichosporon|Cutaneotrichosporon|Saprochaete|Magnusiomyces|Blastoschizomyces|Fusarium|Alternaria|Cladosporium|Cladophialophora|Phialophora|Exophiala|Acremonium|Paecilomyces|Scopulariopsis|Nigrospora|Curvularia|Bipolaris|Drechslera|Syncephalastrum|Rhinosporidium|Pneumocystis|Saccharomyces|Schizosaccharomyces|Aureobasidium|Pseudallescheria|Scedosporium|Madurella|Falciformispora|Leptosphaeria|Arachniotus|Gymnascella|Emmonsia|Tritirachium|Oidium|Geotrichum|Trichothecium|Chaetomium|dermatophyte|fungal|fungus|fungi|mould|mold|mycelium|hyphae|hypha|conidia|conidiophore|sporangium|sporangiophore|ascospore|basidiospore|cleistothecium|yeast)\b/i;
function isFungus(m: { titleEn: string; titleAr: string }) {
    return FUNGUS.test(m.titleEn || '');
}



/* The library is split by course: public/slides/index.json holds only what the list, the search
   and the counter need, and each course's full records (credit, markers, size) load on demand.
   That keeps the page light whether the library has a hundred slides or a few thousand. */
const BASE = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/';
const INDEX_URL = `${BASE}slides/index.json`;
/* The six objectives a real light microscope has. `z` is how far the photo is blown up relative
   to the fitted view; a slide can only carry the objectives its own pixel count supports. */
const OBJECTIVES = [
    { n: 1.25, z: 0.85, oil: false },
    { n: 2, z: 1, oil: false },
    { n: 4, z: 1.35, oil: false },
    { n: 10, z: 2, oil: false },
    { n: 20, z: 3, oil: false },
    { n: 40, z: 4.5, oil: false },
    { n: 50, z: 5.2, oil: true },
    { n: 60, z: 5.6, oil: false },
    { n: 90, z: 5.9, oil: true },
    { n: 100, z: 6, oil: true },
];

/* Marker positions arrive as percentages (0-100); older data used fractions (0-1). */
function normalise(sl: Slide): Slide {
    return {
        ...sl,
        spots: (sl.spots || []).map(sp => ({
            ...sp,
            x: sp.x > 1.5 ? sp.x / 100 : sp.x,
            y: sp.y > 1.5 ? sp.y / 100 : sp.y,
        })),
    };
}

/* The title may already carry the stain (we add it there when two slides share a name),
   so the row's second line must not say it again. */
const bare = (t: string) => String(t || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '');

export function MicroscopeTool() {
    const ar = readLang() === 'ar';
    const L = (en: string, arabic: string) => pickLang(en, arabic);

    const [index, setIndex] = React.useState<Index | null>(null);
    const [listErr, setListErr] = React.useState('');
    const [course, setCourse] = React.useState('all');
    /* Favourites live in this browser only, so a visitor's own list never leaves their device. */
    const [favs, setFavs] = React.useState<string[]>(() => {
        try {
            const raw = window.localStorage.getItem('azu-mic-favs');
            return raw ? (JSON.parse(raw) as string[]) : [];
        } catch { return []; }
    });
    React.useEffect(() => {
        try { window.localStorage.setItem('azu-mic-favs', JSON.stringify(favs)); } catch { /* private mode */ }
    }, [favs]);
    const [query, setQuery] = React.useState('');
    const [pickedId, setPickedId] = React.useState<string | null>(null);
    const [slide, setSlide] = React.useState<Slide | null>(null);
    const [slideErr, setSlideErr] = React.useState('');
    /* «مش لاقي عينتك؟ اقترحها» — فورم بيبعت الاقتراح للمراجعة. */
    const [suggest, setSuggest] = React.useState(false);

    const [obj, setObj] = React.useState(10);
    const [focus, setFocus] = React.useState(45); /* 50 = sharp */
    const [pan, setPan] = React.useState({ x: 0, y: 0 });
    /* The viewer fills its frame by default, cropping the overflow the way an eyepiece does;
       one press shows the whole photo again, so nothing is ever out of reach. */
    const [fill, setFill] = React.useState(true);
    const [spot, setSpot] = React.useState<Hotspot | null>(null);
    const [loaded, setLoaded] = React.useState(false);
    const [box, setBox] = React.useState({ w: 0, h: 0 });
    const [vp, setVp] = React.useState({ w: typeof window === 'undefined' ? 1200 : window.innerWidth, h: typeof window === 'undefined' ? 800 : window.innerHeight });
    const [listBox, setListBox] = React.useState({ w: 0, h: 196, top: 0 });
    const drag = React.useRef<{ x: number; y: number } | null>(null);
    const stage = React.useRef<HTMLDivElement>(null);
    const listEl = React.useRef<HTMLDivElement>(null);
    const courseCache = React.useRef<Map<string, Slide[]>>(new Map());

    React.useEffect(() => {
        let alive = true;
        fetch(INDEX_URL, { cache: 'no-cache' })
            .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
            .then((data: Index) => {
                if (!alive) return;
                const slides = (data.slides || []).map(m => ({ ...m, hasSpots: !!m.hasSpots }));
                setIndex({ version: data.version || 2, total: data.total || slides.length, courses: data.courses || [], slides });
                setPickedId(slides[0]?.id ?? null);
                if (!slides.length) setListErr(L('There are no slides in the list yet.', 'مفيش شرائح في القائمة لسه.'));
            })
            .catch(() => { if (alive) setListErr(L('The slide list could not be loaded. Check your connection and reload the page.', 'مش قادر أحمّل قائمة الشرائح. اتأكد من النت وحدّث الصفحة.')); });
        return () => { alive = false; };
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, []);

    const all = index?.slides || [];
    const q = query.trim().toLowerCase();
    const fungiCount = React.useMemo(() => all.filter(isFungus).length, [all]);
    const shown = all.filter(m => {
        if (course === 'fav') { if (!favs.includes(m.id)) return false; }
        else if (course === 'fungi') { if (!isFungus(m)) return false; }
        else if (course !== 'all' && m.course !== course) return false;
        if (!q) return true;
        return `${m.titleEn} ${m.titleAr} ${m.stainEn} ${m.stainAr}`.toLowerCase().includes(q);
    });
    const picked = shown.find(m => m.id === pickedId) || shown[0] || null;
    const usedCourses = (index?.courses || []).filter(c => all.some(m => m.course === c.id));

    /* The chosen slide's course file is fetched once, then kept in memory. */
    React.useEffect(() => {
        if (!picked) { setSlide(null); return; }
        let alive = true;
        const want = picked.id;
        const cached = courseCache.current.get(picked.course);
        if (cached) { setSlide(cached.find(x => x.id === want) || null); setSlideErr(''); return; }
        setSlide(null);
        setSlideErr('');
        fetch(`${BASE}slides/course-${picked.course}.json`, { cache: 'no-cache' })
            .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
            .then((data: { slides?: Slide[] }) => {
                const list = (data.slides || []).map(normalise);
                courseCache.current.set(picked.course, list);
                if (!alive) return;
                const found = list.find(x => x.id === want) || null;
                setSlide(found);
                if (!found) setSlideErr(L('This slide is not in the copy on your device. Reload the page to get the latest list.', 'الشريحة دي مش في النسخة اللي على جهازك. حدّث الصفحة عشان تجيب أحدث قائمة.'));
            })
            .catch(() => { if (alive) setSlideErr(L('This slide could not be loaded. Check your connection and try again.', 'مش قادر أحمّل الشريحة دي. اتأكد من النت وجرّب تاني.')); });
        return () => { alive = false; };
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, [picked?.id, picked?.course]);

    React.useEffect(() => { setPan({ x: 0, y: 0 }); setSpot(null); setLoaded(false); setFocus(45); }, [slide?.id]);

    React.useEffect(() => {
        const read = () => setVp({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener('resize', read);
        window.addEventListener('orientationchange', read);
        return () => { window.removeEventListener('resize', read); window.removeEventListener('orientationchange', read); };
    }, []);

    React.useEffect(() => {
        const el = stage.current;
        if (!el) return;
        const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
        read();
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [slide?.id]);

    React.useEffect(() => {
        const el = listEl.current;
        if (!el) return;
        const read = () => setListBox(b => ({ ...b, w: el.clientWidth, h: el.clientHeight }));
        read();
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [shown.length > 0]);

    /* The photo is fitted inside the stage (never cropped) and never blown up past its own
       resolution, so every marker stays on screen and no slide turns into big soft pixels. */
    const fits = React.useMemo(() => {
        if (!slide || !box.w || !box.h) return { fit: { w: 0, h: 0 }, fill: { w: 0, h: 0 } };
        const fitR = Math.min(box.w / slide.w, box.h / slide.h, 1);
        const fillR = Math.max(box.w / slide.w, box.h / slide.h);
        return {
            fit: { w: Math.round(slide.w * fitR), h: Math.round(slide.h * fitR) },
            fill: { w: Math.round(slide.w * fillR), h: Math.round(slide.h * fillR) },
        };
    }, [slide, box]);
    const fit = fill ? fits.fill : fits.fit;

    /* On a phone the stage takes the photo's own proportions instead of a tall fixed box, so a
       wide slide fills the width with next to no black above and below it. Tall photos get a
       ceiling so the controls and the caption stay reachable. */
    const narrow = vp.w <= 480;
    const stageH = React.useMemo(() => {
        if (!narrow || !slide || !box.w) return undefined;
        const ceiling = Math.round(Math.min(560, Math.max(300, vp.h * 0.6)));
        const want = (box.w * slide.h) / slide.w;
        /* A panorama thinner than the controls would look broken, so give it a little room,
           but never more than 120 px and never more than the photo needs by 24 px. */
        const floor = Math.min(120, want + 24);
        return Math.round(Math.min(ceiling, Math.max(want, floor)));
    }, [narrow, slide, box.w, vp.h]);

    const wanted = (OBJECTIVES.find(o => o.n === obj) || OBJECTIVES[3]).z;
    /* Native pixels are the ceiling: a 700 px wide photo on a 310 px stage stops at 2.2×.
       The ceiling depends on how wide the photo is drawn, so it is measured here rather than
       baked into the data: on a phone the same photo is drawn smaller and carries more lenses. */
    /* The owner's rule: a lens is usable while blowing the photo up to four times its own pixels
       is still acceptable. Beyond that the lens is shown, but marked as out of reach. */
    const zoomCap = fits.fit.w ? Math.max(1, Math.min(6, slide ? (4 * slide.w) / fits.fit.w : 6)) : 6;
    const zoom = Math.min(wanted, zoomCap);
    const zoomCapped = wanted > zoomCap + 0.01;
    const lenses = OBJECTIVES.map(o => ({ ...o, ok: o.z <= zoomCap + 0.01 }));
    /* A wide photo can be sharp and still have a short side, so judge the long side. */
    const lowRes = !!slide && Math.max(slide.w, slide.h) < 700;
    const currentName = slide ? (CURRENT_NAMES[philId(slide.credit.page)] || '') : '';
    const blur = Math.abs(focus - 50) / 12; /* 0 when sharp */
    const sharp = blur < 0.35;

    const maxPan = {
        x: Math.max(0, (fit.w * zoom - box.w) / 2),
        y: Math.max(0, (fit.h * zoom - box.h) / 2),
    };

    const canPan = maxPan.x > 0 || maxPan.y > 0;

    function onDown(e: React.PointerEvent) {
        if (!canPan) return;
        drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
    function onMove(e: React.PointerEvent) {
        if (!drag.current) return;
        setPan({
            x: Math.max(-maxPan.x, Math.min(maxPan.x, e.clientX - drag.current.x)),
            y: Math.max(-maxPan.y, Math.min(maxPan.y, e.clientY - drag.current.y)),
        });
    }

    /* الصور اللي ليها نفس العنوان في نفس الكورس بتظهر في صف واحد: دي صور مختلفة لنفس النسيج
       من نفس المصدر، وكانت بتظهر كأنها مكررة بعلامة «نسخة ٢» و«نسخة ٣». مفيش شريحة بتتشال:
       الطالب بيتنقل بين صور المجموعة من جوّه العارض. */
    const cleanTitle = (t: string) => (t || '')
        .replace(/\s*\((?:نسخة|copy)\s*[^)]*\)\s*$/i, '')
        .replace(/\s*\(\d+\)\s*$/, '')
        .trim();
    const groups: { rep: Meta; members: Meta[]; titleEn: string; titleAr: string }[] = [];
    const groupOf = new Map<string, Meta[]>();
    for (const m of shown) {
        const key = `${m.course}|${cleanTitle(m.titleEn)}`;
        const hit = groupOf.get(key);
        if (hit) {
            hit.push(m);
            const g = groups.find(x => x.members === hit);
            if (g) g.members.push(m);
        } else {
            const arr = [m];
            groupOf.set(key, arr);
            groups.push({ rep: m, members: arr, titleEn: cleanTitle(m.titleEn), titleAr: cleanTitle(m.titleAr) });
        }
    }
    const myGroup = picked ? (groupOf.get(`${picked.course}|${cleanTitle(picked.titleEn)}`) || []) : [];
    const myIndex = myGroup.findIndex(m => m.id === picked?.id);

    /* Virtualised list: only the rows on screen are in the DOM, so a few thousand slides cost the same. */
    const ROW_H = 56;
    const MIN_COL = 210;
    const cols = Math.max(1, Math.floor((listBox.w || 320) / MIN_COL));
    const rowCount = Math.ceil(groups.length / cols);
    const firstRow = Math.max(0, Math.floor(listBox.top / ROW_H) - 1);
    const lastRow = Math.min(rowCount, firstRow + Math.ceil((listBox.h || 196) / ROW_H) + 2);
    const visible = groups.slice(firstRow * cols, lastRow * cols);

    return <section className="azu-section azu-flow azu-mic">
        <Crumb items={[{ label: L('Home', 'الرئيسية'), to: '/' }, { label: L('Tools', 'الأدوات'), to: '/tools' }, { label: L('Microscope', 'الميكروسكوب') }]} />
        <div className="azu-kicker">{L('Tools', 'الأدوات')}</div>
        <h1 className="azu-title">{L('Virtual Microscope', 'الميكروسكوب الافتراضي')}</h1>
        <p className="azu-lead">{L(
            'Real slides under a real lens: pick a slide by course or search for it, change the objective, bring the image into focus by hand, and tap any part to read its name.',
            'شرائح حقيقية تحت عدسة حقيقية: اختار شريحة بالكورس أو دوّر عليها، غيّر العدسة، اضبط البؤرة بإيدك، ودوس على أي جزء تعرف اسمه.',
        )}</p>

        <div className="azu-mic-haemo" dir="auto">
            <Icon name="slide" size={20} />
            <span>{L('Counting blood cells in the lab? Open the Neubauer counting grid: tap each cell inside the five squares and the platform works out the concentration.',
                'بتعدّ خلايا دم في المعمل؟ افتح شبكة العدّ نيو باور: دوس على كل خلية جوه المربعات الخمسة والمنصة بتحسب التركيز.')}</span>
            <Link to="/tools/blood-count" className="azu-btn azu-btn-primary">{L('Open the count', 'افتح العدّ')}</Link>
        </div>

        <div className="azu-mic-picker">
            <div className="azu-mic-search">
                <Icon name="search" size={15} />
                <input
                    type="search"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={L('Search a slide, a stain or a tissue', 'دوّر على شريحة أو صبغة أو نسيج')}
                    aria-label={L('Search the slides', 'البحث في الشرائح')}
                />
            </div>
            <div className="azu-mic-courses">
                <button type="button" className={`azu-btn azu-mic-course${course === 'all' ? ' on' : ''}`} onClick={() => setCourse('all')}>
                    {L(`All (${all.length})`, `الكل (${all.length})`)}
                </button>
                <button type="button" className={`azu-btn azu-mic-course${course === 'fav' ? ' on' : ''}`} onClick={() => setCourse('fav')}>
                    {L(`Favourites (${favs.length})`, `المفضلة (${favs.length})`)}
                </button>
                <button type="button" className={`azu-btn azu-mic-course${course === 'fungi' ? ' on' : ''}`} onClick={() => setCourse('fungi')}>
                    {L(`Fungi (${fungiCount})`, `الفطريات (${fungiCount})`)}
                </button>
                {usedCourses.map(c => <button
                    key={c.id}
                    type="button"
                    className={`azu-btn azu-mic-course${course === c.id ? ' on' : ''}`}
                    onClick={() => setCourse(c.id)}
                >{L(`${c.en} (${c.count})`, `${c.ar} (${c.count})`)}</button>)}
            </div>
            <button type="button" className="azu-btn azu-btn-outline azu-mic-suggest" onClick={() => setSuggest(true)}>
                {L('Cannot find your sample? Suggest it', 'مش لاقي عينتك؟ اقترحها')}
            </button>
        </div>
        {suggest && <SampleSuggest onClose={() => setSuggest(false)} />}

        {listErr && <p className="azu-admin-err" role="alert">{listErr}</p>}

        {all.length > 0 && <div className="azu-mic-list-wrap">
            <div className="azu-mic-count">{groups.length < shown.length
                ? L(`${groups.length} of ${all.length} entries (${shown.length} slides)`, `${groups.length} من ${all.length} مدخل (${shown.length} شريحة)`)
                : L(`${shown.length} of ${all.length} slides`, `${shown.length} من ${all.length} شريحة`)}</div>
            <div
                className="azu-mic-list"
                role="list"
                ref={listEl}
                onScroll={e => setListBox(b => ({ ...b, top: (e.target as HTMLDivElement).scrollTop }))}
            >
                <div className="azu-mic-spacer" style={{ height: rowCount * ROW_H }}>
                    {visible.map((g, i) => {
                        const m = g.rep;
                        const pos = firstRow * cols + i;
                        const row = Math.floor(pos / cols);
                        const col = pos % cols;
                        const inside = g.members.some(x => x.id === picked?.id);
                        return <button
                            key={`${m.course}-${g.titleEn}`}
                            type="button"
                            role="listitem"
                            className={`azu-mic-item${inside ? ' on' : ''}`}
                            style={{ top: row * ROW_H, insetInlineStart: `${(col * 100) / cols}%`, width: `calc(${100 / cols}% - 6px)`, height: ROW_H - 8 }}
                            onClick={() => setPickedId(inside && picked ? picked.id : m.id)}
                        >
                            <b>{L(g.titleEn, g.titleAr)}</b>
                            {(() => {
                                const stain = L(m.stainEn || '', m.stainAr || '');
                                const title = bare(L(g.titleEn, g.titleAr));
                                const repeat = stain && (title.includes(bare(stain)) || bare(stain).includes(title));
                                const parts = [
                                    repeat ? '' : stain,
                                    g.members.length > 1 ? L(`${g.members.length} images`, `${g.members.length} صور`) : '',
                                    m.hasSpots ? L('markers', 'علامات') : '',
                                ].filter(Boolean);
                                return parts.length ? <span>{parts.join(' · ')}</span> : null;
                            })()}
                        </button>;
                    })}
                </div>
            </div>
            {!shown.length && <p className="azu-mic-empty">{L('Nothing matches that search.', 'مفيش شريحة مطابقة للبحث ده.')}</p>}
        </div>}

        {slideErr && <p className="azu-admin-err" role="alert">{slideErr}</p>}

        {picked && <>
            <div className="azu-mic-controls">
                <div className="azu-mic-group">
                    <span className="azu-mic-label">{L('Objective', 'العدسة')}</span>
                    {lenses.map(o => <button
                        key={o.n}
                        type="button"
                        dir="ltr"
                        className={`azu-btn azu-mic-obj${o.n === obj ? ' on' : ''}${o.ok ? '' : ' off'}`}
                        aria-pressed={o.n === obj}
                        title={o.ok ? undefined : L('This photo cannot carry this magnification', 'دقة الصورة مش كافية لهذا التكبير')}
                        onClick={() => { setObj(o.n); setPan({ x: 0, y: 0 }); }}
                    >{o.n}×{o.oil ? <em>{L(' oil', ' زيت')}</em> : null}{o.ok ? null : <i aria-hidden="true" />}</button>)}
                </div>
                <div className="azu-mic-group azu-mic-focus">
                    <span className="azu-mic-label">{L('Fine focus', 'ضبط البؤرة')}</span>
                    <input type="range" min={0} max={100} value={focus} onChange={e => setFocus(Number(e.target.value))} aria-label={L('Fine focus', 'ضبط البؤرة')} />
                    <span className={`azu-mic-sharp${sharp ? ' on' : ''}`}>{sharp ? L('in focus', 'واضحة') : L('out of focus', 'مش واضحة')}</span>
                    {zoomCapped && <span className="azu-mic-cap" role="status">{L('This photo’s resolution cannot carry this magnification — it stops at the sharpest it can be.', 'دقة الصورة مش كافية لهذا التكبير — بيتوقف عند أقصى وضوح ممكن.')}</span>}
                </div>
            </div>

            <div className="azu-mic-stage" ref={stage} style={stageH ? { height: stageH } : undefined}
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
                {slide && <button type="button" className="azu-mic-favbtn" aria-pressed={favs.includes(slide.id)}
                    onClick={() => setFavs(list => list.includes(slide.id) ? list.filter(x => x !== slide.id) : [...list, slide.id])}
                    aria-label={L('Save this slide to favourites', 'احفظ الشريحة في المفضلة')}>
                    {favs.includes(slide.id) ? L('★ in favourites', '★ في المفضلة') : L('☆ add to favourites', '☆ ضيف للمفضلة')}
                </button>}
                {myGroup.length > 1 && <div className="azu-mic-frames" role="group" aria-label={L('Images of this slide', 'صور الشريحة دي')}>
                    <button type="button" disabled={myIndex <= 0}
                        onClick={() => setPickedId(myGroup[Math.max(0, myIndex - 1)].id)}
                        aria-label={L('Previous image', 'الصورة السابقة')}>‹</button>
                    <span dir="ltr">{myIndex + 1} / {myGroup.length}</span>
                    <button type="button" disabled={myIndex >= myGroup.length - 1}
                        onClick={() => setPickedId(myGroup[Math.min(myGroup.length - 1, myIndex + 1)].id)}
                        aria-label={L('Next image', 'الصورة اللي بعدها')}>›</button>
                </div>}
                {slide && <button type="button" className="azu-mic-fitbtn" aria-pressed={fill}
                    onClick={() => { setFill(v => !v); setPan({ x: 0, y: 0 }); }}>
                    <Icon name={fill ? 'search' : 'target'} size={13} /> {fill ? L('whole slide', 'الشريحة كاملة') : L('fill the frame', 'املأ الإطار')}
                </button>}
                {slide && <div
                    className="azu-mic-frame"
                    style={{ width: fit.w, height: fit.h, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, filter: `blur(${blur.toFixed(2)}px)`, cursor: canPan ? 'grab' : 'default' }}
                >
                    <img
                        key={slide.file}
                        src={`${BASE}slides/${slide.file}`}
                        alt={L(slide.titleEn, slide.titleAr)}
                        className="azu-mic-img"
                        draggable={false}
                        onLoad={() => setLoaded(true)}
                    />
                    {sharp && (slide.spots || []).map(sp => <button
                        key={sp.en}
                        type="button"
                        className="azu-mic-spot"
                        style={{ left: `${sp.x * 100}%`, top: `${sp.y * 100}%` }}
                        onClick={e => { e.stopPropagation(); setSpot(sp); }}
                        aria-label={L(sp.en, sp.ar)}
                    ><span /></button>)}
                </div>}
                {(!slide || !loaded) && <div className="azu-mic-loading">{L('Loading the slide…', 'بتحميل الشريحة…')}</div>}
            </div>

            <div className="azu-mic-info" role="status">
                {spot ? <>
                    <b>{L(spot.en, spot.ar)}</b>
                    <p>{L(spot.noteEn, spot.noteAr)}</p>
                </> : <p className="azu-mic-hint">{sharp
                    ? L('Tap a marker on the slide to read the name of that part.', 'دوس على علامة في الشريحة تعرف اسم الجزء.')
                    : L('Bring the image into focus first, then the markers appear.', 'اضبط البؤرة الأول، وبعدها العلامات بتظهر.')}</p>}
            </div>

            {slide && <p className="azu-mic-credit">
                {L('Slide', 'الشريحة')}: <b>{slide.credit.title}</b> · {L('by', 'بقلم')} {slide.credit.author} ·{' '}
                <a href={slide.credit.licenceUrl} target="_blank" rel="noreferrer noopener">{slide.credit.licence}</a> ·{' '}
                <a href={slide.credit.page} target="_blank" rel="noreferrer noopener">{sourceLabel(slide.credit.page)}</a>
                {currentName && <><br />{L('current name', 'الاسم الحالي')}: <b dir="ltr">{currentName}</b></>}
                {slide.stainEn && !bare(L(slide.titleEn, slide.titleAr)).includes(bare(slide.stainEn)) && <><br />{L(slide.stainEn, slide.stainAr || '')}</>}
                {lowRes && <><br />{L(`Image resolution is limited (${slide.w}×${slide.h} px).`, `دقة الصورة محدودة (${slide.w}×${slide.h} بكسل).`)}</>}
            </p>}
        </>}

    </section>;
}
