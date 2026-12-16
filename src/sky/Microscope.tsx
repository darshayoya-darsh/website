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
type Course = { id: string; en: string; ar: string };

/* The slides live in a data file, not in this component: public/slides/manifest.json.
   That file carries the course of every slide and its full credit, and the credit under
   the stage is drawn from it, so a picture can never appear without its licence. */
const BASE = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/';
const MANIFEST_URL = `${BASE}slides/manifest.json`;
const OBJECTIVES = [4, 10, 40];

export function MicroscopeTool() {
    const ar = readLang() === 'ar';
    const L = (en: string, arabic: string) => pickLang(en, arabic);

    const [slides, setSlides] = React.useState<Slide[]>([]);
    const [courses, setCourses] = React.useState<Course[]>([]);
    const [listErr, setListErr] = React.useState('');
    const [course, setCourse] = React.useState('all');
    const [query, setQuery] = React.useState('');
    const [slideId, setSlideId] = React.useState<string | null>(null);

    const [obj, setObj] = React.useState(10);
    const [focus, setFocus] = React.useState(45); /* 50 = sharp */
    const [pan, setPan] = React.useState({ x: 0, y: 0 });
    const [spot, setSpot] = React.useState<Hotspot | null>(null);
    const [loaded, setLoaded] = React.useState(false);
    const drag = React.useRef<{ x: number; y: number } | null>(null);
    const stage = React.useRef<HTMLDivElement>(null);

    /* One request for the whole list; a slide photo is fetched only when that slide is chosen. */
    React.useEffect(() => {
        let alive = true;
        fetch(MANIFEST_URL, { cache: 'no-cache' })
            .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
            .then((data: unknown) => {
                if (!alive) return;
                const d = data as { slides?: Slide[]; courses?: Course[] } | Slide[];
                const raw = Array.isArray(d) ? d : (d.slides || []);
                /* Marker positions arrive as percentages (0-100); older data used fractions (0-1).
                   Normalise both to fractions so a marker always lands on the photograph. */
                const list = raw.map(sl => ({
                    ...sl,
                    spots: (sl.spots || []).map(sp => ({
                        ...sp,
                        x: sp.x > 1.5 ? sp.x / 100 : sp.x,
                        y: sp.y > 1.5 ? sp.y / 100 : sp.y,
                    })),
                }));
                const cats = Array.isArray(d) ? [] : (d.courses || []);
                setSlides(list);
                setCourses(cats);
                setSlideId(list[0]?.id ?? null);
                if (!list.length) setListErr(L('There are no slides in the list yet.', 'مفيش شرائح في القائمة لسه.'));
            })
            .catch(() => { if (alive) setListErr(L('The slide list could not be loaded. Check your connection and reload the page.', 'مش قادر أحمّل قائمة الشرائح. اتأكد من النت وحدّث الصفحة.')); });
        return () => { alive = false; };
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, []);

    const q = query.trim().toLowerCase();
    const shown = slides.filter(sl => {
        if (course !== 'all' && sl.course !== course) return false;
        if (!q) return true;
        return `${sl.titleEn} ${sl.titleAr} ${sl.stainEn || ''} ${sl.stainAr || ''}`.toLowerCase().includes(q);
    });
    /* The stage follows the filtered list: a search or a course that hides the open slide opens the first match instead. */
    const s = shown.find(x => x.id === slideId) || shown[0] || null;
    const usedCourses = courses.filter(c => slides.some(sl => sl.course === c.id));

    const zoom = obj === 4 ? 1 : obj === 10 ? 2.2 : 6;
    const blur = Math.abs(focus - 50) / 12; /* 0 when sharp */
    const sharp = blur < 0.35;

    React.useEffect(() => { setPan({ x: 0, y: 0 }); setSpot(null); setLoaded(false); setFocus(45); }, [s?.id]);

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
            'Real slides under a real lens: pick a slide by course or search for it, change the objective, bring the image into focus by hand, and tap any part to read its name.',
            'شرائح حقيقية تحت عدسة حقيقية: اختار شريحة بالكورس أو دوّر عليها، غيّر العدسة، اضبط البؤرة بإيدك، ودوس على أي جزء تعرف اسمه.',
        )}</p>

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
                    {L('All', 'الكل')}
                </button>
                {usedCourses.map(c => <button
                    key={c.id}
                    type="button"
                    className={`azu-btn azu-mic-course${course === c.id ? ' on' : ''}`}
                    onClick={() => setCourse(c.id)}
                >{L(c.en, c.ar)}</button>)}
            </div>
        </div>

        {listErr && <p className="azu-admin-err" role="alert">{listErr}</p>}

        {slides.length > 0 && <div className="azu-mic-list-wrap">
            <div className="azu-mic-count">{L(`${shown.length} of ${slides.length} slides`, `${shown.length} من ${slides.length} شريحة`)}</div>
            <div className="azu-mic-list" role="list">
                {shown.map(sl => <button
                    key={sl.id}
                    type="button"
                    role="listitem"
                    className={`azu-mic-item${sl.id === s?.id ? ' on' : ''}`}
                    onClick={() => setSlideId(sl.id)}
                >
                    <b>{L(sl.titleEn, sl.titleAr)}</b>
                    <span>{L(sl.stainEn || '', sl.stainAr || '')}</span>
                </button>)}
                {!shown.length && <p className="azu-mic-empty">{L('Nothing matches that search.', 'مفيش شريحة مطابقة للبحث ده.')}</p>}
            </div>
        </div>}

        {s && <>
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
                        key={s.file}
                        src={`${BASE}slides/${s.file}`}
                        alt={L(s.titleEn, s.titleAr)}
                        className="azu-mic-img"
                        draggable={false}
                        onLoad={() => setLoaded(true)}
                    />
                    {sharp && (s.spots || []).map(sp => <button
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
                {s.stainEn && <><br />{L(s.stainEn, s.stainAr || '')}</>}
            </p>
        </>}

        <p className="azu-mic-build">{L('Build', 'الإصدار')} <b dir="ltr">{BUILD}</b></p>
    </section>;
}
