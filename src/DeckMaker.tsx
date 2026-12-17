import React from 'react';
import { createPortal } from 'react-dom';
import { Crumb } from './ui';
import { Icon } from './Icon';
import { Link } from '@app/router';
import { useAuth, WORKER_BASE } from './auth';
import { saveDeck, listDecks, openDeck, deleteDeck, imageUsage, listVersions, restoreVersion, IMG_CAP, VERSIONS_KEEP, DeckStoreError, type SavedDeck, type DeckVersion } from './deckStore';
import { contrastRatio, fixInk, type ContrastIssue } from './deckContrast';
import { checkPlan, checkEmptyCards, checkAcademic, checkImages, type QualityIssue } from './deckQuality';
import { t, useLang, readLang } from './i18n';
import {
    TEMPLATES, FONTS, FONT_ORDER, SYSTEM_FONTS, logoModeOf, MAX_BULLETS,
    buildPlan, bulletLines, extraBullets, longestPoint, splitExtra, pointLines,
    MAX_POINT_CHARS, bodyFits, parseOutline, exportPptx, safeFileName,
    fitTitle, fitBody, fitHeading, tplOf, fontOf,
    cleanTable, TABLE_MAX_ROWS, TABLE_MAX_COLS, TABLE_MIN_ROWS, TABLE_MIN_COLS,
    cleanChart, chartTypeOf, cellFill, cellInk, fmtCellText, autoInkFor, contentBottom, type DeckCellStyle, type DeckNumFmt, CHART_MIN_ROWS, CHART_MAX_ROWS, CHART_MAX_SERIES, type DeckChart,
    cleanColors, type SlideColors,
    LOGO_PX, logoSize, logoRect, logoCircleData, imgShapeOf, shadowOf, imgPosOf, clampImg,
    MAX_SLIDE_IMAGES, IMAGE_NAME_MAX, IMG_CAP_H, imageGrid, nameFromFile, imgName, cleanCrop, cropImage, slideImages, cleanIcons, clampIcon, coverTextBand, coverDate, imagePlan, imgSideOf, imgScaleOf, type DeckCrop, type DeckIcon, type ImgSide,
} from './deckModel';
import type { DeckSettings, DeckSlide, PlanSlide, DeckTable, TemplateId, FontId, DeckLang, ImgShape, ImgPos } from './deckModel';
import { importFile, IMPORT_MAX_LINES, type ImportTables } from './deckImport';
import { STARTERS, buildFromStarter, type StarterId } from './deckStarters';
import { ICON_SVG, ICON_GROUPS, ICON_ORDER, ICON_LABEL, type IconGroup } from './deckIcons';
import './strings_deck';

/* "منشئ العرض التقديمي": the student writes headings and points, picks a template,
   and gets a .pptx built in the browser. No server, no upload, nothing leaves the device.

   Motion inside a slide is deliberately replaced by splitting the content across more
   slides (one point per press): hand-written animation XML is what broke the file on
   PowerPoint for Android before, so this tool does not write any. */

const DRAFT = 'azu.deck.v1';
/* مسودات على الجهاز: بتتحفظ لما المستخدم يدوس «احفظ كمسودة» وهو مش مسجل دخول،
   عشان «عرض جديد» ما يضيّعش شغله. وبتظهر في «عروضي المحفوظة» بعلامة «على الجهاز». */
const LOCAL_DRAFTS = 'azu.deck.local.v1';
type LocalDraft = { id: string; title: string; at: number; settings: DeckSettings; slides: DeckSlide[] };
const readLocalDrafts = (): LocalDraft[] => {
    try { const v = JSON.parse(localStorage.getItem(LOCAL_DRAFTS) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
const writeLocalDrafts = (list: LocalDraft[]) => {
    try { localStorage.setItem(LOCAL_DRAFTS, JSON.stringify(list.slice(0, 10))); } catch { /* مساحة الجهاز مليانة */ }
};

/* جدول الشريحة بيتفتح على التجريبي بس لحد ما يتأكد تصديره. */
declare const __AZU_LANE__: string;
/* محرّرات الجدول والرسم والألوان: مفتوحة على الحي والتجريبي (اتأكدت واتصورت قبل الرفع). */
const TABLE_UI = true;

const today = (lang: DeckLang) => new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const newSlide = (): DeckSlide => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: '', bullets: '' });

const starter = (): DeckSlide[] => [{ ...newSlide(), title: '', bullets: '' }];

type Draft = { settings: DeckSettings; slides: DeckSlide[]; paste: string };

/* A draft saved by an older build can name a template or a font this build does not
   have. Reading it must never break the page: unknown values fall back to the default
   and the student is told once. */
function loadDraft(): { draft: Draft | null; fixed: boolean } {
    try {
        const raw = localStorage.getItem(DRAFT);
        if (!raw) return { draft: null, fixed: false };
        const d = JSON.parse(raw) as Draft;
        if (!d || !d.settings || !Array.isArray(d.slides)) return { draft: null, fixed: false };
        let fixed = false;
        const st = d.settings as any;
        if (!TEMPLATES[st.template as TemplateId]) { st.template = 'cream'; fixed = true; }
        if (!FONTS[st.font as FontId]) { st.font = 'cairo'; fixed = true; }
        if (st.lang !== 'ar' && st.lang !== 'en') { st.lang = readLang(); fixed = true; }
        st.logoSz = logoSize(st.logoSz);
        /* مسودة من نسخة قديمة مفيهاش حقول الغلاف المتقدم: بتتقري كفاضية، مش بتكسر الصفحة. */
        for (const k of ['university', 'faculty', 'department', 'supervisor', 'refs'] as const) {
            if (typeof st[k] !== 'string') st[k] = '';
        }
        d.slides = d.slides
            .filter((x) => x && typeof x === 'object')
            .map((x: any) => ({
                id: typeof x.id === 'string' && x.id ? x.id : newSlide().id,
                title: typeof x.title === 'string' ? x.title : '',
                bullets: typeof x.bullets === 'string' ? x.bullets : '',
                notes: typeof x.notes === 'string' ? x.notes : undefined,
                image: typeof x.image === 'string' && x.image.startsWith('data:image/') ? x.image : undefined,
                imagePath: typeof x.imagePath === 'string' && x.imagePath ? x.imagePath : undefined,
                table: cleanTable(x.table),
                chart: cleanChart(x.chart),
                colors: cleanColors(x.colors),
                imgShape: imgShapeOf(x.imgShape),
                imgPos: imgPosOf(x.imgPos),
                imgShadow: shadowOf(x.imgShadow),
                imgCrop: cleanCrop(x.imgCrop),
                icons: cleanIcons(x.icons),
                imgSide: x.imgSide === 'left' || x.imgSide === 'right' || x.imgSide === 'top' || x.imgSide === 'bottom' ? x.imgSide : undefined,
                imgScale: Number.isFinite(Number(x.imgScale)) ? Number(x.imgScale) : undefined,
                imageName: typeof x.imageName === 'string' ? x.imageName : undefined,
                extra: Array.isArray(x.extra)
                    ? x.extra
                        .filter((e: any) => e && typeof e.src === 'string' && e.src.startsWith('data:image/'))
                        .slice(0, MAX_SLIDE_IMAGES - 1)
                        .map((e: any) => ({ src: e.src, path: typeof e.path === 'string' && e.path ? e.path : undefined, name: imgName(e.name), crop: cleanCrop(e.crop) }))
                    : undefined,
            }));
        if (!d.slides.length) d.slides = starter();
        return { draft: d, fixed };
    } catch { return { draft: null, fixed: false }; }
}

/* ---------- preview ----------
   Drawn at 100 px per inch, exactly the geometry the .pptx uses, then scaled to fit. */

const PX = 100;
const pt = (n: number) => (n * PX) / 72;

/* سحب الشكل العلمي في المعاينة — نفس فكرة سحب الصورة، بوحدات الشريحة. */
function startIconDrag(e: React.PointerEvent<HTMLDivElement>, ic: DeckIcon, onMove: (v: { x: number; y: number }) => void) {
    const el = e.currentTarget;
    const parent = el.parentElement;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const scale = pr.width / 1000;
    const er = el.getBoundingClientRect();
    const baseX = (er.left - pr.left) / scale;
    const baseY = (er.top - pr.top) / scale;
    const sx = e.clientX, sy = e.clientY;
    const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));
    try { el.setPointerCapture(e.pointerId); } catch { /* المؤشر مش حقيقي */ }
    const move = (ev: PointerEvent) => {
        onMove({
            x: clamp(baseX + (ev.clientX - sx) / scale, 1000 - ic.w),
            y: clamp(baseY + (ev.clientY - sy) / scale, 562 - ic.w),
        });
    };
    const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
}

function SlideView({ p, s, onMove, onMoveIcon, logoSrc }: { p: PlanSlide; s: DeckSettings; onMove?: (v: ImgPos) => void; onMoveIcon?: (id: string, v: { x: number; y: number }) => void; logoSrc?: string }) {
    const tpl = tplOf(s.template);
    const font = fontOf(s.font);
    const rtl = s.lang === 'ar';
    const side = rtl ? 'right' : 'left';
    const box: React.CSSProperties = { position: 'absolute', fontFamily: font.css, direction: rtl ? 'rtl' : 'ltr', textAlign: rtl ? 'right' : 'left' };
    /* لو معانا نسخة اللوجو الدائرية الشفافة (نفس اللي بتتحط في الملف) بنستخدمها كصورة
       عادية بدون border-radius ولا object-fit — الشكل ده هو اللي بيتكسر في طباعة الـPDF. */
    const logo = logoSrc || `${import.meta.env.BASE_URL}icon-192.png`;
    const lsz = LOGO_PX[logoSize(s.logoSz)];
    /* اللوجو دايرة بس، من غير أي خلفية مربعة. مكانه جاي من logoRect — نفس دالة الملف. */
    const logoBox = (r: { x: number; y: number; w: number; h: number }): React.CSSProperties => ({
        position: 'absolute', top: r.y, left: r.x,
        width: r.w, height: r.h,
        borderRadius: logoSrc ? 0 : '50%', objectFit: logoSrc ? 'fill' : 'cover',
        background: 'transparent', display: 'block',
    });
    const lmode = logoModeOf(s);
    const logoBody = logoRect(rtl, s.logoSz);
    const logoCover = logoRect(rtl, s.logoSz, 'cover');

    if (p.kind === 'cover') {
        const head = [s.university.trim(), s.faculty.trim(), s.department.trim()].filter(Boolean);
        const sup = s.supervisor.trim();
        /* شريط النص بعيد عن اللوجو بالمسافة اللي في coverTextBand — نفسها في الملف. */
        const band = coverTextBand(rtl, s.logoSz);
        return <div style={{ position: 'absolute', inset: 0, background: `#${tpl.bg}`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: 20, background: `#${tpl.accent}` }} />
            {lmode !== 'none' ? <img src={logo} alt="" style={logoBox(logoCover)} /> : null}
            {head.length ? <div style={{ ...box, top: 50, left: band.x, width: band.w, height: 55, fontSize: pt(11.5), color: `#${tpl.dim}`, lineHeight: 1.35 }}>{head.join('  ·  ')}</div> : null}
            <div style={{ ...box, top: 155, left: band.x, width: band.w, height: 145, display: 'flex', alignItems: 'flex-end', justifyContent: rtl ? 'flex-end' : 'flex-start' }}>
                <span style={{ fontSize: pt(fitTitle(p.title)), fontWeight: 700, lineHeight: 1.05, color: `#${tpl.ink}` }}>{p.title}</span>
            </div>
            <div style={{ position: 'absolute', top: 312, [side]: 1000 - band.x - band.w, width: 170, height: 5.5, background: `#${tpl.accent}` }} />
            {p.subtitle ? <div style={{ ...box, top: 328, left: band.x, width: band.w, fontSize: pt(17), color: `#${tpl.dim}` }}>{p.subtitle}</div> : null}
            {sup ? <div style={{ ...box, top: 562 - 120, left: band.x, width: band.w, fontSize: pt(12.5), color: `#${tpl.ink}` }}>{`${rtl ? 'المشرف' : 'Supervisor'}: ${sup}`}</div> : null}
            {[s.author.trim(), s.date].filter(Boolean).length ? <div style={{ ...box, top: 562 - 85, left: band.x, width: band.w, fontSize: pt(12.5), color: `#${tpl.dim}` }}>
                {[s.author.trim(), coverDate(s.date, rtl)].filter(Boolean).join('  ·  ')}
            </div> : null}
        </div>;
    }

    if (p.kind === 'end') {
        return <div style={{ position: 'absolute', inset: 0, background: `#${tpl.bg}`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: 20, background: `#${tpl.accent}` }} />
            <div style={{ position: 'absolute', top: 235, [side]: 90, width: 170, height: 5.5, background: `#${tpl.accent}` }} />
            <div style={{ ...box, top: 245, left: 90, width: 820, fontSize: pt(40), fontWeight: 700, color: `#${tpl.ink}` }}>{rtl ? 'شكرًا' : 'Thank you'}</div>
            {lmode !== 'none' ? <img src={logo} alt="" style={logoBox(logoBody)} /> : null}
            {[p.title, s.author.trim()].filter(Boolean).length ? <div style={{ ...box, top: 355, left: 90, width: 820, fontSize: pt(14), color: `#${tpl.dim}` }}>
                {[p.title, s.author.trim()].filter(Boolean).join('  ·  ')}
            </div> : null}
        </div>;
    }

    const imgClamp = clampImg(p.imgPos, imgShapeOf(p.imgShape), p.imgPos?.rot ?? 0, logoBody, imgSideOf(p.imgSide, rtl) === 'left' ? 90 : undefined);
    /* صورة واحدة من غير سحب: بتقف في خانتها من نفس تخطيط التصدير. */
    const bandH = 92;
    /* شريحة من غير عنوان (رسم أو جدول بس): مفيش شريط عنوان فاضي، والمحتوى بيبدأ من فوق. */
    const topH = p.title.trim() ? bandH : 26;
    const singleCell = p.imgPos?.x === undefined && p.imgPos?.y === undefined ? imagePlan(1, imgSideOf(p.imgSide, rtl), imgScaleOf(p.imgScale), rtl, s.logoSz, topH + 48, 562 - 76).cells[0] : null;
    const sbox = singleCell ? { x: singleCell.x, y: singleCell.y, w: singleCell.w, h: singleCell.h } : { x: imgClamp.x, y: imgClamp.y, w: imgClamp.w, h: imgClamp.h };
    /* ألوان الشريحة لو المستخدم اختارها، وإلا ألوان القالب. */
    const cBg = p.colors?.bg || tpl.bg;
    const cInk = p.colors?.ink || tpl.ink;
    const cAcc = p.colors?.accent || tpl.accent;
    const cBand = p.colors?.bg && tpl.band === tpl.bg ? cBg : tpl.band;
    const cFrame = p.colors?.frame;
    const hasBand = cBand !== cBg;
    const hasTable = !!(p.table && p.table.rows.length);
    const hasChart = !!(p.chart && p.chart.rows.length);
    /* شريحة فيها نقطة أو اتنين: بنكبّر الخط ونحط المحتوى في نص الشريحة بدل ما يبقى
       فوق ويسيب فراغ كبير تحته. */
    const bodyScale = p.bullets.length === 1 ? 1.4 : p.bullets.length === 2 ? 1.2 : 1;
    /* تخطيط الصور والنص: نفس دالة الموديل اللي التصدير بيستخدمها. */
    const allImgs = p.images && p.images.length ? p.images : (p.image ? [{ src: p.image, name: imgName(p.imageName), shape: p.imgShape, shadow: p.imgShadow, crop: p.imgCrop }] : []);
    const ip = imagePlan(allImgs.length, imgSideOf(p.imgSide, rtl), imgScaleOf(p.imgScale), rtl, s.logoSz, topH + 48, 562 - 76);
    const textSide = rtl ? { right: 1000 - (ip.textX + ip.textW) } : { left: ip.textX };
    return <div style={{ position: 'absolute', inset: 0, background: `#${cBg}`, overflow: 'hidden' }}>
        {p.title.trim() ? (hasBand
            ? <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bandH, background: `#${cBand}` }} />
            : <div style={{ position: 'absolute', top: bandH, left: 0, right: 0, height: 2.5, background: `#${tpl.line}` }} />) : null}
        {p.title.trim() ? <div style={{ ...box, top: 16, left: 90, width: 820, height: bandH - 30, display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
            <span style={{ fontSize: pt(fitHeading(p.title)), fontWeight: 700, color: `#${hasBand ? tpl.bandInk : cInk}`, lineHeight: 1.15 }}>{p.title}</span>
        </div> : null}
        {(!p.bullets.length || hasTable || hasChart) ? <div style={{ position: 'absolute', top: topH + 18, [side]: 90, width: 220, height: 5, background: `#${cAcc}` }} /> : null}
        {p.images && p.images.length > 1 ? (() => {
            /* شبكة الصور: نفس أرقام التصدير بالظبط (imageGrid)، والنص في الناحية التانية. */
            const n = Math.min(MAX_SLIDE_IMAGES, p.images!.length);
            const cells = ip.cells;
            const rad = imgShapeOf(p.imgShape) === 'circle' ? '50%' : imgShapeOf(p.imgShape) === 'round' ? 12 : 0;
            const sh = shadowOf(p.imgShadow);
            return <div>
                {p.images!.slice(0, n).map((im, i) => {
                    const c = cells[i];
                    if (!c) return null;
                    const cr = im.crop;
                    return <div key={i} style={{ position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h + IMG_CAP_H }}>
                        <div style={{ position: 'relative', width: c.w, height: c.h, overflow: 'hidden', borderRadius: rad, boxShadow: sh > 0 ? `0 ${Math.round(2 + sh * 0.09)}px ${Math.round(2 + sh * 0.38)}px rgba(0,0,0,${Math.min(0.6, 0.15 + sh * 0.004).toFixed(2)})` : undefined }}>
                            <img src={im.src} alt={im.name || ''} style={cr ? {
                                position: 'absolute',
                                left: -((c.w * cr.zoom - c.w) * (1 + cr.ox / 50) / 2),
                                top: -((c.h * cr.zoom - c.h) * (1 + cr.oy / 50) / 2),
                                width: c.w * cr.zoom, height: c.h * cr.zoom,
                                objectFit: 'cover', maxWidth: 'none',
                            } : { width: c.w, height: c.h, objectFit: 'contain' }} />
                        </div>
                        <div style={{ marginTop: 3, fontSize: pt(9), color: `#${tpl.dim}`, textAlign: 'center', lineHeight: 1.15, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{im.name}</div>
                    </div>;
                })}
            </div>;
        })() : null}
        {p.image && !(p.images && p.images.length > 1) ? (p.imgCrop ? (() => {
            /* صورة واحدة مقصوصة: نفس نافذة القص اللي بتتحسب في التصدير، بس على الشاشة. */
            const cr = p.imgCrop!;
            const rad = imgShapeOf(p.imgShape) === 'circle' ? '50%' : imgShapeOf(p.imgShape) === 'round' ? 36 : 0;
            return <div style={{
                position: 'absolute', top: sbox.y, left: sbox.x, width: sbox.w, height: sbox.h,
                overflow: 'hidden', borderRadius: rad,
                transform: p.imgPos?.rot ? `rotate(${p.imgPos.rot}deg)` : undefined,
                zIndex: p.imgPos?.z === 'front' ? 5 : undefined,
                border: cFrame ? `3px solid #${cFrame}` : undefined, boxSizing: 'border-box',
                filter: shadowOf(p.imgShadow) > 0
                    ? `drop-shadow(0 ${Math.round(2 + shadowOf(p.imgShadow) * 0.09)}px ${Math.round(2 + shadowOf(p.imgShadow) * 0.38)}px rgba(0,0,0,${Math.min(0.6, 0.15 + shadowOf(p.imgShadow) * 0.004).toFixed(2)}))`
                    : undefined,
            }}>
                <img src={p.image} alt="" style={{
                    position: 'absolute',
                    left: -((sbox.w * cr.zoom - sbox.w) * (1 + cr.ox / 50) / 2),
                    top: -((sbox.h * cr.zoom - sbox.h) * (1 + cr.oy / 50) / 2),
                    width: sbox.w * cr.zoom, height: sbox.h * cr.zoom,
                    objectFit: 'cover', maxWidth: 'none',
                }} />
            </div>;
        })() : <img src={p.image} alt="" onPointerDown={onMove ? (e) => startDrag(e, p, onMove) : undefined} style={{
            position: 'absolute',
            top: sbox.y,
            left: sbox.x,
            width: sbox.w,
            /* مع إطار ملوّن بنخلي الارتفاع طبيعي عشان الإطار يلزق في الصورة نفسها مش في الصندوق. */
            height: cFrame ? 'auto' : sbox.h,
            objectFit: imgShapeOf(p.imgShape) === 'circle' ? 'cover' : 'contain',
            borderRadius: imgShapeOf(p.imgShape) === 'circle' ? '50%' : imgShapeOf(p.imgShape) === 'round' ? 36 : 0,
            transform: p.imgPos?.rot ? `rotate(${p.imgPos.rot}deg)` : undefined,
            zIndex: p.imgPos?.z === 'front' ? 5 : undefined,
            border: cFrame ? `3px solid #${cFrame}` : undefined,
            boxSizing: 'border-box',
            filter: shadowOf(p.imgShadow) > 0
                ? `drop-shadow(0 ${Math.round(2 + shadowOf(p.imgShadow) * 0.09)}px ${Math.round(2 + shadowOf(p.imgShadow) * 0.38)}px rgba(0,0,0,${Math.min(0.6, 0.15 + shadowOf(p.imgShadow) * 0.004).toFixed(2)}))`
                : undefined,
        }} />) : null}
        {p.bullets.length ? (() => {
            const fs = pt(Math.min(34, fitBody(p.bullets.length, p.bullets.map((b) => b.text), font.css) * bodyScale));
            const colW = ip.textW;
            const listStyle = p.numbered ? 'decimal' : 'disc';
            const items = p.bullets.map((b, i) => <li key={i} style={{
                marginBottom: pt(10), color: `#${b.hot ? cAcc : cInk}`,
                fontWeight: b.hot ? 700 : 400, paddingInlineStart: 4,
            }}>{b.text}</li>);
            /* مع جدول أو رسم النقط بتاخد مكانها فوقهم؛ غير كده الخط الملوّن والنقط بلوك
               واحد بيتوسّط رأسيًا في مساحة المحتوى، فالشريحة القصيرة مابتفضلش معلّقة فوق. */
            if (hasTable || hasChart) {
                return <ul style={{
                    ...box, top: ip.textTop, ...textSide, width: colW,
                    margin: 0, paddingInlineStart: 24, paddingInlineEnd: 0,
                    fontSize: fs, lineHeight: 1.25, listStyle, maxHeight: 150, overflow: 'hidden',
                }}>{items}</ul>;
            }
            return <div style={{
                ...box, top: ip.textTop, ...textSide, width: colW,
                height: ip.textH, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20,
            }}>
                <div style={{ width: 220, height: 5, background: `#${cAcc}`, alignSelf: 'flex-start', flex: '0 0 auto' }} />
                <ul style={{ margin: 0, paddingInlineStart: 24, paddingInlineEnd: 0, fontSize: fs, lineHeight: 1.25, listStyle }}>{items}</ul>
            </div>;
        })() : null}
        {hasTable ? (() => {
            const tb = p.table!;
            const top = ip.textTop + (p.bullets.length ? 112 : 0);
            return <table style={{
                /* الجدول بيسيب مساحة الشعار في الركن، وإلا آخر صف بيركب عليه. */
                position: 'absolute', top, ...(rtl ? { right: 1000 - (ip.textX + ip.textW) } : { left: ip.textX }), width: ip.textW,
                height: contentBottom(rtl, s.logoSz, ip.textX, ip.textX + ip.textW, 562 - 76) - top,
                borderCollapse: 'collapse', tableLayout: 'fixed',
                fontSize: pt(10), color: `#${cInk}`, direction: rtl ? 'rtl' : 'ltr',
            }}>
                <tbody>
                    {tb.rows.map((row, ri) => <tr key={ri}>
                        {row.map((cell, ci) => {
                            const head = ri === 0 && tb.header;
                            const st = tb.cells?.[`${ri},${ci}`];
                            const fill = cellFill(st?.fill, cAcc, cInk, tpl.line);
                            return <td key={ci} style={{
                                border: `1px solid #${tpl.line}`, padding: '6px 8px',
                                textAlign: rtl ? 'right' : 'left', verticalAlign: 'middle',
                                background: fill ? `#${fill}` : head ? `#${cAcc}` : 'transparent',
                                color: `#${cellInk(st?.ink || autoInkFor(st?.fill), head, cAcc, cInk, tpl.bandInk)}`,
                                fontWeight: head ? 700 : 400, overflow: 'hidden',
                            }}>{fmtCellText(cell, tb.numFmt)}</td>;
                        })}
                    </tr>)}
                </tbody>
            </table>;
        })() : null}
        {hasChart ? (() => {
            const top = ip.textTop + (p.bullets.length ? 80 : 0);
            /* الرسم بيشارك الشريحة مع الصورة زي النقط: جنبها مش فوقها. */
            const cw = ip.textW;
            const cx = ip.textX;
            const chh = Math.max(140, Math.min(ip.textH - (top - ip.textTop), contentBottom(rtl, s.logoSz, cx, cx + cw, 440) - top));
            const cht = p.chart!;
            return <div style={{ position: 'absolute', top, left: cx, width: cw, height: chh }}>
                <ChartView ch={cht} accent={cAcc} ink={cInk} line={tpl.line} dim={tpl.dim} fontCss={font.css} width={cw} height={chh} />
            </div>;
        })() : null}
        {(p.icons || []).map((ic) => <div key={ic.id}
            onPointerDown={onMoveIcon ? (e) => startIconDrag(e, ic, (v) => onMoveIcon(ic.id, v)) : undefined}
            style={{
                position: 'absolute', left: ic.x, top: ic.y, width: ic.w, height: ic.w,
                color: ic.color ? `#${ic.color}` : ic.ink === 'ink' ? `#${cInk}` : `#${cAcc}`, zIndex: 4, cursor: onMoveIcon ? 'grab' : undefined,
            }}>
            <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.8}
                strokeLinecap="round" strokeLinejoin="round" aria-hidden
                dangerouslySetInnerHTML={{ __html: ICON_SVG[ic.icon] || '' }} />
            {ic.label ? <div style={{
                marginTop: 2, fontSize: pt(9), color: `#${tpl.dim}`, textAlign: 'center',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>{ic.label}</div> : null}
        </div>)}
        {s.numbers ? <div style={{ ...box, top: 562 - 45, [rtl ? 'left' : 'right']: 55, width: 50, fontSize: pt(10), color: `#${tpl.dim}`, textAlign: rtl ? 'left' : 'right' }}>{p.page}</div> : null}
        {lmode === 'all' ? <img src={logo} alt="" style={logoBox(logoBody)} /> : null}
    </div>;
}


/* رسم بياني بالـSVG للمعاينة — نفس البيانات اللي بتتصدّر في الملف كرسم حقيقي. */
function ChartView({ ch, accent, ink, line, dim, fontCss, width, height }: { ch: DeckChart; accent: string; ink: string; line: string; dim: string; fontCss: string; width?: number; height?: number }) {
    const W = width || 820, H = height || 300;
    const A = `#${accent}`, I = `#${ink}`, L = `#${line}`, D = `#${dim}`;
    const rows = ch.rows.slice(0, CHART_MAX_ROWS);
    const colors = [A, I, L, D, A, I, L, D];
    if (ch.type === 'pie') {
        const total = rows.reduce((a, r) => a + Math.max(0, r.value), 0) || 1;
        const cx = 250, cy = H / 2, rad = 125;
        let acc = 0;
        return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ fontFamily: fontCss }}>
            {rows.map((r, i) => {
                const frac = Math.max(0, r.value) / total;
                const a0 = acc * 2 * Math.PI - Math.PI / 2;
                acc += frac;
                const a1 = acc * 2 * Math.PI - Math.PI / 2;
                const x0 = cx + rad * Math.cos(a0), y0 = cy + rad * Math.sin(a0);
                const x1 = cx + rad * Math.cos(a1), y1 = cy + rad * Math.sin(a1);
                const large = frac > 0.5 ? 1 : 0;
                const d = frac >= 0.999
                    ? `M ${cx} ${cy - rad} A ${rad} ${rad} 0 1 1 ${cx - 0.01} ${cy - rad} Z`
                    : `M ${cx} ${cy} L ${x0} ${y0} A ${rad} ${rad} 0 ${large} 1 ${x1} ${y1} Z`;
                return <path key={i} d={d} fill={colors[i % colors.length]} />;
            })}
            {rows.map((r, i) => <g key={`l${i}`}>
                <rect x={500} y={26 + i * 32} width={16} height={16} fill={colors[i % colors.length]} />
                <text x={526} y={40 + i * 32} fontSize={17} fill={I}>{`${r.label}  ${r.value}`}</text>
            </g>)}
            {ch.xTitle ? <text x={W / 2} y={H - 6} fontSize={15} textAnchor="middle" fill={I}>{ch.xTitle}</text> : null}
        </svg>;
    }
    /* مساحة على الشمال لأرقام المحور الرأسي وعنوانه — الرسم بيتزح للجوه عشان الأرقام
       تبان زي ما بتطلع في الملف، مش تتقص. */
    const padL = ch.yTitle ? 56 : 38;
    const base = H - 48;
    const plotW = W - padL;
    const bw = plotW / Math.max(rows.length, 1);
    const topPad = 54;
    const ser = [
        { name: ch.title || '', values: rows.map((r) => r.value) },
        ...(ch.series || []).map((sr) => ({ name: sr.name, values: sr.values.slice(0, rows.length) })),
    ];
    const multi = ser.length > 1;
    const scol = [A, I, D, L];
    const max = Math.max(...ser.flatMap((sr) => sr.values.map((v) => Math.abs(v))), 1);
    const yOf = (v: number) => base - (Math.abs(v) / max) * (base - topPad);
    const grid = <g>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const yv = base - (base - topPad) * f;
            return <g key={f}>
                <line x1={padL} y1={yv} x2={W} y2={yv} stroke={L} strokeWidth={1} strokeDasharray={f === 0 ? '' : '3 5'} opacity={f === 0 ? 0.9 : 0.55} />
                <text x={padL - 8} y={yv + 4} fontSize={12} textAnchor="end" fill={D}>{Math.round(max * f)}</text>
            </g>;
        })}
    </g>;
    const axisTitles = <g>
        {ch.xTitle ? <text x={padL + plotW / 2} y={H - 6} fontSize={15} textAnchor="middle" fill={I}>{ch.xTitle}</text> : null}
        {ch.yTitle ? <text x={16} y={base - (base - topPad) / 2} fontSize={15} textAnchor="middle" fill={I}
            transform={`rotate(-90 16 ${base - (base - topPad) / 2})`}>{ch.yTitle}</text> : null}
    </g>;
    const legend = multi ? <g>
        {ser.map((sr, si) => {
            const lx = padL + ser.slice(0, si).reduce((a, x) => a + 26 + Math.max(64, x.name.length * 9), 0);
            return <g key={si}>
                <rect x={lx} y={14} width={16} height={16} rx={3} fill={scol[si % scol.length]} />
                <text x={lx + 22} y={27} fontSize={15} fill={I}>{sr.name}</text>
            </g>;
        })}
    </g> : null;
    if (ch.type === 'line') {
        return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ fontFamily: fontCss }}>
            {grid}
            {ser.map((sr, si) => <polyline key={si} points={rows.map((r, i) => `${padL + bw * i + bw / 2},${yOf(sr.values[i] ?? 0)}`).join(' ')}
                fill="none" stroke={scol[si % scol.length]} strokeWidth={4} />)}
            {rows.map((r, i) => <text key={`t${i}`} x={padL + bw * i + bw / 2} y={base + 24} fontSize={16} textAnchor="middle" fill={I}>{r.label}</text>)}
            {ser.map((sr, si) => rows.map((r, i) => <circle key={`${si}-${i}`} cx={padL + bw * i + bw / 2} cy={yOf(sr.values[i] ?? 0)} r={5} fill={scol[si % scol.length]} />))}
            {ch.showValues && !multi ? rows.map((r, i) => <text key={`v${i}`} x={padL + bw * i + bw / 2} y={yOf(r.value) - 12} fontSize={14} textAnchor="middle" fill={D}>{r.value}</text>) : null}
            {legend}
            {axisTitles}
        </svg>;
    }
    return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ fontFamily: fontCss }}>
        {grid}
        {rows.map((r, i) => {
            const n = ser.length;
            const gw = bw * 0.72;
            const each = gw / n;
            return <g key={i}>
                {ser.map((sr, si) => {
                    const v = sr.values[i] ?? 0;
                    const h = (Math.abs(v) / max) * (base - topPad);
                    const x = padL + bw * i + bw * 0.14 + each * si;
                    return <g key={si}>
                        <rect x={x} y={base - h} width={Math.max(2, each * 0.84)} height={h} fill={scol[si % scol.length]} rx={3} />
                        {ch.showValues ? <text x={x + (each * 0.84) / 2} y={base - h - 8} fontSize={multi ? 11 : 15} textAnchor="middle" fill={D}>{v}</text> : null}
                    </g>;
                })}
                <text x={padL + bw * i + bw / 2} y={base + 24} fontSize={16} textAnchor="middle" fill={I}>{r.label}</text>
            </g>;
        })}
        {legend}
        {axisTitles}
    </svg>;
}

/* تحريك الصورة بإيدك في المعاينة: بنحوّل حركة الماوس لوحدات تصميم الشريحة. */
function startDrag(e: React.PointerEvent<HTMLImageElement>, p: PlanSlide, onMove: (v: ImgPos) => void) {
    const el = e.currentTarget;
    const parent = el.parentElement;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const designW = p.imgPos?.w ?? (imgShapeOf(p.imgShape) === 'circle' ? 295 : 405);
    const scale = pr.width / 1000;
    const er = el.getBoundingClientRect();
    const baseX = (er.left - pr.left) / scale;
    const baseY = (er.top - pr.top) / scale;
    const sx = e.clientX, sy = e.clientY;
    const designH = designW * (295 / (imgShapeOf(p.imgShape) === 'circle' ? 295 : 405));
    const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));
    try { el.setPointerCapture(e.pointerId); } catch { /* المؤشر مش حقيقي */ }
    const move = (ev: PointerEvent) => {
        onMove({
            x: clamp(baseX + (ev.clientX - sx) / scale, 1000 - designW),
            y: clamp(baseY + (ev.clientY - sy) / scale, 562 - designH),
        });
    };
    const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
}

function Stage({ p, s, onMove, onMoveIcon, logoSrc }: { p: PlanSlide; s: DeckSettings; onMove?: (v: ImgPos) => void; onMoveIcon?: (id: string, v: { x: number; y: number }) => void; logoSrc?: string }) {
    const ref = React.useRef<HTMLDivElement>(null);
    const [k, setK] = React.useState(0.5);
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const fit = () => setK(el.clientWidth / 1000);
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return <div ref={ref} className="azu-dk-stage">
        <div className="azu-dk-frame" style={{ transform: `scale(${k})` }}>
            <SlideView p={p} s={s} onMove={onMove} onMoveIcon={onMoveIcon} logoSrc={logoSrc} />
        </div>
    </div>;
}

/* ---------- the page ---------- */

/* وضع طباعة/مشاركة من الرابط: #/tools/deck?print=1&d=<base64(settings+slides)>
   بيرسم الشرائح من غير ما يعتمد على مسودة محفوظة — بيستخدمه اختبار PDF، وبيبقى مشاركة عرض برابط. */
function deckFromUrl(): { deck: Draft | null; autoPrint: boolean; bad: boolean } {
    /* المعاملات ممكن تيجي قبل الـhash (؟print=1&d=…#/tools/deck) لأن الراوتر بيمسح أي
       query جوه الـhash ويرجّع المسار لـ#/. بنقرا الاتنين. */
    const hashQ = (typeof location !== 'undefined' ? location.hash.split('?')[1] : '') || '';
    const searchQ = (typeof location !== 'undefined' ? location.search.replace(/^\?/, '') : '') || '';
    const p = new URLSearchParams(searchQ || hashQ);
    const autoPrint = p.get('print') === '1';
    const d = p.get('d');
    if (!d) return { deck: null, autoPrint, bad: false };
    try {
        const j = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(d)))));
        if (j && j.settings && Array.isArray(j.slides) && j.slides.length) return { deck: j as Draft, autoPrint, bad: false };
    } catch { /* رابط تالف */ }
    return { deck: null, autoPrint, bad: true };
}

/* ابدأ من قالب جاهز: نوع العرض + نقاط الطالب، والأداة توزّعهم على أقسام القالب. */
function StarterPanel({ hasContent, onApply }: { hasContent: boolean; onApply: (slides: DeckSlide[]) => void }) {
    useLang();
    const lang = readLang();
    const [id, setId] = React.useState<StarterId>('project');
    const [points, setPoints] = React.useState('');
    const [ask, setAsk] = React.useState(false);
    const list = React.useMemo(() => points.split('\n').map((x) => x.trim()).filter(Boolean), [points]);
    const built = React.useMemo(() => buildFromStarter(id, lang, list), [id, lang, list]);

    const apply = () => {
        if (hasContent && !ask) { setAsk(true); return; }
        const stamp = Date.now().toString(36);
        onApply(built.map((b, i) => ({ id: `${stamp}${i}`, title: b.title, bullets: b.bullets })));
        setAsk(false);
    };

    return <details className="azu-dk-paste azu-dk-start">
        <summary>{t('deck.start')}</summary>
        <p className="azu-dk-note">{t('deck.start_note')}</p>
        <div className="azu-dk-startgrid" role="group" aria-label={t('deck.start')}>
            {STARTERS.map((st) => <button key={st.id} type="button" aria-pressed={id === st.id}
                className={`azu-dk-startbtn${id === st.id ? ' is-on' : ''}`} onClick={() => { setId(st.id); setAsk(false); }}>
                <b>{lang === 'ar' ? st.ar : st.en}</b>
                <span>{lang === 'ar' ? st.descAr : st.descEn}</span>
            </button>)}
        </div>
        <textarea dir="auto" rows={5} value={points} aria-label={t('deck.start_points')}
            placeholder={t('deck.start_ph')} onChange={(e) => { setPoints(e.target.value); setAsk(false); }} />
        <p className="azu-dk-note">{t('deck.start_count', { n: list.length, s: built.length })}</p>
        <button type="button" className="azu-dk-btn" onClick={apply}>{ask ? t('deck.start_confirm') : t('deck.start_apply')}</button>
    </details>;
}

function DeckMakerInner() {
    const lang = useLang();
    const loaded = React.useMemo(() => loadDraft(), []);
    const fromUrl = React.useMemo(() => deckFromUrl(), []);
    const draft = fromUrl.deck ?? loaded.draft;
    /* الغلاف الفاضي الحقيقي: مش بناخده من الحالة الحالية، لأن المسودة المحفوظة
       بترجع بنفس بيانات الغلاف فتخلي «عرض جديد» يبدأ بعرض قديم. */
    const blankSettings = (): DeckSettings => ({
        title: '', subtitle: '', author: '', date: today(readLang()),
        university: '', faculty: '', department: '', supervisor: '', refs: '',
        lang: readLang(), template: 'cream', font: 'office',
        progressive: false, numbers: true, closing: true, logo: true, logoMode: 'all', logoSz: 'md',
    });
    const [settings, setSettings] = React.useState<DeckSettings>(() => draft?.settings ?? blankSettings());
    const blank = React.useRef<DeckSettings>(blankSettings());
    const [newAsk, setNewAsk] = React.useState(false);
    const [slides, setSlides] = React.useState<DeckSlide[]>(() => (draft?.slides?.length ? draft.slides : starter()));
    const [paste, setPaste] = React.useState(draft?.paste ?? '');
    const [at, setAt] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    /* تصدير PDF: بنعرض كل الشرائح في حاوية طباعة مخفية وبعدين بنفتح حوار الطباعة،
       والنص بيفضل نص حقيقي (مش صورة) عشان يطلع منه PDF نضيف. */
    const [printing, setPrinting] = React.useState(false);
    /* اللوجو الدائري الشفاف نفسه اللي بيروح في الملف — صورة عادية عشان الطباعة. */
    const [logoCircle, setLogoCircle] = React.useState('');
    React.useEffect(() => { logoCircleData().then((d) => { if (d) setLogoCircle(d); }).catch(() => { /* الأيقونة العادية تكفي */ }); }, []);
    /* logoCircleData بترجع الصيغة اللي بيطلبها ملف بوربوينت (من غير data:)،
       ووسم <img> محتاج data: — من غيرها الصورة بتتكسر والطباعة بترسم أيقونة الصورة المكسورة. */
    const logoSrcUrl = logoCircle ? (logoCircle.startsWith('data:') ? logoCircle : `data:${logoCircle}`) : undefined;
    /* الشريط الثابت بيختفي وقت الكتابة عشان ما يغطّيش الحقل اللي بيتكتب فيه. */
    const [typing, setTyping] = React.useState(false);
    /* لو الشريط الثابت واقع فوق أي حقل، بينزل برة الشاشة — عشان ما يمنعش الضغط عليه
       وما يغطيهوش وهو ظاهر. بيرجع أول ما مفيش حقل تحته. */
    const [hideBar, setHideBar] = React.useState(false);
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; key: string; params?: Record<string, string | number> } | null>(null);
    /* Said once, when a saved draft had to be corrected so the page could open.
       The text is resolved at render, not at load: at load the site language may not
       be applied yet, and the message came out in English on an Arabic page. */
    const [notice, setNotice] = React.useState<boolean>(loaded.fixed);
    /* فشل حفظ المسودة (التخزين ملي أو مقفول) لازم يبان للطالب، ماينفعش يفضل فاكر إن شغله محفوظ. */
    const [saveFail, setSaveFail] = React.useState(false);

    const set = <K extends keyof DeckSettings>(k: K, v: DeckSettings[K]) => setSettings((s) => ({ ...s, [k]: v }));

    /* The byline date follows the deck language until the student writes their own. */
    const autoDate = React.useRef(true);
    React.useEffect(() => { if (autoDate.current) setSettings((s) => ({ ...s, date: today(s.lang) })); }, [settings.lang]);

    React.useEffect(() => {
        /* عرض جاي من رابط ما يكتبش فوق مسودة صاحبه. */
        if (fromUrl.deck) return;
        const d: Draft = { settings, slides, paste };
        try { localStorage.setItem(DRAFT, JSON.stringify(d)); setSaveFail(false); } catch { setSaveFail(true); }
    }, [settings, slides, paste]);

    /* شريحة فيها جدول أو رسم بس — من غير عنوان ولا نقط — شريحة كاملة وبتدخل البناء زي أي شريحة. */
    const filled = slides.filter((s) => s.title.trim() || bulletLines(s.bullets).length
        || (s.table && s.table.rows.length) || (s.chart && s.chart.rows.length)
        /* شريحة صورها بس شريحة كاملة: كانت بتتحسب فاضية فتتشال من البناء والملف. */
        || slideImages(s).length > 0 || (s.icons || []).length > 0);
    /* المفتاح لازم يشمل كل حاجة الشريحة بتتبني منها: الصورة والجدول والرسم والألوان.
       أي واحدة ناقصة معناها إن المعاينة والملف بيفضلوا على نسخة قديمة بعد التعديل. */
    const plan = React.useMemo(() => buildPlan(settings, filled), [settings, JSON.stringify(filled.map((f) => [f.title, f.bullets, f.notes, f.image, f.imageName, JSON.stringify(f.extra || []), f.imgShape, f.imgShadow, f.imgPos, f.imgCrop, f.imgSide, f.imgScale, f.table, f.chart, f.colors, JSON.stringify(f.icons || [])]))]);
    const cur = plan[Math.min(at, plan.length - 1)];
    /* عدّاد الخطوات: لما «كل ضغطة تطلّع نقطة» يبقى شغّال، الشريحة الواحدة بتطلع
       أكتر من خطوة في الخطة — لازم الطالب يعرف هو في خطوة كام من كام. */
    const stepInfo = React.useMemo(() => {
        const c = plan[Math.min(at, plan.length - 1)];
        if (!c || !c.srcId) return null;
        const grp = plan.filter((p) => p.srcId === c.srcId);
        if (grp.length < 2) return null;
        return { i: grp.indexOf(c) + 1, n: grp.length };
    }, [plan, at]);
    /* الشريحة النشطة في المعاينة = الشريحة اللي الكارت بتاعها. */
    const activeSrc = cur?.srcId;
    /* الضغط على الكارت بينقّل المعاينة على أول صفحة بتاعته (الشريحة ممكن تتقسم
       على أكتر من صفحة). الضغط على حقل أو زرار جوه الكارت مش بينقّل. */
    const jumpToSlide = (e: React.MouseEvent<HTMLDivElement>, id: string) => {
        const el = e.target as HTMLElement;
        if (el.closest('input, textarea, button, select, label, summary, details, a')) return;
        const i = plan.findIndex((p) => p.srcId === id);
        if (i >= 0) setAt(i);
    };

    React.useEffect(() => { if (fromUrl.autoPrint) setPrinting(true); }, []);


    React.useEffect(() => {
        if (!printing) return;
        /* في وضع الرابط بنسيب حاوية الطباعة موجودة: الطباعة الهيدلس (PDF) بتحتاج الـDOM
           وقت الطباعة نفسه، والزرار العادي بيقفلها بعد الحوار. */
        const id = setTimeout(async () => {
            /* نستنى الخطوط تتحمل قبل الطباعة: من غير كده الـPDF بيطلع بخط بديل. */
            try { await (document as Document & { fonts?: FontFaceSet }).fonts?.ready; } catch { /* بيكمل بالمتاح */ }
            try { window.print(); } catch { /* blocked */ }
            if (!fromUrl.autoPrint) setPrinting(false);
        }, 120);
        return () => clearTimeout(id);
    }, [printing, fromUrl.autoPrint]);

    /* اقتراح القالب بقواعد بسيطة على نوع المحتوى — اقتراح بس، مش تغيير تلقائي. */
    const suggested: TemplateId = React.useMemo(() => {
        const text = [settings.title, settings.subtitle, ...filled.map((f) => `${f.title} ${f.bullets}`)].join(' ').toLowerCase();
        const academic = /جامعة|كلية|قسم|بحث|رسالة|مشروع تخرج|أطروحة|مشرف|university|faculty|thesis|dissertation|supervisor/.test(text);
        const dataish = /بيانات|نتائج|جدول|رسم بياني|إحصاء|data|results|table|chart|statistic/.test(text);
        const many = plan.filter((p) => p.kind === 'body').length >= 14;
        if (academic) return 'neutral';
        if (dataish || many) return 'white';
        return 'cream';
    }, [settings.title, settings.subtitle, JSON.stringify(filled), plan.length]);

    React.useEffect(() => { if (at > plan.length - 1) setAt(Math.max(0, plan.length - 1)); }, [plan.length]);

    /* An error must not stay on screen after the student fixes what caused it. */
    React.useEffect(() => { setMsg((m) => (m && m.kind === 'err' ? null : m)); }, [settings, slides]);

    const patch = (id: string, p: Partial<DeckSlide>) => setSlides((all) => all.map((s) => (s.id === id ? { ...s, ...p } : s)));
    const move = (i: number, by: number) => setSlides((all) => {
        const j = i + by;
        if (j < 0 || j >= all.length) return all;
        const next = [...all];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });
    const remove = (id: string) => setSlides((all) => {
        if (all.length <= 1) return all;
        /* الحذف فوري زي ما هو، بس بنطلّع شريط «تراجع» واضح بدل ما نحبس المستخدم. */
        setUndoBar(true);
        return all.filter((s) => s.id !== id);
    });
    /* سحب الشريحة نفسها بترتيبها: مؤشر واحد بيشتغل بالماوس واللمس، والأزرار فاضلة موجودة. */
    const [dragIdx, setDragIdx] = React.useState<number | null>(null);
    const [overIdx, setOverIdx] = React.useState<number | null>(null);
    const reorder = (from: number, to: number) => setSlides((all) => {
        if (from === to || from < 0 || to < 0 || from >= all.length || to >= all.length) return all;
        const next = all.slice();
        const [it] = next.splice(from, 1);
        next.splice(to, 0, it);
        return next;
    });
    const startSlideDrag = (e: React.PointerEvent, i: number) => {
        if (e.button !== 0) return;
        e.preventDefault();
        setDragIdx(i);
        setOverIdx(i);
        const idxAt = (y: number) => {
            const cards = Array.from(document.querySelectorAll('[data-sidx]')) as HTMLElement[];
            for (const c of cards) {
                const r = c.getBoundingClientRect();
                if (y >= r.top && y <= r.bottom) return Number(c.dataset.sidx);
            }
            return null;
        };
        const mv = (ev: PointerEvent) => { const k = idxAt(ev.clientY); if (k !== null) setOverIdx(k); };
        const up = (ev: PointerEvent) => {
            window.removeEventListener('pointermove', mv);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
            const k = idxAt(ev.clientY);
            if (k !== null) reorder(i, k);
            setDragIdx(null);
            setOverIdx(null);
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
    };
    /* النقط الزيادة متنفعش تتشال في السكوت: بتتفتح في شريحة «(تابع)» بنفس العنوان. */
    const autoSplit = (id: string) => setSlides((all) => {
        const i = all.findIndex((s) => s.id === id);
        if (i < 0) return all;
        const src = all[i];
        const pts = pointLines(src.bullets);
        if (pts.length <= MAX_BULLETS) return all;
        const base = src.title.trim();
        const made: DeckSlide[] = [{ ...src, bullets: pts.slice(0, MAX_BULLETS).join('\n') }];
        let left = pts.slice(MAX_BULLETS);
        let k = 0;
        while (left.length) {
            k++;
            made.push({
                id: `${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`,
                title: base ? `${base} ${t('deck.cont')}` : t('deck.cont'),
                bullets: left.slice(0, MAX_BULLETS).join('\n'),
            });
            left = left.slice(MAX_BULLETS);
        }
        return [...all.slice(0, i), ...made, ...all.slice(i + 1)];
    });
    const addSlide = () => setSlides((all) => [...all, newSlide()]);
    /* نسخ الشريحة: نفس العنوان والنقط، بعدها مباشرة. */
    const duplicate = (id: string) => setSlides((all) => {
        const i = all.findIndex((s) => s.id === id);
        if (i < 0) return all;
        const copy: DeckSlide = { id: newSlide().id, title: all[i].title, bullets: all[i].bullets };
        return [...all.slice(0, i + 1), copy, ...all.slice(i + 1)];
    });

    /* تراجع وإعادة: بنحفظ لقطة قبل كل تعديل، والكتابة المتتابعة بتتجمّع في خطوة واحدة. */
    const past = React.useRef<{ settings: DeckSettings; slides: DeckSlide[] }[]>([]);
    const future = React.useRef<{ settings: DeckSettings; slides: DeckSlide[] }[]>([]);
    const lastSnap = React.useRef({ settings, slides });
    const lastPush = React.useRef(0);
    const [, bump] = React.useState(0);
    React.useEffect(() => {
        const prev = lastSnap.current;
        if (JSON.stringify(prev) === JSON.stringify({ settings, slides })) return;
        const now = Date.now();
        if (now - lastPush.current > 700) {
            past.current.push(prev);
            if (past.current.length > 80) past.current.shift();
            lastPush.current = now;
            bump((n) => n + 1);
        }
        future.current = [];
        lastSnap.current = { settings, slides };
    }, [settings, slides]);
    const undo = () => {
        const p = past.current.pop();
        if (!p) return;
        future.current.push({ settings, slides });
        lastSnap.current = p;
        setSettings(p.settings);
        setSlides(p.slides);
        bump((n) => n + 1);
    };
    const redo = () => {
        const f = future.current.pop();
        if (!f) return;
        past.current.push({ settings, slides });
        lastSnap.current = f;
        setSettings(f.settings);
        setSlides(f.slides);
        bump((n) => n + 1);
    };

    /* استيراد ملف: بنحوّله لمخطط نصي في مربع اللصق، والمستخدم بيراجعه قبل البناء. */
    const [importMsg, setImportMsg] = React.useState<string | null>(null);
    /* تقرير الاستيراد: اللي اتقري، والجداول اللي اتلقطت، واللي ما اتقريش. */
    const [importTables, setImportTables] = React.useState<ImportTables>([]);
    const importFromFile = async (f: File) => {
        setImportMsg(t('deck.import_working'));
        setImportTables([]);
        const r = await importFile(f);
        if (!r.ok) {
            setImportMsg(t(`deck.import_${r.reason}`));
            return;
        }
        setPaste(r.outline);
        setImportTables(r.tables);
        const sk = r.skipped;
        const notes: string[] = [];
        if (sk.images) notes.push(t('deck.import_sk_images', { n: sk.images }));
        if (sk.math) notes.push(t('deck.import_sk_math', { n: sk.math }));
        if (sk.flattened) notes.push(t('deck.import_sk_flat', { n: sk.flattened }));
        if (sk.pages) notes.push(t('deck.import_sk_pages', { n: sk.pages }));
        setImportMsg([
            t('deck.import_done', { h: r.headings, p: r.points }),
            r.tables.length ? t('deck.import_tables', { n: r.tables.length }) : '',
            r.truncated ? t('deck.import_trunc', { n: IMPORT_MAX_LINES }) : '',
            notes.length ? `${t('deck.import_skipped')} ${notes.join(' · ')}` : '',
        ].filter(Boolean).join(' '));
    };
    /* الجداول اللي اتلقطت من الملف: بقت شرائح جدول حقيقية بدل ما تتحول نقاط. */
    const importTableSlides = () => {
        if (!importTables.length) return;
        const made = importTables.map((tb, i) => {
            const rows = tb.rows.slice(0, TABLE_MAX_ROWS).map((r) => r.slice(0, TABLE_MAX_COLS));
            const cols = Math.max(TABLE_MIN_COLS, ...rows.map((r) => r.length));
            return {
                id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
                title: t('deck.table_slide', { n: i + 1 }),
                bullets: '',
                table: { header: true, rows: rows.map((r) => Array.from({ length: cols }, (_, j) => r[j] ?? '')) },
            };
        });
        setSlides((prev) => [...prev, ...made]);
        setImportTables([]);
        bump((n) => n + 1);
        setMsg({ kind: 'ok', key: 'deck.import_tables_done', params: { n: made.length } });
    };
    const importOutline = () => {
        const parsed = parseOutline(paste);
        if (!parsed.length) return;
        setSlides(parsed.map((p) => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: p.title, bullets: p.bullets.join('\n') })));
        setPaste('');
        setAt(0);
        setMsg(null);
    };

    /* صورة الشريحة: بتتصغّر في المتصفح قبل التخزين (أقصى عرض 1400 بكسل، JPEG)
       عشان المسودة المحفوظة ما تتقلش وتضرب سقف التخزين. */
    /* تصغير الصورة قبل التخزين: أقصى عرض ١٤٠٠ بكسل، JPEG ٠.٨٢ — نفس سياسة الحساب. */
    const shrinkToDataUrl = (file: File): Promise<string | null> => new Promise((resolve) => {
        if (!file || !file.type.startsWith('image/')) { resolve(null); return; }
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxW = 1400;
                const scale = Math.min(1, maxW / img.width);
                const c = document.createElement('canvas');
                c.width = Math.round(img.width * scale);
                c.height = Math.round(img.height * scale);
                const ctx = c.getContext('2d');
                if (!ctx) { resolve(null); return; }
                ctx.drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = () => resolve(null);
            img.src = String(reader.result);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
    });
    const setCrop = (id: string, which: number | 'p', crop: DeckCrop | undefined) => {
        setSlides((prev) => prev.map((sl) => {
            if (sl.id !== id) return sl;
            if (which === 'p') return { ...sl, imgCrop: crop };
            return { ...sl, extra: (sl.extra || []).map((e, i) => (i === which ? { ...e, crop } : e)) };
        }));
        bump((n) => n + 1);
    };
    const setName = (id: string, which: number | 'p', name: string) => {
        setSlides((prev) => prev.map((sl) => {
            if (sl.id !== id) return sl;
            if (which === 'p') return { ...sl, imageName: name.slice(0, IMAGE_NAME_MAX) };
            return { ...sl, extra: (sl.extra || []).map((e, i) => (i === which ? { ...e, name: name.slice(0, IMAGE_NAME_MAX) } : e)) };
        }));
        bump((n) => n + 1);
    };
    const removeExtraImage = (id: string, idx: number) => {
        setSlides((prev) => prev.map((sl) => (sl.id === id ? { ...sl, extra: (sl.extra || []).filter((_, i) => i !== idx) } : sl)));
        bump((n) => n + 1);
    };
    /* الصورة الأولى بتروح للحقل الأساسي، والباقي لـextra — لحد ٣ صور، وكل واحدة لازم اسم
       (بيتبدأ باسم الملف والطالب يعدّله). */
    const addImage = async (id: string, file: File) => {
        const data = await shrinkToDataUrl(file);
        if (!data) return;
        const nm = nameFromFile(file.name);
        setSlides((prev) => prev.map((sl) => {
            if (sl.id !== id) return sl;
            if (!sl.image) return { ...sl, image: data, imagePath: undefined, imageName: nm };
            const extra = [...(sl.extra || [])];
            if (1 + extra.length >= MAX_SLIDE_IMAGES) return sl;
            extra.push({ src: data, name: nm });
            return { ...sl, extra };
        }));
        bump((n) => n + 1);
    };
    /* اسم ناقص = مفيش حفظ ولا تصدير. بيرجع أول شريحة فيها صورة من غير اسم. */
    const missingName = (): { page: number; slideId: string } | null => {
        for (let i = 0; i < slides.length; i++) {
            const sl = slides[i];
            if (sl.image && !imgName(sl.imageName)) return { page: i + 1, slideId: sl.id };
            for (const e of sl.extra || []) if (e.src && !imgName(e.name)) return { page: i + 1, slideId: sl.id };
        }
        return null;
    };

    /* جدول الشريحة: خلايا نصية بس، بحد أقصى ٦ أعمدة و١٠ صفوف. */
    const newTable = (): DeckTable => ({ header: true, rows: [['', '', ''], ['', '', ''], ['', '', '']] });
    const setTable = (id: string, tb: DeckTable | undefined) => patch(id, { table: cleanTable(tb) });
    const setCell = (id: string, tb: DeckTable, ri: number, ci: number, v: string) => {
        setTable(id, { ...tb, rows: tb.rows.map((r, i) => (i === ri ? r.map((c, j) => (j === ci ? v : c)) : r)) });
    };
    const addRow = (id: string, tb: DeckTable) => {
        if (tb.rows.length >= TABLE_MAX_ROWS) return;
        setTable(id, { ...tb, rows: [...tb.rows, tb.rows[0].map(() => '')] });
    };
    const setNumFmt = (id: string, tb: DeckTable, f: Partial<DeckNumFmt>) => {
        const cur = tb.numFmt || { dec: 2, sep: false };
        setTable(id, { ...tb, numFmt: { ...cur, ...f } });
    };
    /* لون خلية واحدة: نفس اللون تاني بيشيله (توجل)، عشان ما يحتاجش زر مسح لكل حاجة. */
    const toggleCellStyle = (id: string, tb: DeckTable, r: number, c: number, k: 'fill' | 'ink', v: string) => {
        const key = `${r},${c}`;
        const cells = { ...(tb.cells || {}) };
        const cur = { ...(cells[key] || {}) } as Record<string, string>;
        if (cur[k] === v) delete cur[k]; else cur[k] = v;
        if (cur.fill || cur.ink) cells[key] = cur as DeckCellStyle; else delete cells[key];
        setTable(id, { ...tb, cells: Object.keys(cells).length ? cells : undefined });
    };
    const clearCellStyle = (id: string, tb: DeckTable, r: number, c: number) => {
        const cells = { ...(tb.cells || {}) };
        delete cells[`${r},${c}`];
        setTable(id, { ...tb, cells: Object.keys(cells).length ? cells : undefined });
    };
    const addCol = (id: string, tb: DeckTable) => {
        if (tb.rows[0].length >= TABLE_MAX_COLS) return;
        setTable(id, { ...tb, rows: tb.rows.map((r) => [...r, '']) });
    };
    const delRow = (id: string, tb: DeckTable, ri: number) => {
        if (tb.rows.length <= TABLE_MIN_ROWS) return;
        setTable(id, { ...tb, rows: tb.rows.filter((_, i) => i !== ri) });
    };
    const setColor = (id: string, k: keyof SlideColors, v: string) => {
        const cur = slides.find((x) => x.id === id)?.colors || {};
        patch(id, { colors: cleanColors({ ...cur, [k]: v }) });
    };
    /* الرسم الجديد بيبدأ بصفوف فيها أرقام باينة: رسم كله أصفار بيبان كأنه مشتغلش،
       والطالب مش بيعرف منين يبدأ. الأسماء والأرقام دي مجرد بداية بيتغيّرها. */
    const newChart = (): DeckChart => ({ type: 'bar', title: '', rows: [
        { label: '1', value: 10 }, { label: '2', value: 20 }, { label: '3', value: 15 }] });
    const setChart = (id: string, c: DeckChart | undefined) => patch(id, { chart: cleanChart(c) });
    const setChartRow = (id: string, c: DeckChart, ri: number, v: { label?: string; value?: number }) => {
        setChart(id, { ...c, rows: c.rows.map((r, i) => (i === ri ? { ...r, ...v } : r)) });
    };
    const addChartRow = (id: string, c: DeckChart) => {
        if (c.rows.length >= CHART_MAX_ROWS) return;
        setChart(id, {
            ...c,
            rows: [...c.rows, { label: '', value: 0 }],
            ...(c.series ? { series: c.series.map((sr) => ({ ...sr, values: [...sr.values, 0] })) } : {}),
        });
    };
    const delChartRow = (id: string, c: DeckChart, ri: number) => {
        if (c.rows.length <= CHART_MIN_ROWS) return;
        setChart(id, {
            ...c,
            rows: c.rows.filter((_, i) => i !== ri),
            ...(c.series ? { series: c.series.map((sr) => ({ ...sr, values: sr.values.filter((_, i) => i !== ri) })) } : {}),
        });
    };
    /* سلسلة بيانات زيادة: نفس صفوف الشريحة بقيم تانية — للمقارنة (قبل/بعد، مجموعتين). */
    const addSeries = (id: string, c: DeckChart) => {
        const have = 1 + (c.series?.length || 0);
        if (have >= CHART_MAX_SERIES || c.type === 'pie') return;
        setChart(id, { ...c, series: [...(c.series || []), { name: String(have + 1), values: c.rows.map(() => 0) }] });
    };
    const delSeries = (id: string, c: DeckChart, si: number) => {
        setChart(id, { ...c, series: (c.series || []).filter((_, i) => i !== si) });
    };
    const setSeriesName = (id: string, c: DeckChart, si: number, name: string) => {
        setChart(id, { ...c, series: (c.series || []).map((sr, i) => (i === si ? { ...sr, name } : sr)) });
    };
    const setSeriesValue = (id: string, c: DeckChart, si: number, ri: number, value: number) => {
        setChart(id, {
            ...c,
            series: (c.series || []).map((sr, i) => (i === si ? { ...sr, values: sr.values.map((v, j) => (j === ri ? value : v)) } : sr)),
        });
    };
    const delCol = (id: string, tb: DeckTable, ci: number) => {
        if (tb.rows[0].length <= TABLE_MIN_COLS) return;
        setTable(id, { ...tb, rows: tb.rows.map((r) => r.filter((_, j) => j !== ci)) });
    };

    /* أي شريحة معروضة بتحمل نفس صورة المصدر، فبنرجّع التعديل لصاحبها. */
    /* الأشكال العلمية: إضافة ومسح وحجم وسحب. */
    const addIcon = (id: string, icon: string) => {
        setSlides((prev) => prev.map((sl) => {
            if (sl.id !== id) return sl;
            const list = sl.icons || [];
            if (list.length >= 8) return sl;
            const g = clampIcon({ x: 90, y: 140, w: 90 });
            return { ...sl, icons: [...list, { id: `ic-${Date.now().toString(36)}-${list.length}`, icon, ...g }] };
        }));
        bump((n) => n + 1);
    };
    const patchIcon = (id: string, iconId: string, v: Partial<DeckIcon>) => {
        setSlides((prev) => prev.map((sl) => {
            if (sl.id !== id) return sl;
            return { ...sl, icons: (sl.icons || []).map((i) => (i.id === iconId ? { ...i, ...v, ...clampIcon({ ...i, ...v }) } : i)) };
        }));
        bump((n) => n + 1);
    };
    const removeIcon = (id: string, iconId: string) => {
        setSlides((prev) => prev.map((sl) => (sl.id === id ? { ...sl, icons: (sl.icons || []).filter((i) => i.id !== iconId) } : sl)));
        bump((n) => n + 1);
    };
    const moveIcon = React.useCallback((iconId: string, v: { x: number; y: number }) => {
        setSlides((list) => list.map((sl) => {
            if (!(cur && cur.icons && cur.icons.some((i) => i.id === iconId))) return sl;
            return { ...sl, icons: (sl.icons || []).map((i) => (i.id === iconId ? { ...i, ...clampIcon({ ...i, ...v }) } : i)) };
        }));
        bump((n) => n + 1);
    }, [cur]);

    const moveImage = React.useCallback((v: ImgPos) => {
        setSlides((list) => list.map((sl) => {
            if (!(cur && sl.image && cur.image === sl.image)) return sl;
            const base = imgShapeOf(sl.imgShape) === 'circle' ? 295 : 405;
            const w = Math.max(120, Math.min(900, v.w ?? sl.imgPos?.w ?? base));
            const h = w * (295 / base);
            /* الحد بيتحسب هنا كمان، مش في السحب بس، فالصورة ما تطلعش برّه الشريحة في أي حال. */
            const x = Math.max(0, Math.min(1000 - w, Math.round(v.x ?? sl.imgPos?.x ?? 0)));
            const maxY = 562 - h;
            let y = Math.max(92, Math.min(maxY, Math.round(v.y ?? sl.imgPos?.y ?? 0)));
            /* الركن اللي فيه الشعار محجوز: الصورة بتتحرك فوقه مش عليه. */
            const logoX0 = 1000 - 45 - 70, logoY0 = 562 - 30 - 70;
            if (x + w > logoX0 && y + h > logoY0 && maxY >= logoY0 - h) y = Math.max(92, logoY0 - h);
            return { ...sl, imgPos: { ...sl.imgPos, ...v, x, y, w } };
        }));
    }, [cur]);

    const reset = () => { rememberSaved(null); setSettings((s) => ({ ...s, title: '', subtitle: '', author: '', university: '', faculty: '', department: '', supervisor: '', refs: '' })); setSlides(starter()); setPaste(''); setAt(0); setMsg(null); };

    /* الملف الجاهز بيفضل متاح كرابط حقيقي الطالب يدوس عليه بنفسه.
       التنزيل بالكود (a.click) بيتلغى على أندرويد ومتصفحات التطبيقات، وكمان كان
       بيتمسح بعد 5 ثواني والرابط بيتشال من الصفحة على طول — فالتنزيل كان بيفشل. */
    const [file, setFile] = React.useState<{ url: string; name: string; blob: Blob; size: number } | null>(null);
    /* الملف بيتولّد في المتصفح، لكن في متصفحات التطبيقات (واتساب/فيسبوك/إنستجرام)
       ضغطة التنزيل بتتبلع من غير أي رسالة، فالطالب بيشوف «الملف جاهز» ومفيش ملف.
       بنقولها صريحة وبنطلّعه للمتصفح بدل ما نسيبها تخبط. */
    const inApp = (() => {
        const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent || '';
        return /(FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|WhatsApp|; wv\))/i.test(ua);
    })();
    const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
    const readyRef = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
        /* الملف بيظهر فوق شريط الأزرار، ولو الطالب واقف تحت في المحرر مش بيشوفه. */
        if (!file || !readyRef.current) return;
        try { readyRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* متصفح قديم */ }
    }, [file]);
    const oldUrl = React.useRef<string>('');
    const anchorRef = React.useRef<HTMLAnchorElement | null>(null);

    const dropFile = React.useCallback(() => {
        if (oldUrl.current) { URL.revokeObjectURL(oldUrl.current); oldUrl.current = ''; }
        setFile(null);
    }, []);
    React.useEffect(() => () => { if (oldUrl.current) URL.revokeObjectURL(oldUrl.current); }, []);

    /* فحص التباين: بيشتغل قبل التصدير، وبيوقف مرة واحدة بس لو فيه مشكلة — الطالب
       يقدر يصلّح أو يكمّل وهو عارف. */
    const [contrast, setContrast] = React.useState<ContrastIssue[] | null>(null);
    /* فحص الجودة: بيطلع قبل التصدير، وبيمنع مرة واحدة بس — الطالب يصلّح أو يكمّل وهو عارف. */
    const [quality, setQuality] = React.useState<QualityIssue[] | null>(null);
    /* معاينة كاملة: نفس الشرائح بمقاس أكبر على الشاشة كلها، بتقليب بالكيبورد أو الأزرار. */
    const [full, setFull] = React.useState(false);
    React.useEffect(() => {
        if (!full) return;
        /* الصفحة اللي ورا المعاينة ما تتسحبش وهي مفتوحة. */
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { setFull(false); return; }
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
                e.preventDefault(); setAt((v) => Math.min(plan.length - 1, v + 1));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
                e.preventDefault(); setAt((v) => Math.max(0, v - 1));
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [full, plan.length]);
    /* نسخ تنسيق شريحة: بنشيل الألوان وخيارات الصورة من شريحة ونحطهم على غيرها. */
    const [fmtClip, setFmtClip] = React.useState<{ colors?: SlideColors; imgShape?: ImgShape; imgShadow?: number } | null>(null);
    const [iconGroup, setIconGroup] = React.useState<IconGroup>('chem');
    /* تحديد أكتر من شريحة وتطبيق تنسيق شريحة واحدة عليهم كلهم. */
    const [sel, setSel] = React.useState<string[]>([]);
    const toggleSel = (id: string) => setSel((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    const applyFmtToSel = () => {
        const src = slides.find((x) => x.id === cur?.srcId);
        if (!src || !sel.length) return;
        setSlides((prev) => prev.map((sl) => (sel.includes(sl.id) ? {
            ...sl,
            colors: src.colors, imgShape: src.imgShape, imgShadow: src.imgShadow,
            /* تخطيط الصور بيتنقل بس لشريحة فيها صور — غير كده النص بيتزنق بلا سبب. */
            ...(sl.image || (sl.extra && sl.extra.length) ? { imgSide: src.imgSide, imgScale: src.imgScale } : {}),
        } : sl)));
        bump((n) => n + 1);
        setMsg({ kind: 'ok', key: 'deck.fmt_applied', params: { n: sel.length } });
    };
    /* الخلية المختارة للّون: آخر خانة اتضغط عليها في الجدول. */
    const [cellSel, setCellSel] = React.useState<{ id: string; r: number; c: number } | null>(null);
    const auditContrast = (): ContrastIssue[] => {
        const tpl = tplOf(settings.template);
        const out: ContrastIssue[] = [];
        const seen = new Set<string>();
        const check = (p: PlanSlide, field: ContrastIssue['field'], fg: string, bg: string) => {
            const ratio = contrastRatio(fg, bg);
            if (ratio >= 4.5) return;
            const key = `${p.srcId || p.page}|${field}|${fg}|${bg}`;
            if (seen.has(key)) return;
            seen.add(key);
            out.push({ page: p.page + 1, slideId: p.srcId || '', field, ratio, need: 4.5, ink: fg, bg, suggested: fixInk(fg, bg, 4.5) });
        };
        for (const p of plan) {
            if (p.kind !== 'body') continue;
            const bg = p.colors?.bg || tpl.bg;
            const ink = p.colors?.ink || tpl.ink;
            const acc = p.colors?.accent || tpl.accent;
            /* نفس اللون اللي بيتكتب فعلًا في الملف: عنوان الشريط بلون الشريط، النقطة المميزة
               بلون التمييز، ورأس الجدول على لون التمييز. القياس على ink بس كان بيطلّع تنبيه
               على شريحة كل نصها الظاهر مقروء. */
            const band = p.colors?.bg && tpl.band === tpl.bg ? bg : tpl.band;
            if (p.title.trim()) {
                if (band !== bg) check(p, 'band', tpl.bandInk, band);
                else check(p, 'ink', ink, bg);
            }
            /* ink بيتقاس بس لو فعلًا مكتوب على الشريحة: نقط عادية أو صفوف جدول. شريحة كل
               نقطها مميزة (وضع الضغطة) وعنوانها على الشريط مش بتستخدم ink خالص. */
            const plainBullet = p.bullets.some((b) => !b.hot);
            const tableBody = !!(p.table && p.table.rows.length > (p.table.header ? 1 : 0));
            if (plainBullet || tableBody || (p.title.trim() && band === bg)) check(p, 'ink', ink, bg);
            if (p.bullets.some((b) => b.hot)) check(p, 'accent', acc, bg);
            if (p.table?.header) check(p, 'band', tpl.bandInk, acc);
        }
        return out;
    };
    const fixContrast = () => {
        if (!contrast) return;
        const inks = new Map<string, string>();
        const accs = new Map<string, string>();
        for (const c of contrast) {
            if (!c.slideId) continue;
            if (c.field === 'ink') inks.set(c.slideId, c.suggested);
            else if (c.field === 'accent') accs.set(c.slideId, c.suggested);
        }
        setSlides((prev) => prev.map((sl) => {
            const ink = inks.get(sl.id);
            const accent = accs.get(sl.id);
            if (!ink && !accent) return sl;
            return { ...sl, colors: { ...(sl.colors || {}), ...(ink ? { ink } : {}), ...(accent ? { accent } : {}) } };
        }));
        bump((n) => n + 1);
        setContrast(null);
        setMsg({ kind: 'ok', key: 'deck.contrast_done' });
    };

    const onBuild = async () => {        if (!contrast) {
            const issues = auditContrast();
            if (issues.length) { setContrast(issues); return; }
        }
        setContrast(null);

        if (!settings.title.trim()) { setMsg({ kind: 'err', key: 'deck.err_title' }); return; }
        const missBuild = missingName();
        if (missBuild) { setMsg({ kind: 'err', key: 'deck.image_name_required_page', params: { n: missBuild.page } }); return; }
        if (!filled.length) { setMsg({ kind: 'err', key: 'deck.err_empty' }); return; }
        /* مفيش سقف لعدد الصفحات: الحد الحقيقي هو حجم بيانات العرض (٢٥٦ ك.ب). */
        if (!quality) {
            const q = [...checkEmptyCards(slides, plan), ...checkPlan(plan), ...checkAcademic(plan, slides, !!settings.refs.trim())];
            const imgs = (await checkImages(slides)).map((x) => ({ ...x, page: (plan.find((p) => p.srcId === x.slideId)?.page ?? 0) + 1 }));
            const all = [...q, ...imgs];
            if (all.length) { setQuality(all); return; }
        }
        setBusy(true); setMsg(null); setNotice(false);
        try {
            const { blob, fileName } = await exportPptx(plan, settings);
            /* النوع لازم يكون بتاع باور بوينت: ملف بنوع فاضي بيتفتح غلط على أندرويد. */
            const typed = new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
            if (oldUrl.current) URL.revokeObjectURL(oldUrl.current);
            const url = URL.createObjectURL(typed);
            oldUrl.current = url;
            setFile({ url, name: fileName, blob: typed, size: typed.size });
            setMsg({ kind: 'ok', key: 'deck.ok', params: { f: fileName } });
            /* على الديسكتوب بنحاول التنزيل التلقائي كمان؛ على الموبايل الطالب بيدوس بنفسه
               لأن أندرويد بيرفض التنزيل اللي مش جاي من لمسة حقيقية. */
            if (!narrow && anchorRef.current) anchorRef.current.click();
        } catch {
            setMsg({ kind: 'err', key: 'deck.err_fail' });
        }
        setBusy(false);
    };

    /* ---------- حفظ العرض في الحساب ---------- */
    const session = useAuth();
    const signedIn = !!session;
    const [saving, setSaving] = React.useState(false);
    /* العرض المحفوظ بيفضل مربوط بالصف بتاعه بعد ما الصفحة تتقفل وتتفتح، وإلا الحفظ
       الجاي بيعمل عرض تاني بدل ما يحدّث نفسه. */
    const SAVED_KEY = 'azu.deck.saved';
    const [savedId, setSavedId] = React.useState<string | null>(() => {
        try { return localStorage.getItem(SAVED_KEY) || null; } catch { return null; }
    });
    const rememberSaved = React.useCallback((id: string | null) => {
        setSavedId(id);
        try { if (id) localStorage.setItem(SAVED_KEY, id); else localStorage.removeItem(SAVED_KEY); } catch { /* التخزين المحلي مقفول */ }
    }, []);
    const [decks, setDecks] = React.useState<SavedDeck[]>([]);
    const [localDrafts, setLocalDrafts] = React.useState<LocalDraft[]>(() => readLocalDrafts());
    const [undoBar, setUndoBar] = React.useState(false);
    const [decksBusy, setDecksBusy] = React.useState(false);
    const [deckMsg, setDeckMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [usage, setUsage] = React.useState<number | null>(null);
    const [confirmDel, setConfirmDel] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (!signedIn) { setUsage(null); setDecks([]); return; }
        imageUsage().then(setUsage).catch(() => setUsage(null));
    }, [signedIn]);

    const storeErr = (e: unknown) => {
        const code = e instanceof DeckStoreError ? e.code : 'fail';
        if (code === 'cap') return t('deck.err_cap');
        if (code === 'size') return t('deck.err_size');
        if (code === 'no-session') return t('deck.save_signin');
        if (code === 'offline') return t('deck.err_offline');
        return t('deck.err_save');
    };

    const onSaveDeck = async (): Promise<boolean> => {
        /* مش مسجل دخول: نقول له صريح بدل ما الزرار ما يعملش حاجة من غير أي رسالة. */
        if (!signedIn) { setDeckMsg({ kind: 'err', text: t('deck.save_signin') }); return false; }
        if (saving) return false;
        if (!settings.title.trim()) { setMsg({ kind: 'err', key: 'deck.err_title' }); return false; }
        const missSave = missingName();
        if (missSave) { setDeckMsg({ kind: 'err', text: t('deck.image_name_required_page', { n: missSave.page }) }); return false; }
        if (!filled.length) { setMsg({ kind: 'err', key: 'deck.err_empty' }); return false; }
        setSaving(true); setDeckMsg(null);
        try {
            const r = await saveDeck(settings, slides, savedId);
            rememberSaved(r.id);
            /* الشرائح بترجع وفيها مسار كل صورة اترفعت، عشان الحفظ التاني ما يرفعهاش تاني. */
            setSlides(r.slides);
            setDeckMsg({ kind: 'ok', text: t('deck.saved_ok') });
            imageUsage().then(setUsage).catch(() => { /* العدّاد بيتحدّث في المرة الجاية */ });
            listDecks().then(setDecks).catch(() => { /* القائمة بتتحدّث لما تفتحها */ });
            listVersions(r.id).then(setVers).catch(() => { /* الإصدارات بتتحدّث لما تفتحها */ });
            setSaving(false);
            return true;
        } catch (e) { setDeckMsg({ kind: 'err', text: storeErr(e) }); }
        setSaving(false);
        return false;
    };

    /* مسودة على الجهاز: نسخة كاملة من الشغل الحالي، تفضل بعد ما نبدأ عرض جديد. */
    const saveLocalDraft = () => {
        const list = readLocalDrafts();
        const d: LocalDraft = { id: `${Date.now()}`, title: settings.title.trim() || t('deck.untitled'), at: Date.now(), settings, slides };
        const next = [d, ...list].slice(0, 10);
        writeLocalDrafts(next);
        setLocalDrafts(next);
    };

    /* عرض جديد: بنرجع للحالة الفاضية اللي بدأ بيها المحرر، من غير ما نلمس أي عرض محفوظ. */
    const onNewDeck = () => {
        setSettings(blank.current);
        setSlides(starter());
        setSavedId(null);
        setDeckMsg(null);
        setMsg(null);
        setAt(0);
    };

    const loadDeckList = async () => {
        if (!signedIn) return;
        setDecksBusy(true);
        try { setDecks(await listDecks()); } catch (e) { setDeckMsg({ kind: 'err', text: storeErr(e) }); }
        setDecksBusy(false);
    };

    const onOpenDeck = async (id: string) => {
        setDecksBusy(true);
        try {
            const d = await openDeck(id);
            setSettings(d.settings);
            setSlides(d.slides);
            rememberSaved(id);
            setAt(0);
            bump((n) => n + 1);
            setDeckMsg({ kind: 'ok', text: t('deck.opened_ok') });
        } catch (e) { setDeckMsg({ kind: 'err', text: storeErr(e) }); }
        setDecksBusy(false);
    };

    const onDeleteDeck = async (id: string) => {
        /* المسح خطوتين: ضغطة بتسأل، والتانية بتمسح — زي تأكيد استبدال الشرائح. */
        if (confirmDel !== id) { setConfirmDel(id); return; }
        setDecksBusy(true);
        try {
            await deleteDeck(id);
            setDecks((list) => list.filter((x) => x.id !== id));
            if (savedId === id) rememberSaved(null);
            setConfirmDel(null);
            setDeckMsg({ kind: 'ok', text: t('deck.deleted_ok') });
            imageUsage().then(setUsage).catch(() => {});
        } catch (e) { setDeckMsg({ kind: 'err', text: storeErr(e) }); }
        setDecksBusy(false);
    };

    /* ---------- المساعد الذكي (اختياري، منفصل عن إنشاء العرض) ---------- */
    const AI_ENDPOINT = `${WORKER_BASE}/deck-ai`;
    const [ai, setAi] = React.useState<{ left: number | null; cap: number }>({ left: null, cap: 20 });
    const [aiAsk, setAiAsk] = React.useState('');
    const [aiAns, setAiAns] = React.useState('');
    const [aiErr, setAiErr] = React.useState('');
    const [aiBusy, setAiBusy] = React.useState(false);
    /* نفس المفتاح لحد ما السؤال يتغيّر: إعادة المحاولة بعد قطع الشبكة ما بتخصمش
       رصيد تاني ولا بتنفّذ الطلب مرتين. */
    const aiReq = React.useRef<{ ask: string; id: string }>({ ask: '', id: '' });
    const aiReqId = (ask: string) => {
        if (aiReq.current.ask !== ask) {
            aiReq.current = { ask, id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` };
        }
        return aiReq.current.id;
    };
    const loadAi = async () => {
        try {
            const r = await fetch(AI_ENDPOINT, { method: 'GET' });
            const d = await r.json().catch(() => null);
            if (r.ok && d && typeof d.left === 'number') setAi({ left: d.left, cap: Number(d.cap) || 20 });
            else setAi((v) => ({ ...v, left: null }));
        } catch { setAi((v) => ({ ...v, left: null })); }
    };
    const askAi = async () => {
        if (aiBusy || aiAsk.trim().length < 4) return;
        setAiBusy(true); setAiErr(''); setAiAns('');
        try {
            const outline = filled.map((f) => `- ${f.title || '—'}\n${f.bullets}`).join('\n').slice(0, 4000);
            const r = await fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ask: aiAsk.trim(), outline, reqId: aiReqId(aiAsk.trim()) }) });
            const d = await r.json().catch(() => null);
            if (!r.ok || !d || typeof d.answer !== 'string') {
                setAiErr(r.status === 401 ? t('deck.ai_signin') : r.status === 429 ? t('deck.ai_cap') : t('deck.ai_fail'));
                if (d && typeof d.left === 'number') setAi({ left: d.left, cap: Number(d.cap) || 20 });
            } else {
                setAiAns(d.answer);
                if (typeof d.left === 'number') setAi({ left: d.left, cap: Number(d.cap) || 20 });
            }
        } catch { setAiErr(t('deck.ai_fail')); }
        setAiBusy(false);
    };

    /* ---------- الإصدارات ---------- */
    const [vers, setVers] = React.useState<{ versions: DeckVersion[]; bytes: number } | null>(null);
    const [versBusy, setVersBusy] = React.useState(false);
    const [confirmVer, setConfirmVer] = React.useState<number | null>(null);
    const loadVersions = async () => {
        if (!savedId) { setVers(null); return; }
        setVersBusy(true);
        try { setVers(await listVersions(savedId)); } catch { setVers(null); }
        setVersBusy(false);
    };
    const onRestore = async (seq: number) => {
        if (!savedId || versBusy) return;
        if (confirmVer !== seq) { setConfirmVer(seq); return; }
        setConfirmVer(null); setVersBusy(true);
        try {
            const d = await restoreVersion(savedId, seq);
            setSettings(d.settings);
            setSlides(d.slides);
            setAt(0);
            bump((n) => n + 1);
            setDeckMsg({ kind: 'ok', text: t('deck.version_restored', { n: seq }) });
        } catch { setDeckMsg({ kind: 'err', text: t('deck.version_fail') }); }
        setVersBusy(false);
    };

    const deckDate = (iso: string) => {
        try {
            return new Date(iso).toLocaleDateString(settings.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch { return ''; }
    };

    const shareFile = async () => {
        if (!file) return;
        const f = new File([file.blob], file.name, { type: file.blob.type });
        try {
            if (navigator.canShare && navigator.canShare({ files: [f] })) {
                await navigator.share({ files: [f], title: settings.title.trim() || file.name });
            }
        } catch { /* المستخدم قفل المشاركة */ }
    };
    const canShare = !!file && typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [new File([file.blob], file.name, { type: file.blob.type })] });

    const TPL: { id: TemplateId; k: string }[] = [
        { id: 'cream', k: 'deck.tpl.cream' }, { id: 'white', k: 'deck.tpl.white' },
        { id: 'dark', k: 'deck.tpl.dark' }, { id: 'graphite', k: 'deck.tpl.graphite' },
        { id: 'neutral', k: 'deck.tpl.neutral' },
    ];
    /* زرار خط واحد — مستخدم في مجموعتين: خطوط على أي جهاز، وخطوط محتاجة تثبيت. */
    const fontBtn = (id: FontId) => (
        <button key={id} type="button"
            className={settings.font === id ? 'azu-dk-fontbtn on' : 'azu-dk-fontbtn'}
            style={{ fontFamily: FONTS[id].css }}
            aria-pressed={settings.font === id}
            onClick={() => set('font', id)}>
            <span className="azu-dk-fsamp">{t('deck.font_sample')}</span>
            <span className="azu-dk-fname" style={{ fontFamily: 'inherit', opacity: 0.7, fontSize: 11 }}>
                {id === 'office' ? t('deck.font.office') : FONTS[id].head}
            </span>
        </button>
    );

    /* على الموبايل زرار التوليد بيتعلق تحت الشاشة. الأداة جوه حاوية عليها transform،
       وده بيمنع position:fixed، فبنطلّع الزرار لجسم الصفحة نفسه. */
    const [narrow, setNarrow] = React.useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);

    React.useEffect(() => {
        if (!narrow) return;
        const check = () => {
            const bar = document.querySelector('.azu-dk-actions');
            if (!bar) return;
            const b = bar.getBoundingClientRect();
            if (!b.height) return;
            const els = document.querySelectorAll('.azu-dk-page input, .azu-dk-page textarea, .azu-dk-page select, .azu-dk-page .azu-dk-btn');
            let hit = false;
            for (const el of Array.from(els)) {
                const r = el.getBoundingClientRect();
                if (r.height && r.bottom > b.top + 4 && r.top < b.bottom - 4) { hit = true; break; }
            }
            setHideBar(hit);
        };
        check();
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('resize', check);
        const id = window.setInterval(check, 700);
        return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); window.clearInterval(id); };
    }, [narrow, plan.length]);
    React.useEffect(() => {
        const mq = window.matchMedia('(max-width: 1023px)');
        const on = () => setNarrow(mq.matches);
        mq.addEventListener('change', on);
        return () => mq.removeEventListener('change', on);
    }, []);

    const actionsInner = <>
            {/* المعاينة الكاملة بتتحقن في body: جوّه الصفحة فيه أسلاف بـtransform،
                وده بيخلّي position:fixed يتحسب بالنسبة لهم مش للشاشة. */}
            {full ? createPortal(<div className="azu-dk-fullview" role="dialog" aria-modal="true" aria-label={t('deck.full')} dir="auto">
                <div className="azu-dk-fullbar">
                    <button type="button" className="azu-dk-btn" onClick={() => setFull(false)}>{t('deck.full_close')}</button>
                    <span className="azu-dk-fullcount">{t('deck.of', { i: Math.min(at + 1, plan.length), n: plan.length })}</span>
                </div>
                <div className="azu-dk-fullstage">
                    {cur ? <Stage p={cur} s={settings} logoSrc={logoSrcUrl} /> : <div className="azu-dk-stage azu-dk-stage-empty">{t('deck.empty_preview')}</div>}
                </div>
                <div className="azu-dk-fullnav">
                    <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.max(0, v - 1))} disabled={at === 0}
                        aria-label={t('deck.prev')} title={t('deck.prev')}><Icon name="back" size={18} /></button>
                    <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.min(plan.length - 1, v + 1))} disabled={at >= plan.length - 1}
                        aria-label={t('deck.next')} title={t('deck.next')}><Icon name="arrow" size={18} /></button>
                </div>
            </div>, document.body) : null}
            {quality && <div className="azu-dk-contrast azu-dk-quality" role="alert" dir="auto">
                <b>{t('deck.quality_title')}</b>
                <ul>
                    {quality.slice(0, 8).map((q, i) => <li key={`${q.kind}${i}`}>
                        {/* بنقفز برقم الصفحة اللي في التنبيه نفسه. البحث بالـsrcId كان بيوقف على
                            أول صفحة من الشريحة، ووضع «كل ضغطة تطلّع نقطة» بيعمل منها كذا صفحة. */}
                        <button type="button" className="azu-dk-qjump" onClick={() => { if (q.page > 0) setAt(q.page - 1); }}>
                            {q.page ? t('deck.quality_jump', { n: q.page }) : t('deck.quality_jump_any')}
                        </button>
                        {': '}{t(`deck.quality_${q.kind}`, { d: q.kind === 'deck_long' ? String(plan.length) : (q.detail || '') })}
                    </li>)}
                </ul>
                {quality.length > 8 && <p>{t('deck.quality_more', { n: quality.length - 8 })}</p>}
                <div className="azu-dk-contrastbtns">
                    <button type="button" className="azu-dk-btn azu-dk-anyway" onClick={() => { setQuality(null); setContrast(null); void onBuild(); }}>{t('deck.quality_go')}</button>
                    <button type="button" className="azu-dk-btn" onClick={() => setQuality(null)}>{t('deck.quality_close')}</button>
                </div>
            </div>}
            {contrast && <div className="azu-dk-contrast" role="alert" dir="auto">
                <b>{t('deck.contrast_title')}</b>
                <ul>
                    {contrast.slice(0, 6).map((c) => <li key={(c.slideId || 'x') + c.page}>{t('deck.contrast_line', { n: c.page, r: c.ratio.toFixed(1), need: c.need.toFixed(1) })}</li>)}
                    {contrast.length > 6 && <li>{t('deck.contrast_more', { n: contrast.length - 6 })}</li>}
                </ul>
                <div className="azu-dk-contrastbtns">
                    <button type="button" className="azu-dk-btn azu-dk-fixcolors" onClick={fixContrast}>{t('deck.contrast_fix')}</button>
                    <button type="button" className="azu-dk-btn azu-dk-anyway" onClick={() => void onBuild()}>{t('deck.contrast_go')}</button>
                </div>
            </div>}
            <button type="button" className="azu-dk-build" onClick={onBuild} disabled={busy}>
                <Icon name="download" size={17} />{busy ? t('deck.building') : t('deck.build')}
            </button>
            {/* وقت التنبيه بنخفي رسالة «الملف جاهز» كمان، عشان ما يبقاش فيه أثر لملف قديم. */}
            {msg && !contrast && <p className={msg.kind === 'ok' ? 'azu-dk-msg ok' : 'azu-dk-msg err'} role="status" dir="auto">
                <span>{t(msg.key, msg.params)}</span>
                <button type="button" className="azu-dk-msgx" aria-label={t('deck.close')} onClick={() => setMsg(null)}>×</button>
            </p>}
            {/* الملف القديم بيتشال وقت التنبيه: طالب شايف «نزّل الملف» جنب تنبيه بيمنع التصدير = لبس. */}
            {file && !contrast && <div className="azu-dk-file" dir="auto" ref={readyRef}>
                <a ref={anchorRef} className="azu-dk-dl" href={file.url} download={file.name}>
                    <Icon name="download" size={16} />{t('deck.download')}
                </a>
                {canShare && <button type="button" className="azu-dk-share" onClick={shareFile}>
                    <Icon name="upload" size={16} />{t('deck.share')}
                </button>}
                <span className="azu-dk-filemeta">{file.name} · {Math.max(1, Math.round(file.size / 1024))} {t('deck.kb')}</span>
            </div>}
            {file && !contrast && inApp && <div className="azu-dk-inapp" role="status" dir="auto">
                <p>{t('deck.inapp_note')}</p>
                {isAndroid
                    ? <a className="azu-btn azu-btn-primary" href={(() => {
                        const here = window.location.href;
                        const fallback = encodeURIComponent(here);
                        return `intent://${here.replace(/^https?:\/\//, '').replace(/#/g, '%23')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
                    })()}>{t('deck.open_browser')}</a>
                    : <p className="azu-dk-inapp-ios">{t('deck.ios_note')}</p>}
            </div>}
            {notice && <p className="azu-dk-msg note" role="status" dir="auto">
                <span>{t('deck.fixed_draft')}</span>
                <button type="button" className="azu-dk-msgx" aria-label={t('deck.close')} onClick={() => setNotice(false)}>×</button>
            </p>}
            {!saveFail && <p className="azu-dk-note azu-dk-note-save">{t('deck.saved')}</p>}

    </>;
    // الموبايل: الشريط السفلي ثابت، فبنحجز مساحة تحته عشان ما يغطّيش آخر الصفحة (حقوق النشر).
    const printNode = printing ? createPortal(
        <div className="azu-dk-print" aria-hidden="true">
            {plan.map((p, i) => <div className="azu-dk-print-page" key={i}>
                <div className="azu-dk-print-inner"><SlideView p={p} s={settings} logoSrc={logoSrcUrl} /></div>
            </div>)}
        </div>, document.body) : null;

    const actionsNode = narrow
        ? createPortal(<><div className="azu-dk-gap" aria-hidden="true" /><div className={'azu-dk-actions' + ((typing || hideBar) ? ' is-away' : '')}>{actionsInner}</div></>, document.body)
        : <div className={'azu-dk-actions' + ((typing || hideBar) ? ' is-away' : '')}>{actionsInner}</div>;

    /* رابط مش مكتمل: رسالة بسيطة، مش شاشة خطأ. */
    if (fromUrl.bad) return <section className="azu-section azu-flow azu-dk-page">
        <p className="azu-dk-note">{t('deck.bad_link')}</p>
    </section>;

    return <section className="azu-section azu-flow azu-dk-page"
        onFocusCapture={(e) => { const t = e.target as HTMLElement; if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) setTyping(true); }}
        onBlurCapture={() => setTyping(false)}>
        {printNode}
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('deck.title') }]} />
        <div className="azu-kicker">{t('deck.kicker')}</div>
        <h1 className="azu-title">{t('deck.title')}</h1>
        <p className="azu-lead">{t('deck.lead')}</p>
        {/* زرار «عرض جديد» فوق خالص جنب عنوان الصفحة — مش مدفون في آخر الصفحة. */}
        <div className="azu-dk-topbar">
            <button type="button" className="azu-btn azu-btn-outline azu-dk-new" onClick={() => {
                if (!filled.length && !settings.title.trim() && !savedId) onNewDeck();
                else setNewAsk(true);
            }}>{t('deck.new')}</button>
        </div>
        {saveFail && <p className="azu-dk-savewarn" role="alert" dir="auto">{t('deck.save_fail')}</p>}

        <div className="azu-dk-wrap">
            <div className="azu-dk-main">
                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">1</span>{t('deck.s1')}</h2>
                    <div className="azu-dk-field">
                        <label htmlFor="dk-title">{t('deck.f_title')}</label>
                        <input id="dk-title" type="text" dir="auto" maxLength={90} value={settings.title}
                            placeholder={t('deck.f_title_ph')} onChange={(e) => set('title', e.target.value)} />
                    </div>
                    <div className="azu-dk-grid2">
                        <div className="azu-dk-field">
                            <label htmlFor="dk-sub">{t('deck.f_sub')}</label>
                            <input id="dk-sub" type="text" dir="auto" maxLength={90} value={settings.subtitle}
                                placeholder={t('deck.f_sub_ph')} onChange={(e) => set('subtitle', e.target.value)} />
                        </div>
                        <div className="azu-dk-field">
                            <label htmlFor="dk-author">{t('deck.f_author')}</label>
                            <input id="dk-author" type="text" dir="auto" maxLength={60} value={settings.author}
                                placeholder={t('deck.f_author_ph')} onChange={(e) => set('author', e.target.value)} />
                        </div>
                    </div>
                    <details className="azu-dk-paste">
                        <summary>{t('deck.adv')}</summary>
                        <div className="azu-dk-grid2">
                            <div className="azu-dk-field">
                                <label htmlFor="dk-uni">{t('deck.f_uni')}</label>
                                <input id="dk-uni" type="text" dir="auto" maxLength={70} value={settings.university}
                                    placeholder={t('deck.f_uni_ph')} onChange={(e) => set('university', e.target.value)} />
                            </div>
                            <div className="azu-dk-field">
                                <label htmlFor="dk-fac">{t('deck.f_faculty')}</label>
                                <input id="dk-fac" type="text" dir="auto" maxLength={70} value={settings.faculty}
                                    placeholder={t('deck.f_faculty_ph')} onChange={(e) => set('faculty', e.target.value)} />
                            </div>
                            <div className="azu-dk-field">
                                <label htmlFor="dk-dept">{t('deck.f_dept')}</label>
                                <input id="dk-dept" type="text" dir="auto" maxLength={70} value={settings.department}
                                    placeholder={t('deck.f_dept_ph')} onChange={(e) => set('department', e.target.value)} />
                            </div>
                            <div className="azu-dk-field">
                                <label htmlFor="dk-sup">{t('deck.f_super')}</label>
                                <input id="dk-sup" type="text" dir="auto" maxLength={70} value={settings.supervisor}
                                    placeholder={t('deck.f_super_ph')} onChange={(e) => set('supervisor', e.target.value)} />
                            </div>
                        </div>
                        <div className="azu-dk-field" style={{ marginTop: 12 }}>
                            <label htmlFor="dk-refs">{t('deck.f_refs')}</label>
                            <textarea id="dk-refs" dir="auto" rows={3} maxLength={1200} value={settings.refs}
                                placeholder={t('deck.f_refs_ph')} onChange={(e) => set('refs', e.target.value)} />
                        </div>
                    </details>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">2</span>{t('deck.s2')}</h2>
                    <div className="azu-dk-tpls" role="group" aria-label={t('deck.tpl')}>
                        {TPL.map((x) => {
                            const tp = TEMPLATES[x.id];
                            return <button key={x.id} type="button" className="azu-dk-tpl" aria-pressed={settings.template === x.id}
                                onClick={() => set('template', x.id)}>
                                <span className="azu-dk-swatch" style={{ background: `#${tp.bg}` }}>
                                    <i style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 14, background: `#${tp.band}` }} />
                                    <i style={{ position: 'absolute', top: 20, insetInlineStart: 8, width: 18, height: 3, background: `#${tp.accent}` }} />
                                    <i style={{ position: 'absolute', top: 29, insetInlineStart: 8, width: 34, height: 2, background: `#${tp.dim}` }} />
                                    <i style={{ position: 'absolute', top: 35, insetInlineStart: 8, width: 26, height: 2, background: `#${tp.dim}` }} />
                                </span>
                                <span>{t(x.k)}</span>
                            </button>;
                        })}
                    </div>

                    {suggested !== settings.template && filled.length ? <p className="azu-dk-note azu-dk-suggest">
                        {t('deck.tpl_suggest')}: <b>{t(`deck.tpl.${suggested}`)}</b>
                        <button type="button" className="azu-dk-btn" onClick={() => set('template', suggested)}>{t('deck.tpl_use')}</button>
                    </p> : null}
                    <div style={{ marginTop: 16 }}>
                        <div className="azu-dk-field">
                            <label>{t('deck.font')}</label>
                            <div className="azu-dk-fontgroup">{t('deck.font_sys')}</div>
                            <div className="azu-dk-fontgrid" role="group" aria-label={t('deck.font_sys')}>
                                {SYSTEM_FONTS.map((id) => fontBtn(id))}
                            </div>
                            <p className="azu-dk-note">{t('deck.font_note_sys')}</p>
                            <div className="azu-dk-fontgroup">{t('deck.font_other')}</div>
                            <div className="azu-dk-fontgrid" role="group" aria-label={t('deck.font_other')}>
                                {FONT_ORDER.filter((id) => !SYSTEM_FONTS.includes(id)).map((id) => fontBtn(id))}
                            </div>
                            <p className="azu-dk-note">{t('deck.font_note_other')}</p>
                        </div>
                        <div className="azu-dk-field" style={{ marginTop: 14, maxWidth: 420 }}>
                            <label>{t('deck.lang')}</label>
                            <div className="azu-dk-seg" role="group" aria-label={t('deck.lang')}>
                                <button type="button" aria-pressed={settings.lang === 'ar'} onClick={() => set('lang', 'ar')}>{t('deck.lang.ar')}</button>
                                <button type="button" aria-pressed={settings.lang === 'en'} onClick={() => set('lang', 'en')}>{t('deck.lang.en')}</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">3</span>{t('deck.s3')}
                        <span className="azu-dk-hist">
                            <button type="button" className="azu-dk-iconbtn" onClick={undo} disabled={!past.current.length}
                                aria-label={t('deck.undo')} title={t('deck.undo')}><Icon name="undo" size={15} /></button>
                            <button type="button" className="azu-dk-iconbtn" onClick={redo} disabled={!future.current.length}
                                aria-label={t('deck.redo')} title={t('deck.redo')}><Icon name="redo" size={15} /></button>
                        </span>
                    </h2>
                    {sel.length ? <div className="azu-dk-selbar">
                        <span>{t('deck.selected_n', { n: sel.length })}</span>
                        <button type="button" className="azu-dk-btn" onClick={applyFmtToSel}>{t('deck.fmt_apply', { n: sel.length })}</button>
                        <button type="button" className="azu-dk-btn" onClick={() => setSel([])}>{t('deck.sel_clear')}</button>
                    </div> : null}
                    {/* عدد الشرائح ظاهر دايمًا، والحد بيبان لما تقرب منه، والزرار بيفضل في مكانه. */}
                    <div className="azu-dk-addrow">
                        <span className="azu-dk-slidecount" aria-live="polite">
                            {t('deck.slides_count', { n: Math.min(at + 1, slides.length), max: slides.length })}
                        </span>
                        <button type="button" className="azu-dk-add" onClick={addSlide}>
                            <Icon name="add" size={15} />{t('deck.add_slide')}
                        </button>
                    </div>

                    <div className="azu-dk-list">
                        {slides.map((sl, i) => <div key={sl.id} data-sidx={i}
                            className={activeSrc === sl.id ? 'azu-dk-slidecard is-active' : 'azu-dk-slidecard'}
                            onClick={(e) => jumpToSlide(e, sl.id)}
                            style={{ opacity: dragIdx === i ? 0.5 : 1, outline: dragIdx !== null && overIdx === i && overIdx !== dragIdx ? '2px dashed #2a5c55' : undefined, outlineOffset: 2 }}>
                            <div className="azu-dk-slidebar">
                                <span className="azu-dk-grip" onPointerDown={(e) => startSlideDrag(e, i)} role="button" tabIndex={-1}
                                    aria-label={t('deck.drag_slide')} title={t('deck.drag_slide')}
                                    style={{ cursor: 'grab', touchAction: 'none', userSelect: 'none', padding: '0 4px', opacity: 0.6 }}>⋮⋮</span>
                                <input type="checkbox" className="azu-dk-selbox" checked={sel.includes(sl.id)}
                                    onChange={() => toggleSel(sl.id)} onClick={(e) => e.stopPropagation()}
                                    aria-label={t('deck.select_slide', { n: i + 1 })} title={t('deck.select_slide', { n: i + 1 })} />
                                <span className="azu-dk-idx">{i + 1}</span>
                                <input className="azu-dk-stitle" type="text" dir="auto" maxLength={90} value={sl.title}
                                    placeholder={t('deck.slide_title_ph')} aria-label={t('deck.slide_n', { n: i + 1 })}
                                    onChange={(e) => patch(sl.id, { title: e.target.value })} />
                                <button type="button" className="azu-dk-iconbtn" onClick={() => move(i, -1)} disabled={i === 0}
                                    aria-label={t('deck.up')} title={t('deck.up')}><Icon name="up" size={15} /></button>
                                <button type="button" className="azu-dk-iconbtn" onClick={() => move(i, 1)} disabled={i === slides.length - 1}
                                    aria-label={t('deck.down')} title={t('deck.down')}><Icon name="down" size={15} /></button>
                                <button type="button" className="azu-dk-iconbtn" onClick={() => duplicate(sl.id)}
                                    aria-label={t('deck.dup')} title={t('deck.dup')}><Icon name="copy" size={15} /></button>
                                <button type="button" className="azu-dk-iconbtn azu-dk-fmtcopy" onClick={() => { setFmtClip({ colors: sl.colors, imgShape: sl.imgShape, imgShadow: sl.imgShadow }); setMsg({ kind: 'ok', key: 'deck.fmt_copied' }); }}
                                    aria-label={t('deck.copy_fmt')} title={t('deck.copy_fmt')}><Icon name="spark" size={15} /></button>
                                {fmtClip ? <button type="button" className="azu-dk-iconbtn azu-dk-fmtpaste" onClick={() => {
                                    patch(sl.id, { colors: fmtClip.colors, imgShape: fmtClip.imgShape, imgShadow: fmtClip.imgShadow });
                                    setMsg({ kind: 'ok', key: 'deck.fmt_pasted' });
                                }} aria-label={t('deck.paste_fmt')} title={t('deck.paste_fmt')}><Icon name="check" size={15} /></button> : null}
                                {fmtClip ? <button type="button" className="azu-dk-iconbtn azu-dk-fmtall" onClick={() => {
                                    /* نفس التنسيق على كل الشرائح مرة واحدة: ألوان وشكل الصورة وظلها بس،
                                       والنص والصور والجداول والرسوم كل شريحة بتفضل زي ما هي. */
                                    setSlides((all) => all.map((x) => ({ ...x, colors: fmtClip.colors, imgShape: fmtClip.imgShape, imgShadow: fmtClip.imgShadow })));
                                    setMsg({ kind: 'ok', key: 'deck.fmt_pasted_all' });
                                }} aria-label={t('deck.paste_fmt_all')} title={t('deck.paste_fmt_all')}><Icon name="copy" size={15} /></button> : null}
                                <button type="button" className="azu-dk-iconbtn azu-dk-del" onClick={() => remove(sl.id)} disabled={slides.length === 1}
                                    aria-label={t('deck.del')} title={t('deck.del')}><Icon name="close" size={15} /></button>
                            </div>
                            <textarea dir="auto" rows={3} maxLength={1200} value={sl.bullets} placeholder={t('deck.bullets_ph')}
                                aria-label={t('deck.bullets_aria', { n: i + 1 })} onChange={(e) => patch(sl.id, { bullets: e.target.value })} />
                            <details className="azu-dk-notes">
                                <summary>{t('deck.notes')}{sl.notes && sl.notes.trim() ? ' ·' : ''}</summary>
                                <textarea dir="auto" rows={3} maxLength={2000} value={sl.notes || ''} placeholder={t('deck.notes_ph')}
                                    aria-label={t('deck.notes')} onChange={(e) => patch(sl.id, { notes: e.target.value })} />
                            </details>
                            {(() => {
                                /* كل صور الشريحة في قايمة واحدة: الصورة الأساسية أول واحدة وبعدها
                                   الإضافية. كل صورة اسمها إجباري وقصّها لوحدها. */
                                const items: { which: number | 'p'; src: string; name: string; crop?: DeckCrop }[] = [];
                                if (sl.image) items.push({ which: 'p', src: sl.image, name: sl.imageName || '', crop: sl.imgCrop });
                                (sl.extra || []).forEach((e, k) => items.push({ which: k, src: e.src, name: e.name || '', crop: e.crop }));
                                const full = items.length >= MAX_SLIDE_IMAGES;
                                return <>
                                    <div className="azu-dk-imgrow">
                                        {full ? <span className="azu-dk-tnote">{t('deck.max_images', { n: MAX_SLIDE_IMAGES })}</span> : <label className="azu-dk-imgadd">
                                            <Icon name="upload" size={14} />{t('deck.add_image')}
                                            <input type="file" accept="image/*" aria-label={t('deck.add_image')}
                                                onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) void addImage(sl.id, f); e.currentTarget.value = ''; }} />
                                        </label>}
                                        {items.length ? <span className="azu-dk-tnote">{t('deck.images_count', { n: items.length, max: MAX_SLIDE_IMAGES })}</span> : null}
                                    </div>
                                    {items.length ? <div className="azu-dk-imglist">
                                        {items.map((it, ix) => {
                                            const bad = !imgName(it.name);
                                            return <div className="azu-dk-imgitem" key={String(it.which)}>
                                                <img className="azu-dk-imgthumb" src={it.src} alt="" style={{
                                                    borderRadius: imgShapeOf(sl.imgShape) === 'circle' ? '50%' : imgShapeOf(sl.imgShape) === 'round' ? 10 : 0,
                                                }} />
                                                <div className="azu-dk-imgcol">
                                                    <label className="azu-dk-name">
                                                        <span><b>{t('deck.image_name')}</b></span>
                                                        <input dir="auto" type="text" maxLength={IMAGE_NAME_MAX} value={it.name}
                                                            className={bad ? 'bad' : undefined}
                                                            placeholder={t('deck.image_name_ph')}
                                                            aria-label={`${t('deck.image_name')} ${ix + 1}`}
                                                            onChange={(e) => setName(sl.id, it.which, e.target.value)} />
                                                    </label>
                                                    {bad ? <span className="azu-dk-errline">{t('deck.image_name_required')}</span> : null}
                                                    <div className="azu-dk-imgtools">
                                                        <button type="button" className={it.crop ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                            onClick={() => setCrop(sl.id, it.which, it.crop ? undefined : { zoom: 1.4, ox: 0, oy: 0 })}>{t('deck.crop')}</button>
                                                        {it.which === 'p'
                                                            ? <button type="button" className="azu-dk-btn" onClick={() => patch(sl.id, { image: undefined, imagePath: undefined, imgCrop: undefined, imageName: undefined })}>{t('deck.remove_image')}</button>
                                                            : <button type="button" className="azu-dk-btn" onClick={() => removeExtraImage(sl.id, it.which as number)}>{t('deck.remove_image')}</button>}
                                                    </div>
                                                    {it.crop ? <div className="azu-dk-crop">
                                                        <label className="azu-dk-shadow">
                                                            <span><b>{t('deck.crop_zoom')}</b></span>
                                                            <input type="range" min={100} max={300} step={5} value={Math.round(it.crop.zoom * 100)}
                                                                onChange={(e) => setCrop(sl.id, it.which, { ...it.crop!, zoom: Number(e.target.value) / 100 })} />
                                                            <span className="azu-dk-shadowval">{Math.round(it.crop.zoom * 100)}%</span>
                                                        </label>
                                                        <label className="azu-dk-shadow">
                                                            <span><b>{t('deck.crop_x')}</b></span>
                                                            <input type="range" min={-50} max={50} step={5} value={it.crop.ox}
                                                                onChange={(e) => setCrop(sl.id, it.which, { ...it.crop!, ox: Number(e.target.value) })} />
                                                            <span className="azu-dk-shadowval">{it.crop.ox}</span>
                                                        </label>
                                                        <label className="azu-dk-shadow">
                                                            <span><b>{t('deck.crop_y')}</b></span>
                                                            <input type="range" min={-50} max={50} step={5} value={it.crop.oy}
                                                                onChange={(e) => setCrop(sl.id, it.which, { ...it.crop!, oy: Number(e.target.value) })} />
                                                            <span className="azu-dk-shadowval">{it.crop.oy}</span>
                                                        </label>
                                                        <button type="button" className="azu-dk-btn" onClick={() => setCrop(sl.id, it.which, undefined)}>{t('deck.crop_reset')}</button>
                                                    </div> : null}
                                                </div>
                                            </div>;
                                        })}
                                    </div> : null}
                                </>;
                            })()}
                            {sl.image ? <div className="azu-dk-imgopts">
                                <div className="azu-dk-logorow">
                                    <span><b>{t('deck.img_shape')}</b></span>
                                    <div className="azu-dk-logobtns">
                                        {(['rect', 'round', 'circle'] as const).map((k) => (
                                            <button key={k} type="button" className={imgShapeOf(sl.imgShape) === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                onClick={() => patch(sl.id, { imgShape: k })}>{t(`deck.shape_${k}`)}</button>
                                        ))}
                                    </div>
                                </div>
                                <label className="azu-dk-shadow">
                                    <span><b>{t('deck.img_shadow')}</b></span>
                                    <input type="range" min={0} max={100} step={5} value={shadowOf(sl.imgShadow)}
                                        onChange={(e) => patch(sl.id, { imgShadow: Number(e.target.value) })} />
                                    <span className="azu-dk-shadowval">{shadowOf(sl.imgShadow)}</span>
                                </label>
                                <label className="azu-dk-shadow">
                                    <span><b>{t('deck.img_size')}</b></span>
                                    <input type="range" min={120} max={820} step={10}
                                        value={sl.imgPos?.w ?? (imgShapeOf(sl.imgShape) === 'circle' ? 295 : 405)}
                                        onChange={(e) => patch(sl.id, { imgPos: { ...sl.imgPos, w: Number(e.target.value) } })} />
                                    <span className="azu-dk-shadowval">{sl.imgPos?.w ?? (imgShapeOf(sl.imgShape) === 'circle' ? 295 : 405)}</span>
                                </label>
                                <div className="azu-dk-logorow">
                                    <span><b>{t('deck.img_side')}</b></span>
                                    <div className="azu-dk-logobtns">
                                        {(['auto', 'right', 'left', 'top', 'bottom'] as const).map((k) => {
                                            const many = 1 + (sl.extra || []).length >= 2;
                                            const off = (k === 'top' || k === 'bottom') && !many;
                                            return <button key={k} type="button" disabled={off} title={off ? t('deck.side_needs_two') : undefined}
                                                className={(sl.imgSide || 'auto') === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                onClick={() => patch(sl.id, { imgSide: k as ImgSide })}>{t(`deck.side_${k}`)}</button>;
                                        })}
                                    </div>
                                </div>
                                <label className="azu-dk-shadow">
                                    <span><b>{t('deck.img_scale')}</b></span>
                                    <input type="range" min={50} max={140} step={5} value={imgScaleOf(sl.imgScale)}
                                        onChange={(e) => patch(sl.id, { imgScale: Number(e.target.value) })} />
                                    <span className="azu-dk-shadowval">{imgScaleOf(sl.imgScale)}%</span>
                                </label>
                                <label className="azu-dk-shadow">
                                    <span><b>{t('deck.img_rot')}</b></span>
                                    <input type="range" min={-180} max={180} step={5} value={sl.imgPos?.rot ?? 0}
                                        onChange={(e) => patch(sl.id, { imgPos: { ...sl.imgPos, rot: Number(e.target.value) } })} />
                                    <span className="azu-dk-shadowval">{sl.imgPos?.rot ?? 0}</span>
                                </label>
                                <div className="azu-dk-logorow">
                                    <span><b>{t('deck.img_order')}</b></span>
                                    <div className="azu-dk-logobtns">
                                        <button type="button" className={(sl.imgPos?.z ?? 'back') === 'front' ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                            onClick={() => patch(sl.id, { imgPos: { ...sl.imgPos, z: 'front' } })}>{t('deck.img_front')}</button>
                                        <button type="button" className={(sl.imgPos?.z ?? 'back') === 'back' ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                            onClick={() => patch(sl.id, { imgPos: { ...sl.imgPos, z: 'back' } })}>{t('deck.img_back')}</button>
                                    </div>
                                </div>
                                <div className="azu-dk-logorow">
                                    <button type="button" className="azu-dk-btn" onClick={() => patch(sl.id, { imgPos: undefined })}>{t('deck.img_reset')}</button>
                                    <span className="azu-dk-tnote">{t('deck.img_drag')}</span>
                                </div>
                            </div> : null}
                            <details className="azu-dk-iclib">
                                <summary>{t('deck.icons')}{sl.icons && sl.icons.length ? ` · ${sl.icons.length}` : ''}</summary>
                                <p className="azu-dk-note">{t('deck.icons_note')}</p>
                                <div className="azu-dk-logobtns azu-dk-icgroups">
                                    {ICON_GROUPS.map((g) => <button key={g.id} type="button" className={iconGroup === g.id ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                        onClick={() => setIconGroup(g.id)}>{t(g.key)}</button>)}
                                </div>
                                <div className="azu-dk-icgrid">
                                    {ICON_ORDER[iconGroup].map((name) => <button key={name} type="button" className="azu-dk-icbtn"
                                        title={ICON_LABEL[name]?.[settings.lang === 'ar' ? 'ar' : 'en'] || name}
                                        aria-label={ICON_LABEL[name]?.[settings.lang === 'ar' ? 'ar' : 'en'] || name}
                                        onClick={() => addIcon(sl.id, name)}>
                                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.8}
                                            strokeLinecap="round" strokeLinejoin="round" aria-hidden
                                            dangerouslySetInnerHTML={{ __html: ICON_SVG[name] || '' }} />
                                    </button>)}
                                </div>
                                {sl.icons && sl.icons.length ? <div className="azu-dk-elhead">
                                    <button type="button" className="azu-dk-btn azu-dk-eldel" onClick={() => patch(sl.id, { icons: undefined })}>{t('deck.clear_icons')}</button>
                                </div> : null}
                                {sl.icons && sl.icons.length ? <div className="azu-dk-iclist">
                                    {sl.icons.map((ic) => <div className="azu-dk-icrow" key={ic.id}>
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={1.8}
                                            strokeLinecap="round" strokeLinejoin="round" aria-hidden
                                            dangerouslySetInnerHTML={{ __html: ICON_SVG[ic.icon] || '' }} />
                                        <input dir="auto" type="text" maxLength={60} value={ic.label || ''} placeholder={t('deck.icon_label_ph')}
                                            aria-label={t('deck.icon_label')} onChange={(e) => patchIcon(sl.id, ic.id, { label: e.target.value })} />
                                        <input type="range" min={40} max={220} step={5} value={ic.w}
                                            aria-label={t('deck.img_size')} onChange={(e) => patchIcon(sl.id, ic.id, { w: Number(e.target.value) })} />
                                        <input type="color" className="azu-dk-iccolor" aria-label={t('deck.icon_color')} title={t('deck.icon_color')}
                                            value={`#${ic.color || (ic.ink === 'ink' ? tplOf(settings.template).ink : tplOf(settings.template).accent)}`}
                                            onChange={(e) => patchIcon(sl.id, ic.id, { color: e.target.value.replace('#', '').toUpperCase() })} />
                                        <button type="button" className="azu-dk-chip" onClick={() => patchIcon(sl.id, ic.id, { color: undefined })}>{t('deck.icon_color_slide')}</button>
                                        <button type="button" className="azu-dk-iconbtn" onClick={() => removeIcon(sl.id, ic.id)}
                                            aria-label={t('deck.remove_image')} title={t('deck.remove_image')}><Icon name="close" size={14} /></button>
                                    </div>)}
                                </div> : null}
                            </details>
                            {TABLE_UI ? <div className="azu-dk-tablerow">
                                {!sl.table ? <button type="button" className="azu-dk-imgadd" onClick={() => patch(sl.id, { table: newTable() })}>
                                    {t('deck.add_table')}
                                </button> : <>
                                    <div className="azu-dk-elhead">
                                        <button type="button" className="azu-dk-btn azu-dk-eldel" onClick={() => patch(sl.id, { table: undefined })}>{t('deck.remove_table')}</button>
                                    </div>
                                    <div className="azu-dk-tgrid" dir="ltr">
                                        {sl.table.rows.map((row, ri) => <div key={ri} className="azu-dk-tline">
                                            <span className="azu-dk-tnum">{ri + 1}</span>
                                            {row.map((cell, ci) => {
                                                const st = sl.table!.cells?.[`${ri},${ci}`];
                                                const sel = cellSel && cellSel.id === sl.id && cellSel.r === ri && cellSel.c === ci;
                                                return <input key={ci} className={`azu-dk-cell${st ? ' is-styled' : ''}${sel ? ' is-sel' : ''}`} type="text" dir="auto" maxLength={40}
                                                    value={cell} aria-label={t('deck.cell_aria', { r: ri + 1, c: ci + 1 })}
                                                    placeholder={ri === 0 && sl.table!.header ? t('deck.th_ph') : ''}
                                                    onFocus={() => setCellSel({ id: sl.id, r: ri, c: ci })}
                                                    onChange={(e) => setCell(sl.id, sl.table!, ri, ci, e.target.value)} />;
                                            })}
                                            <button type="button" className="azu-dk-iconbtn azu-dk-del" onClick={() => delRow(sl.id, sl.table!, ri)}
                                                disabled={sl.table!.rows.length <= TABLE_MIN_ROWS} aria-label={t('deck.del_row')} title={t('deck.del_row')}>
                                                <Icon name="close" size={13} />
                                            </button>
                                        </div>)}
                                    </div>
                                    <div className="azu-dk-tbar">
                                        <button type="button" className="azu-dk-btn" onClick={() => addRow(sl.id, sl.table!)} disabled={sl.table.rows.length >= TABLE_MAX_ROWS}>{t('deck.add_row')}</button>
                                        <button type="button" className="azu-dk-btn" onClick={() => addCol(sl.id, sl.table!)} disabled={sl.table.rows[0].length >= TABLE_MAX_COLS}>{t('deck.add_col')}</button>
                                        <button type="button" className="azu-dk-btn" onClick={() => delCol(sl.id, sl.table!, sl.table!.rows[0].length - 1)} disabled={sl.table!.rows[0].length <= TABLE_MIN_COLS}>{t('deck.del_col')}</button>
                                        <label className="azu-dk-check">
                                            <input type="checkbox" checked={sl.table.header} onChange={(e) => setTable(sl.id, { ...sl.table!, header: e.target.checked })} />
                                            {t('deck.table_header')}
                                        </label>
                                        <button type="button" className="azu-dk-btn" onClick={() => patch(sl.id, { table: undefined })}>{t('deck.remove_table')}</button>
                                    </div>
                                    <div className="azu-dk-logorow" dir="ltr">
                                        <span><b>{t('deck.numfmt')}</b></span>
                                        <div className="azu-dk-logobtns">
                                            {[0, 1, 2, 3].map((d) => <button key={d} type="button"
                                                className={(sl.table!.numFmt?.dec ?? -1) === d ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                onClick={() => setNumFmt(sl.id, sl.table!, { dec: d })}>{d}</button>)}
                                        </div>
                                        <label className="azu-dk-check">
                                            <input type="checkbox" checked={!!sl.table!.numFmt?.sep}
                                                onChange={(e) => setNumFmt(sl.id, sl.table!, { sep: e.target.checked })} />
                                            {t('deck.numsep')}
                                        </label>
                                    </div>
                                    {cellSel && cellSel.id === sl.id ? <div className="azu-dk-cellpal" dir="ltr">
                                        <div className="azu-dk-logorow">
                                            <span><b>{t('deck.cell_fill')}</b> {cellSel.r + 1}·{cellSel.c + 1}</span>
                                            <div className="azu-dk-logobtns">
                                                {(['accent', 'soft', 'ink'] as const).map((k) => <button key={k} type="button"
                                                    className={sl.table!.cells?.[`${cellSel.r},${cellSel.c}`]?.fill === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                    onClick={() => toggleCellStyle(sl.id, sl.table!, cellSel.r, cellSel.c, 'fill', k)}>{t(`deck.fill_${k}`)}</button>)}
                                                <button type="button" className="azu-dk-btn" onClick={() => clearCellStyle(sl.id, sl.table!, cellSel.r, cellSel.c)}>{t('deck.cell_clear')}</button>
                                            </div>
                                        </div>
                                        <div className="azu-dk-logorow">
                                            <span><b>{t('deck.cell_ink')}</b></span>
                                            <div className="azu-dk-logobtns">
                                                {(['auto', 'bandInk', 'ink', 'accent'] as const).map((k) => <button key={k} type="button"
                                                    className={sl.table!.cells?.[`${cellSel.r},${cellSel.c}`]?.ink === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                    onClick={() => toggleCellStyle(sl.id, sl.table!, cellSel.r, cellSel.c, 'ink', k)}>{t(`deck.ink_${k}`)}</button>)}
                                            </div>
                                        </div>
                                    </div> : null}
                                    <p className="azu-dk-tnote">{t('deck.table_note')}</p>
                                </>}
                            </div> : null}
                            {TABLE_UI ? <div className="azu-dk-logorow" dir="ltr">
                                <span><b>{t('deck.colors')}</b></span>
                                <div className="azu-dk-logobtns">
                                    {([['ink', 'deck.color_ink'], ['bg', 'deck.color_bg'], ['accent', 'deck.color_accent'], ['frame', 'deck.color_frame']] as const).map(([k, label]) => {
                                        const tplc = tplOf(settings.template);
                                        const def = k === 'ink' ? tplc.ink : k === 'bg' ? tplc.bg : k === 'accent' ? tplc.accent : tplc.line;
                                        return <label key={k} className="azu-dk-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                            <input type="color" value={`#${sl.colors?.[k] || def}`} aria-label={t(label)}
                                                onChange={(e) => setColor(sl.id, k, e.target.value)} />
                                            <span>{t(label)}</span>
                                        </label>;
                                    })}
                                    <button type="button" className="azu-dk-btn" onClick={() => patch(sl.id, { colors: undefined })}>{t('deck.color_reset')}</button>
                                </div>
                            </div> : null}
                            {TABLE_UI ? <div className="azu-dk-tablerow">
                                {!sl.chart ? <button type="button" className="azu-dk-imgadd" onClick={() => patch(sl.id, { chart: newChart() })}>
                                    {t('deck.add_chart')}
                                </button> : <>
                                    <div className="azu-dk-logorow">
                                        <span><b>{t('deck.chart_type')}</b></span>
                                        <div className="azu-dk-logobtns">
                                            {(['bar', 'line', 'pie'] as const).map((k) => <button key={k} type="button"
                                                className={chartTypeOf(sl.chart!.type) === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                                onClick={() => setChart(sl.id, { ...sl.chart!, type: k })}>{t(`deck.chart_${k}`)}</button>)}
                                        </div>
                                    </div>
                                    <input className="azu-dk-cell" type="text" dir="auto" maxLength={60} value={sl.chart.title}
                                        placeholder={t('deck.chart_title_ph')} aria-label={t('deck.chart_title_ph')}
                                        onChange={(e) => setChart(sl.id, { ...sl.chart!, title: e.target.value })} />
                                    <div className="azu-dk-axisrow">
                                        <input className="azu-dk-cell" type="text" dir="auto" maxLength={40} value={sl.chart.xTitle || ''}
                                            placeholder={t('deck.chart_xt')} aria-label={t('deck.chart_xt')}
                                            onChange={(e) => setChart(sl.id, { ...sl.chart!, xTitle: e.target.value })} />
                                        <input className="azu-dk-cell" type="text" dir="auto" maxLength={40} value={sl.chart.yTitle || ''}
                                            placeholder={t('deck.chart_yt')} aria-label={t('deck.chart_yt')}
                                            onChange={(e) => setChart(sl.id, { ...sl.chart!, yTitle: e.target.value })} />
                                    </div>
                                    <label className="azu-dk-check azu-dk-chartval">
                                        <input type="checkbox" checked={!!sl.chart.showValues}
                                            onChange={(e) => setChart(sl.id, { ...sl.chart!, showValues: e.target.checked })} />
                                        <span><b>{t('deck.chart_vals')}</b></span>
                                    </label>
                                    <div className="azu-dk-tgrid" dir="ltr">
                                        {sl.chart.rows.map((r, ri) => <div key={ri} className="azu-dk-tline">
                                            <span className="azu-dk-tnum">{ri + 1}</span>
                                            <input className="azu-dk-cell" type="text" dir="auto" maxLength={24} value={r.label}
                                                aria-label={t('deck.chart_label', { r: ri + 1 })}
                                                onChange={(e) => setChartRow(sl.id, sl.chart!, ri, { label: e.target.value })} />
                                            <input className="azu-dk-cell" type="number" value={String(r.value)}
                                                aria-label={t('deck.chart_value', { r: ri + 1 })}
                                                onChange={(e) => setChartRow(sl.id, sl.chart!, ri, { value: Number(e.target.value) })} />
                                            <button type="button" className="azu-dk-iconbtn azu-dk-del" onClick={() => delChartRow(sl.id, sl.chart!, ri)}
                                                disabled={sl.chart!.rows.length <= CHART_MIN_ROWS} aria-label={t('deck.del_row')} title={t('deck.del_row')}>
                                                <Icon name="close" size={13} />
                                            </button>
                                        </div>)}
                                    </div>
                                    <div className="azu-dk-tbar">
                                        <button type="button" className="azu-dk-btn" onClick={() => addChartRow(sl.id, sl.chart!)} disabled={sl.chart.rows.length >= CHART_MAX_ROWS}>{t('deck.add_row')}</button>
                                        <button type="button" className="azu-dk-btn" onClick={() => addSeries(sl.id, sl.chart!)}
                                            disabled={chartTypeOf(sl.chart!.type) === 'pie' || 1 + (sl.chart!.series?.length || 0) >= CHART_MAX_SERIES}>{t('deck.add_series')}</button>
                                        <button type="button" className="azu-dk-btn" onClick={() => patch(sl.id, { chart: undefined })}>{t('deck.remove_chart')}</button>
                                    </div>
                                    {((sl.chart!.series) || []).map((sr, si) => <div className="azu-dk-series" key={si}>
                                        <div className="azu-dk-logorow">
                                            <input className="azu-dk-cell" type="text" dir="auto" maxLength={20} value={sr.name}
                                                placeholder={t('deck.series_name')} aria-label={t('deck.series_name')}
                                                onChange={(e) => setSeriesName(sl.id, sl.chart!, si, e.target.value)} />
                                            <button type="button" className="azu-dk-iconbtn azu-dk-del" onClick={() => delSeries(sl.id, sl.chart!, si)}
                                                aria-label={t('deck.del_series')} title={t('deck.del_series')}>
                                                <Icon name="close" size={13} />
                                            </button>
                                        </div>
                                        <div className="azu-dk-tgrid" dir="ltr">
                                            {(sl.chart!.rows).map((r, ri) => <div className="azu-dk-tline" key={ri}>
                                                <span className="azu-dk-tnum">{ri + 1}</span>
                                                <span className="azu-dk-slabel">{r.label || '—'}</span>
                                                <input className="azu-dk-cell" type="number" value={String(sr.values[ri] ?? 0)}
                                                    aria-label={t('deck.series_value', { r: ri + 1 })}
                                                    onChange={(e) => setSeriesValue(sl.id, sl.chart!, si, ri, Number(e.target.value))} />
                                            </div>)}
                                        </div>
                                    </div>)}
                                    <p className="azu-dk-tnote">{t('deck.chart_note')}</p>
                                </>}
                            </div> : null}
                            <div className="azu-dk-under" dir="auto">
                                <span className={longestPoint(sl.bullets) > MAX_POINT_CHARS ? 'azu-dk-len over' : 'azu-dk-len'}>
                                    {t('deck.point_len', { n: longestPoint(sl.bullets) })}
                                    {splitExtra(sl.bullets) > 0 ? ` ${t('deck.point_split', { k: splitExtra(sl.bullets) + 1 })}` : ''}
                                </span>
                                {(() => {
                                    const pts = bulletLines(sl.bullets);
                                    if (!pts.length) return null;
                                    const css = FONTS[settings.font].css;
                                    if (bodyFits(pts, css)) return null;
                                    let k = 0;
                                    let rest = pts;
                                    while (rest.length) {
                                        let take = rest.length;
                                        while (take > 1 && !bodyFits(rest.slice(0, take), css)) take--;
                                        rest = rest.slice(take);
                                        k++;
                                    }
                                    return <span className="azu-dk-note-inline">{t('deck.will_split', { k })}</span>;
                                })()}
                                {extraBullets(sl.bullets) > 0 && <span className="azu-dk-warn">
                                    {t('deck.too_many', { n: MAX_BULLETS, extra: extraBullets(sl.bullets) })}
                                    <button type="button" className="azu-dk-split" onClick={() => autoSplit(sl.id)}>{t('deck.split')}</button>
                                </span>}
                            </div>
                        </div>)}
                    </div>
                    <StarterPanel hasContent={filled.length > 0} onApply={(next) => { setSlides(next); setAt(0); }} />

                    <details className="azu-dk-paste">
                        <summary>{t('deck.paste')}</summary>
                        <p className="azu-dk-note">{t('deck.paste_hint')}</p>
                        <label className="azu-dk-imgadd" style={{ marginBottom: 10 }}>
                            <Icon name="upload" size={14} />{t('deck.import_file')}
                            <input type="file" accept=".docx,.pdf" onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) void importFromFile(f); e.currentTarget.value = ''; }} />
                        </label>
                        {importMsg ? <p className="azu-dk-note" dir="auto">{importMsg}</p> : null}
                        {importTables.length ? <div className="azu-dk-importtbl" dir="auto">
                            <button type="button" className="azu-dk-btn azu-dk-btn-primary" onClick={importTableSlides}>{t('deck.import_add_tables', { n: importTables.length })}</button>
                            <button type="button" className="azu-dk-btn" onClick={() => setImportTables([])}>{t('deck.import_no_tables')}</button>
                        </div> : null}
                        <textarea dir="auto" rows={5} value={paste} placeholder={'# عنوان الشريحة\n- النقطة الأولى\n- النقطة التانية'}
                            aria-label={t('deck.paste')} onChange={(e) => setPaste(e.target.value)} />
                        <button type="button" className="azu-dk-btn" onClick={importOutline} disabled={!paste.trim()}>{t('deck.paste_btn')}</button>
                    </details>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">4</span>{t('deck.s4')}</h2>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.progressive} onChange={(e) => set('progressive', e.target.checked)} />
                        <span><b>{t('deck.opt_progressive')}</b><i>{t('deck.opt_progressive_note')}</i></span></label>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.numbers} onChange={(e) => set('numbers', e.target.checked)} />
                        <span><b>{t('deck.opt_numbers')}</b></span></label>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.closing} onChange={(e) => set('closing', e.target.checked)} />
                        <span><b>{t('deck.opt_closing')}</b></span></label>
                    <div className="azu-dk-logorow">
                        <span><b>{t('deck.logo_mode')}</b></span>
                        <div className="azu-dk-logobtns">
                            {(['all', 'cover', 'none'] as const).map((k) => (
                                <button key={k} type="button" className={logoModeOf(settings) === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                    onClick={() => set('logoMode', k)}>{t(`deck.logo_m_${k}`)}</button>
                            ))}
                        </div>
                    </div>
                    <div className="azu-dk-logorow">
                        <span><b>{t('deck.opt_logo')}</b></span>
                        <div className="azu-dk-logobtns">
                            {(['sm', 'md', 'lg'] as const).map((k) => (
                                <button key={k} type="button" disabled={logoModeOf(settings) === 'none'}
                                    className={logoSize(settings.logoSz) === k ? 'azu-dk-chip on' : 'azu-dk-chip'}
                                    onClick={() => set('logoSz', k)}>{t(`deck.logo_${k}`)}</button>
                            ))}
                        </div>
                    </div>
                    <p className="azu-dk-note">{t('deck.logo_note')}</p>
                    <p className="azu-dk-note">{t('deck.note_anim')}</p>
                    <button type="button" className="azu-dk-reset" onClick={reset}>{t('deck.reset')}</button>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">5</span>{t('deck.s5')}</h2>
                    {!signedIn ? <>
                        <p className="azu-dk-note">{t('deck.save_signin')}</p>
                        <Link className="azu-dk-btn azu-dk-signin" to="/signin">{t('deck.save_signin_btn')}</Link>
                    </> : <>
                        <div className="azu-dk-saverow">
                            <button type="button" className="azu-dk-btn azu-dk-save" onClick={() => void onSaveDeck()} disabled={saving || busy}>
                                <Icon name="upload" size={15} />{saving ? t('deck.saving') : t('deck.save')}
                            </button>
                            {usage !== null && <span className="azu-dk-usage">{t('deck.usage', { n: usage, cap: IMG_CAP })}</span>}
                        </div>
                        {newAsk && createPortal(<div className="azu-modal-back" role="dialog" aria-modal="true" aria-label={t('deck.new')}>
                            <div className="azu-modal">
                                <h3 className="azu-dk-h">{t('deck.new')}</h3>
                                <p className="azu-dk-note">{t('deck.new_ask')}</p>
                                {deckMsg && <p className={deckMsg.kind === 'err' ? 'azu-admin-err' : 'azu-dk-note'} role="status" dir="auto">{deckMsg.text}</p>}
                                <div className="azu-modal-actions">
                                    <button type="button" className="azu-btn azu-btn-primary" disabled={saving} onClick={() => {
                                        void (async () => {
                                            /* مسجل دخول: حفظ حقيقي في الحساب. مش مسجل: مسودة على الجهاز،
                                               وبعدها نقفل المربع ونبدأ عرض جديد — الشغل مش بيضيع. */
                                            if (signedIn) {
                                                const ok = await onSaveDeck();
                                                if (!ok) return;
                                            } else {
                                                saveLocalDraft();
                                                setMsg({ kind: 'ok', key: 'deck.local_saved' });
                                            }
                                            setNewAsk(false);
                                            onNewDeck();
                                        })();
                                    }}>{t('deck.new_save')}</button>
                                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => { setNewAsk(false); onNewDeck(); }}>{t('deck.new_discard')}</button>
                                    <button type="button" className="azu-btn azu-btn-outline" onClick={() => setNewAsk(false)}>{t('deck.new_back')}</button>
                                </div>
                            </div>
                        </div>, document.body)}
                        <details className="azu-dk-paste" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) void loadDeckList(); }}>
                            <summary>{t('deck.my_decks')}{localDrafts.length ? ` · ${localDrafts.length}` : ''}</summary>
                            {localDrafts.length ? <div className="azu-dk-local">
                                <p className="azu-dk-note">{t('deck.local_note')}</p>
                                {localDrafts.map((d) => <div className="azu-dk-deckrow" key={d.id}>
                                    <span className="azu-dk-deckname" dir="auto">{d.title}</span>
                                    <span className="azu-dk-deckdate">{t('deck.local_tag')}</span>
                                    <button type="button" className="azu-dk-btn azu-dk-open" onClick={() => { setSettings(d.settings); setSlides(d.slides); setSavedId(null); setMsg(null); }}>{t('deck.open')}</button>
                                    <button type="button" className="azu-dk-deldeck" onClick={() => { const next = readLocalDrafts().filter((x) => x.id !== d.id); writeLocalDrafts(next); setLocalDrafts(next); }}>{t('deck.del_deck')}</button>
                                </div>)}
                            </div> : null}
                            {decksBusy ? <p className="azu-dk-note">{t('deck.loading')}</p>
                                : decks.length ? decks.map((d) => <div className="azu-dk-deckrow" key={d.id}>
                                    <span className="azu-dk-deckname" dir="auto">{d.title || t('deck.untitled')}</span>
                                    <span className="azu-dk-deckdate">{deckDate(d.updated_at)}</span>
                                    <button type="button" className="azu-dk-btn azu-dk-open" onClick={() => void onOpenDeck(d.id)}>{t('deck.open')}</button>
                                    <button type="button" className={confirmDel === d.id ? 'azu-dk-deldeck on' : 'azu-dk-deldeck'}
                                        onClick={() => void onDeleteDeck(d.id)}>{confirmDel === d.id ? t('deck.del_confirm') : t('deck.del_deck')}</button>
                                </div>)
                                : <p className="azu-dk-note">{t('deck.no_decks')}</p>}
                        </details>
                        <details className="azu-dk-paste" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) void loadVersions(); }}>
                            <summary>{t('deck.versions')}{vers && vers.versions.length ? ` · ${vers.versions.length}` : ''}</summary>
                            <p className="azu-dk-note">{t('deck.versions_note', { n: VERSIONS_KEEP })}</p>
                            {!savedId ? <p className="azu-dk-note">{t('deck.versions_need_save')}</p>
                                : versBusy ? <p className="azu-dk-note">{t('deck.loading')}</p>
                                    : vers && vers.versions.length ? <>
                                        {vers.versions.map((v) => <div className="azu-dk-deckrow" key={v.seq}>
                                            <span className="azu-dk-deckname" dir="auto">{t('deck.version_seq', { n: v.seq })} · {v.title || t('deck.untitled')}</span>
                                            <span className="azu-dk-deckdate">{v.bytes} {t('deck.bytes')}</span>
                                            <button type="button" className={confirmVer === v.seq ? 'azu-dk-deldeck on' : 'azu-dk-btn azu-dk-open'}
                                                onClick={() => void onRestore(v.seq)} disabled={versBusy}>
                                                {confirmVer === v.seq ? t('deck.del_confirm') : t('deck.version_restore')}
                                            </button>
                                        </div>)}
                                        <p className="azu-dk-note">{t('deck.versions_bytes', { n: vers.bytes })}</p>
                                    </>
                                        : <p className="azu-dk-note">{t('deck.versions_empty')}</p>}
                        </details>
                        {deckMsg && <p className={deckMsg.kind === 'ok' ? 'azu-dk-msg ok' : 'azu-dk-msg err'} role="status" dir="auto"><span>{deckMsg.text}</span></p>}
                    </>}
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">AI</span>{t('deck.ai')}</h2>
                    <details className="azu-dk-ai" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && signedIn) void loadAi(); }}>
                        <summary>{t('deck.ai_open')}</summary>
                        <p className="azu-dk-note">{t('deck.ai_note')}</p>
                        <ul className="azu-dk-ai-limits">
                            <li>{t('deck.ai_does')}</li>
                            <li>{t('deck.ai_not')}</li>
                            <li>{t('deck.ai_charge')}</li>
                        </ul>
                        {!signedIn ? <p className="azu-dk-note">{t('deck.ai_signin')}</p> : <>
                            <p className="azu-dk-ai-left" dir="auto">
                                {ai.left === null ? t('deck.ai_left_unknown') : t('deck.ai_left', { n: ai.left, cap: ai.cap })}
                            </p>
                            <textarea dir="auto" rows={2} maxLength={500} value={aiAsk} placeholder={t('deck.ai_ask_ph')}
                                aria-label={t('deck.ai_ask_ph')} onChange={(e) => setAiAsk(e.target.value)} />
                            <button type="button" className="azu-dk-btn azu-dk-ai-go" onClick={() => void askAi()} disabled={aiBusy || aiAsk.trim().length < 4}>
                                {aiBusy ? t('deck.ai_working') : t('deck.ai_ask')}
                            </button>
                            {aiErr ? <p className="azu-dk-msg err" role="alert" dir="auto"><span>{aiErr}</span></p> : null}
                            {aiAns ? <div className="azu-dk-ai-ans" dir="auto">
                                <p className="azu-dk-ai-head">{t('deck.ai_answer')}</p>
                                <div className="azu-dk-ai-text">{aiAns}</div>
                                <button type="button" className="azu-dk-btn" onClick={() => { void navigator.clipboard?.writeText(aiAns); }}>{t('deck.ai_copy')}</button>
                            </div> : null}
                        </>}
                    </details>
                </div>
            </div>

            <aside className="azu-dk-side">
                <div className="azu-dk-preview">
                    <div className="azu-dk-preview-head">
                        <button type="button" className="azu-dk-btn azu-dk-pdf" onClick={() => setPrinting(true)}>{t('deck.pdf')}</button>
                        <button type="button" className="azu-dk-btn azu-dk-fullbtn" onClick={() => setFull(true)}>{t('deck.full')}</button>
                        <span>{t('deck.preview')}</span>
                        <span className="azu-dk-count">{t('deck.of', { i: Math.min(at + 1, plan.length), n: plan.length })}</span>
                        {stepInfo ? <span className="azu-dk-count azu-dk-step">{t('deck.step_of', { i: stepInfo.i, n: stepInfo.n })}</span> : null}
                    </div>
                    {cur ? <Stage p={cur} s={settings} onMove={moveImage} onMoveIcon={moveIcon} logoSrc={logoSrcUrl} /> : <div className="azu-dk-stage azu-dk-stage-empty">{t('deck.empty_preview')}</div>}
                    <div className="azu-dk-nav">
                        <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.max(0, v - 1))} disabled={at === 0}
                            aria-label={t('deck.prev')} title={t('deck.prev')}><Icon name="back" size={16} /></button>
                        <span className="azu-dk-count">{t('deck.count', { n: plan.length })}</span>
                        <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.min(plan.length - 1, v + 1))} disabled={at >= plan.length - 1}
                            aria-label={t('deck.next')} title={t('deck.next')}><Icon name="arrow" size={16} /></button>
                    </div>
                </div>

                {actionsNode}
            </aside>
        </div>
        {undoBar && createPortal(<div className="azu-dk-undo" role="status">
            <span>{t('deck.slide_deleted')}</span>
            <button type="button" className="azu-dk-undo-btn" onClick={() => { undo(); setUndoBar(false); }}>{t('deck.undo')}</button>
            <button type="button" className="azu-dk-undo-x" aria-label={t('deck.undo_close')} title={t('deck.undo_close')} onClick={() => setUndoBar(false)}><Icon name="close" size={16} /></button>
        </div>, document.body)}
    </section>;
}

/* Whatever goes wrong inside the tool, the page keeps its shape. A blank screen with no
   way out is the worst outcome for a student who is already writing their presentation. */
class DeckBoundary extends React.Component<{ children: React.ReactNode }, { broken: boolean }> {
    state = { broken: false };
    static getDerivedStateFromError() { return { broken: true }; }
    render() {
        if (!this.state.broken) return this.props.children;
        const en = readLang() === 'en';
        return <section className="azu-section azu-flow azu-dk-page">
            <h1 className="azu-title">{en ? 'The builder hit a problem' : 'حصلت مشكلة في منشئ العرض'}</h1>
            <p className="azu-lead">{en
                ? 'Your saved draft could not be read. Start over to clear it and open a clean page.'
                : 'مسودتك المحفوظة مقدرتش تتقرا. ابدأ من جديد عشان تتمسح وتفتح صفحة نضيفة.'}</p>
            <button type="button" className="azu-dk-build" onClick={() => {
                try { localStorage.removeItem(DRAFT); } catch { /* التخزين مقفول */ }
                location.reload();
            }}>{en ? 'Start over' : 'ابدأ من جديد'}</button>
        </section>;
    }
}

export function DeckMakerPage() {
    return <DeckBoundary><DeckMakerInner /></DeckBoundary>;
}
