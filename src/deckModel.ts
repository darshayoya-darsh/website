/* Presentation builder model: the student's slides turn into a flat list of slides
   (one point per press when "progressive" is on) and then into a .pptx file.
   The file is built in the browser with PptxGenJS — no server, no upload, no account.

   Deliberate limits, learned the hard way on this project:
   - No embedded fonts and no hand-written animation XML. Both broke the file on
     PowerPoint for Android. Fonts are named only, and motion is replaced by
     splitting the content across more slides. */

import { iconPng, ICON_LABEL } from './deckIcons';

export type TemplateId = 'cream' | 'white' | 'dark' | 'graphite' | 'neutral';
export type FontId = 'cairo' | 'almarai' | 'office' | 'tahoma' | 'tajawal' | 'amiri' | 'notokufi' | 'notonaskh' | 'readex' | 'plex' | 'messiri' | 'changa' | 'lalezar' | 'mada' | 'rubik' | 'alexandria';
export type DeckLang = 'ar' | 'en';

/* جدول الشريحة: صفوف من خلايا نصية، وأول صف ممكن يكون عنوان. */
/* ستايل خلية: لون خلفية ولون نص من ألوان القالب، مش أكواد hex حرة — كده الجدول
   بيفضل متناسق مع أي قالب وأي ألوان شريحة اختارها الطالب. */
export type DeckCellStyle = { fill?: 'accent' | 'soft' | 'ink'; ink?: 'auto' | 'bandInk' | 'ink' | 'accent' };
export type DeckNumFmt = { dec: number; sep: boolean };
export type DeckTable = {
    rows: string[][];
    header: boolean;
    /* مفاتيح الخلايا "صف,عمود" (من الصفر). */
    cells?: Record<string, DeckCellStyle>;
    /* تنسيق الأرقام: عدد الخانات العشرية والفاصلة الألفية. */
    numFmt?: DeckNumFmt;
};
/* سقف الجدول اتوسّع: الجدول الطويل بيتقسم على شرائح (تابع) بدل ما صفوفه تتقص. */
export const TABLE_MAX_ROWS = 60;
export const TABLE_MAX_COLS = 6;
export const TABLE_MIN_ROWS = 2;
export const TABLE_MIN_COLS = 2;

/* بترجّع نسخة سليمة من الجدول أو undefined: بتقصّ الزيادة وبتوحّد عدد الأعمدة. */
export function cleanTable(v: unknown): DeckTable | undefined {
    const tb = v as { rows?: unknown; header?: unknown; cells?: unknown; numFmt?: unknown } | null | undefined;
    if (!tb || !Array.isArray(tb.rows)) return undefined;
    const rows = (tb.rows as unknown[])
        .filter((r) => Array.isArray(r))
        .slice(0, TABLE_MAX_ROWS)
        .map((r) => (r as unknown[]).slice(0, TABLE_MAX_COLS).map((c) => (typeof c === 'string' ? c : '')));
    if (rows.length < TABLE_MIN_ROWS) return undefined;
    const cols = Math.max(TABLE_MIN_COLS, ...rows.map((r) => r.length));
    const out: DeckTable = { header: !!tb.header, rows: rows.map((r) => Array.from({ length: cols }, (_, j) => r[j] ?? '')) };
    /* الخلايا الملوّنة: بس اللي جوه الجدول الحالي، ومفاتيحها صحيحة. */
    if (tb.cells && typeof tb.cells === 'object') {
        const cells: Record<string, DeckCellStyle> = {};
        for (const [k, v2] of Object.entries(tb.cells as Record<string, unknown>)) {
            const m = /^(\d{1,2}),(\d{1,2})$/.exec(k);
            if (!m) continue;
            const ri = Number(m[1]), ci = Number(m[2]);
            if (ri >= rows.length || ci >= cols) continue;
            const st = (v2 || {}) as { fill?: unknown; ink?: unknown };
            const fill = st.fill === 'accent' || st.fill === 'soft' || st.fill === 'ink' ? st.fill : undefined;
            const ink = st.ink === 'auto' || st.ink === 'bandInk' || st.ink === 'ink' || st.ink === 'accent' ? st.ink : undefined;
            if (fill || ink) cells[`${ri},${ci}`] = { ...(fill ? { fill } : {}), ...(ink ? { ink } : {}) };
        }
        if (Object.keys(cells).length) out.cells = cells;
    }
    const nf = tb.numFmt as { dec?: unknown; sep?: unknown } | undefined;
    if (nf && typeof nf === 'object') {
        const dec = Number(nf.dec);
        out.numFmt = { dec: Number.isFinite(dec) ? Math.min(3, Math.max(0, Math.round(dec))) : 2, sep: nf.sep !== false };
    }
    return out;
}

/* تنسيق رقم الخلية: بيتطبق على الأرقام الصريحة بس (مفيش نص ولا رموز)، عشان
   ما نفسدش خلية فيها وحدة أو علامة. */
export function fmtCellText(text: string, f?: DeckNumFmt): string {
    if (!f) return text;
    const t = text.trim();
    if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return text;
    const n = Number(t);
    if (!Number.isFinite(n)) return text;
    const fixed = n.toFixed(f.dec);
    if (!f.sep) return fixed;
    const [ip, fp] = fixed.split('.');
    const sign = ip.startsWith('-') ? '-' : '';
    const digits = sign ? ip.slice(1) : ip;
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + grouped + (fp ? `.${fp}` : '');
}

/* رسم بياني في الشريحة: أعمدة أو خط أو دائري، ببيانات بيدخلها المستخدم. */
export type DeckChartSeries = { name: string; values: number[] };
export type DeckChart = {
    type: 'bar' | 'line' | 'pie';
    title: string;
    /* عناوين المحاور ووضع القيم على الأعمدة — اختيارية، وبتتكتب في الملف كمان. */
    xTitle?: string;
    yTitle?: string;
    showValues?: boolean;
    /* الصفوف = الأسماء + قيم السلسلة الأولى. السلسلة الأولى عمرها ما بتتشال،
       عشان العروض المحفوظة القديمة تفضل شغالة زي ما هي. */
    rows: { label: string; value: number }[];
    /* سلاسل زيادة (بحد أقصى ٢) — كل واحدة بقيم بعدد الصفوف. */
    series?: DeckChartSeries[];
};
export const CHART_MIN_ROWS = 2;
export const CHART_MAX_ROWS = 8;
export const CHART_MAX_SERIES = 3;
export function chartTypeOf(v: unknown): DeckChart['type'] { return v === 'line' || v === 'pie' ? v : 'bar'; }
export function cleanChart(v: unknown): DeckChart | undefined {
    const c = v as { type?: unknown; title?: unknown; rows?: unknown } | null | undefined;
    if (!c || !Array.isArray(c.rows)) return undefined;
    const rows = (c.rows as unknown[]).slice(0, CHART_MAX_ROWS).map((r) => {
        const rr = (r || {}) as { label?: unknown; value?: unknown };
        const n = Number(rr.value);
        return { label: typeof rr.label === 'string' ? rr.label.slice(0, 24) : '', value: Number.isFinite(n) ? n : 0 };
    });
    if (rows.length < CHART_MIN_ROWS) return undefined;
    const cx = c as { xTitle?: unknown; yTitle?: unknown; showValues?: unknown; series?: unknown };
    const type = chartTypeOf(c.type);
    /* الرسم الدائري سلسلة واحدة بطبيعته: السلاسل الزيادة بتتشال بدل ما تتخزن وتبان مكسورة. */
    const rawSeries = type !== 'pie' && Array.isArray(cx.series) ? (cx.series as unknown[]).slice(0, CHART_MAX_SERIES - 1) : [];
    const series: DeckChartSeries[] = rawSeries.map((x, si) => {
        const ss = (x || {}) as { name?: unknown; values?: unknown };
        const vals = Array.isArray(ss.values) ? (ss.values as unknown[]) : [];
        return {
            name: typeof ss.name === 'string' && ss.name.trim() ? ss.name.slice(0, 20) : String(si + 2),
            values: rows.map((_, i) => { const n = Number(vals[i]); return Number.isFinite(n) ? n : 0; }),
        };
    });
    return {
        type,
        title: typeof c.title === 'string' ? c.title.slice(0, 60) : '',
        xTitle: typeof cx.xTitle === 'string' ? cx.xTitle.slice(0, 40) : '',
        yTitle: typeof cx.yTitle === 'string' ? cx.yTitle.slice(0, 40) : '',
        showValues: cx.showValues === true,
        rows,
        ...(series.length ? { series } : {}),
    };
}

/* ألوان اختيارية للشريحة: نص، خلفية، لون التمييز، وإطار الصورة. بتغلب ألوان القالب. */
export type SlideColors = { ink?: string; bg?: string; accent?: string; frame?: string };
const HEX6 = /^#?([0-9a-fA-F]{6})$/;
export function cleanHex(v: unknown): string | undefined {
    if (typeof v !== 'string') return undefined;
    const m = HEX6.exec(v.trim());
    return m ? m[1].toLowerCase() : undefined;
}
export function cleanColors(v: unknown): SlideColors | undefined {
    const c = (v || {}) as Record<string, unknown>;
    const out: SlideColors = {};
    const ink = cleanHex(c.ink), bg = cleanHex(c.bg), accent = cleanHex(c.accent), frame = cleanHex(c.frame);
    if (ink) out.ink = ink;
    if (bg) out.bg = bg;
    if (accent) out.accent = accent;
    if (frame) out.frame = frame;
    return Object.keys(out).length ? out : undefined;
}

export type ImgShape = 'rect' | 'round' | 'circle';
/* موضع الصورة وحجمها داخل الشريحة بوحدات التصميم (1000×562). */
export type ImgPos = { x?: number; y?: number; w?: number; rot?: number; z?: 'front' | 'back' };
export function imgPosOf(v: unknown): ImgPos | undefined {
    const o = v as ImgPos | null | undefined;
    if (!o || typeof o !== 'object') return undefined;
    const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : undefined);
    const out: ImgPos = {};
    const x = num(o.x), y = num(o.y), w = num(o.w), rot = num(o.rot);
    if (x !== undefined) out.x = Math.max(0, Math.min(1000, x));
    if (y !== undefined) out.y = Math.max(0, Math.min(562, y));
    if (w !== undefined) out.w = Math.max(80, Math.min(1000, w));
    if (rot !== undefined) out.rot = Math.max(-180, Math.min(180, rot));
    if (o.z === 'front' || o.z === 'back') out.z = o.z;
    return Object.keys(out).length ? out : undefined;
}

/* حد الصورة النهائي: جوّه الشريحة، تحت شريط العنوان، وبرّه ركن الشعار.
   بيتحسب وقت العرض والتصدير كمان، مش وقت السحب بس. */
export function clampImg(pos: ImgPos | undefined, shape: ImgShape, rot = 0, logo = logoRect(true, 'md'), defX?: number): { x: number; y: number; w: number; h: number } {
    const base = shape === 'circle' ? 295 : 405;
    const w = Math.max(120, Math.min(900, pos?.w ?? base));
    const h = w * (295 / base);
    /* الإطار بعد التدوير: نلفّ الصندوق حول مركزه، فالحدود والركن تُحسب على الامتداد الفعلي. */
    const rad = (Math.abs(rot) % 180) * Math.PI / 180;
    const cs = Math.abs(Math.cos(rad));
    const sn = Math.abs(Math.sin(rad));
    const bw = w * cs + h * sn;
    const bh = w * sn + h * cs;
    const minCx = bw / 2;
    const maxCx = 1000 - bw / 2;
    const minCy = 92 + bh / 2;
    const maxCy = 562 - bh / 2;
    let cx = Math.max(minCx, Math.min(maxCx, (pos?.x ?? (defX !== undefined ? defX : 1000 - 70 - w)) + w / 2));
    let cy = Math.max(minCy, Math.min(maxCy, (pos?.y ?? 147) + h / 2));
    /* نفس إحداثيات الشعار بالظبط زي ما هي متحسوبة في logoRect. */
    const logoX0 = logo.x;
    const logoX1 = logo.x + logo.w;
    const logoY0 = logo.y;
    const gap = 14;
    const logoLeft = logo.x < 500;
    const hitsLogo = cx + bw / 2 > logoX0 - gap && cx - bw / 2 < logoX1 + gap && cy + bh / 2 > logoY0 - gap;
    if (hitsLogo) {
        /* فوق الركن لو المساحة فوقه كفاية، وإلا نزحلق بعيد عنه أفقيًا — مش فوقه. */
        const upCy = logoY0 - gap - bh / 2;
        if (upCy >= minCy) cy = Math.min(maxCy, upCy);
        else if (logoLeft) cx = Math.min(maxCx, Math.max(cx, logoX1 + gap + bw / 2));
        else cx = Math.max(minCx, Math.min(cx, logoX0 - gap - bw / 2));
    }
    return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
}

export const MAX_SLIDE_IMAGES = 3;
export const IMAGE_NAME_MAX = 60;

/* اسم الصورة إجباري: مفيش صورة بتتحفظ أو تتصدّر من غير اسم. الاسم هو اللي بيظهر
   تحت الصورة وفي وصف الصورة جوه الملف، مش اسم الملف الخام. */
export function imgName(v: unknown): string {
    return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, IMAGE_NAME_MAX) : '';
}
export function nameFromFile(fileName: string): string {
    const base = (fileName || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim();
    return base.slice(0, IMAGE_NAME_MAX);
}

/* قص الصورة: تكبير ١–٣ مرات وتحريك جوه الإطار (نسبة من الفايض). */
export type DeckCrop = { zoom: number; ox: number; oy: number };
export function cleanCrop(v: unknown): DeckCrop | undefined {
    const c = v as { zoom?: unknown; ox?: unknown; oy?: unknown } | null | undefined;
    if (!c || typeof c !== 'object') return undefined;
    const z = Number(c.zoom);
    const ox = Number(c.ox);
    const oy = Number(c.oy);
    if (!Number.isFinite(z) || z <= 1.001) return undefined;
    const clamp = (n: number) => (Number.isFinite(n) ? Math.max(-50, Math.min(50, Math.round(n))) : 0);
    return { zoom: Math.min(3, Math.max(1.01, Math.round(z * 100) / 100)), ox: clamp(ox), oy: clamp(oy) };
}
export type DeckExtraImage = { src: string; path?: string; name: string; crop?: DeckCrop };
export type DeckImageItem = { src: string; name: string; shape?: ImgShape; shadow?: number; crop?: DeckCrop };

/* شكل/أيقونة علمية على الشريحة: النوع والموضع والحجم بوحدات 1000×562. */
export type DeckIcon = { id: string; icon: string; x: number; y: number; w: number; label?: string; ink?: 'accent' | 'ink'; color?: string };
export const ICON_MIN_W = 40;
export const ICON_MAX_W = 220;

export function clampIcon(v: { x?: number; y?: number; w?: number }): { x: number; y: number; w: number } {
    const w = Math.max(ICON_MIN_W, Math.min(ICON_MAX_W, Math.round(v.w ?? 90)));
    const x = Math.max(0, Math.min(1000 - w, Math.round(v.x ?? 90)));
    const y = Math.max(0, Math.min(562 - w, Math.round(v.y ?? 140)));
    return { x, y, w };
}

export function cleanIcons(v: unknown): DeckIcon[] | undefined {
    if (!Array.isArray(v)) return undefined;
    const out: DeckIcon[] = [];
    for (const raw of v) {
        const o = raw as DeckIcon | null;
        if (!o || typeof o.icon !== 'string' || !o.icon) continue;
        const g = clampIcon(o);
        out.push({
            id: typeof o.id === 'string' && o.id ? o.id : `ic-${o.icon}-${g.x}-${g.y}`,
            icon: o.icon,
            x: g.x, y: g.y, w: g.w,
            label: typeof o.label === 'string' && o.label.trim() ? o.label.trim().slice(0, 60) : undefined,
            ink: o.ink === 'ink' ? 'ink' : 'accent',
            color: typeof o.color === 'string' && /^[0-9a-f]{6}$/i.test(o.color) ? o.color.toUpperCase() : undefined,
        });
        if (out.length >= 8) break;
    }
    return out.length ? out : undefined;
}

export type DeckSlide = { id: string; title: string; bullets: string; notes?: string; image?: string; imagePath?: string; imgShape?: ImgShape; imgShadow?: number; imgPos?: ImgPos; imgCrop?: DeckCrop; imageName?: string; extra?: DeckExtraImage[]; table?: DeckTable; chart?: DeckChart; colors?: SlideColors; icons?: DeckIcon[]; imgSide?: ImgSide; imgScale?: number };
export function imgShapeOf(v: unknown): ImgShape { return v === 'circle' || v === 'round' ? v : 'rect'; }
export function shadowOf(v: unknown): number {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
}

export type DeckSettings = {
    title: string;
    subtitle: string;
    author: string;
    date: string;
    /* غلاف متقدم (اختياري): بيانات الجامعة/الكلية/القسم والمشرف. */
    university: string;
    faculty: string;
    department: string;
    supervisor: string;
    /* المراجع: سطر لكل مرجع، بتطلع شريحة مرقّمة قبل شريحة الختام. */
    refs: string;
    lang: DeckLang;
    template: TemplateId;
    font: FontId;
    progressive: boolean;
    numbers: boolean;
    closing: boolean;
    logo: boolean;
    /* الشعار: على كل الشرائح، أو على الغلاف بس، أو من غيره. */
    logoMode?: LogoMode;
    /* حجم اللوجو: اللوجو إجباري على كل شريحة، والتحكم الوحيد في حجمه. */
    logoSz?: LogoSz;
};

export type LogoSz = 'sm' | 'md' | 'lg';
export type LogoMode = 'all' | 'cover' | 'none';
export function logoModeOf(s: { logo?: boolean; logoMode?: LogoMode }): LogoMode {
    const m = s.logoMode;
    if (m === 'all' || m === 'cover' || m === 'none') return m;
    return s.logo === false ? 'none' : 'all';
}
export const LOGO_PX: Record<LogoSz, number> = { sm: 46, md: 70, lg: 96 };
export const LOGO_IN: Record<LogoSz, number> = { sm: 0.46, md: 0.7, lg: 0.96 };
export function logoSize(v: unknown): LogoSz {
    return v === 'sm' || v === 'lg' ? v : 'md';
}

/* إحداثيات الشعار في الشريحة بوحدات التصميم (1000×562) — دالة واحدة للمعاينة وللملف،
   عشان مستحيل يختلفوا: العربي يمين تحت، الإنجليزي شمال تحت، والغلاف فوق ناحية الحرف. */
export function logoRect(rtl: boolean, sz: unknown, kind: 'cover' | 'body' = 'body'): { x: number; y: number; w: number; h: number } {
    const s = LOGO_PX[logoSize(sz)];
    /* الغلاف: النص في ناحية واللوجو في الناحية التانية — عربي النص يمين واللوجو شمال،
       وإنجليزي العكس. (قبل كده كان اللوجو في نفس ناحية النص فبيتغطى). */
    if (kind === 'cover') return { x: rtl ? 62 : 1000 - 62 - s, y: 45, w: s, h: s };
    return { x: rtl ? 1000 - 45 - s : 45, y: 562 - 35 - s, w: s, h: s };
}

/* شريط نص الغلاف: بيبدأ بعد اللوجو بمسافة أمان وبيخلص عند الهامش التاني، عشان أي عنوان
   أو اسم طويل ما يوصلش للوجو. نفس الأرقام في المعاينة والملف. */
/* تاريخ الغلاف بلغة الواجهة: العربي مابيعرضش أسماء شهور إنجليزي. */
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export function coverDate(v: string, rtl: boolean): string {
    const s = (v || '').trim();
    if (!rtl || !s) return s;
    const m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(s);
    if (!m) return s;
    const i = EN_MONTHS.indexOf(m[2].toLowerCase());
    return i < 0 ? s : `${m[1]} ${AR_MONTHS[i]} ${m[3]}`;
}

export function coverTextBand(rtl: boolean, sz: unknown): { x: number; w: number } {
    const l = logoRect(rtl, sz, 'cover');
    const gap = 24;
    const margin = 90;
    if (rtl) {
        const x = l.x + l.w + gap;
        return { x, w: Math.max(320, 1000 - margin - x) };
    }
    const x = margin;
    return { x, w: Math.max(320, l.x - gap - x) };
}

/* آخر نقطة يقدر المحتوى يوصلها من غير ما يركب على الشعار. الشعار في ركن، وأي محتوى
   بيمتد تحتيه (جدول، رسم، نقط) بيقف قبله بمسافة أمان. */
export function contentBottom(rtl: boolean, sz: unknown, x0: number, x1: number, defBottom: number): number {
    const r = logoRect(rtl, sz);
    const overlap = x0 < r.x + r.w && x1 > r.x;
    return overlap ? Math.min(defBottom, r.y - 8) : defBottom;
}

/* شبكة صور الشريحة (٢ أو ٣ صور) بوحدات التصميم 1000×562: نفس الأرقام للمعاينة
   والتصدير. الصور بتتوزّع عمودين، وكل خانة بنسبة ٣:٢ واسمها تحتها. */
export const IMG_CELL_ASPECT = 1.5;
export const IMG_CAP_H = 22;
export type ImgCell = { x: number; y: number; w: number; h: number };
export function imageGrid(n: number, colX: number, colW: number, top: number, bottom: number): ImgCell[] {
    const count = Math.max(1, Math.min(MAX_SLIDE_IMAGES, n));
    const cols = count === 1 ? 1 : 2;
    const rows = Math.ceil(count / cols);
    const gapX = 12, gapY = 12;
    const avail = Math.max(60, bottom - top);
    let w = (colW - gapX * (cols - 1)) / cols;
    let h = w / IMG_CELL_ASPECT;
    const need = rows * (h + IMG_CAP_H) + (rows - 1) * gapY;
    if (need > avail) {
        const k = (avail - rows * IMG_CAP_H - (rows - 1) * gapY) / (rows * h);
        h *= Math.max(0.3, k);
        w = h * IMG_CELL_ASPECT;
    }
    const blockH = rows * (h + IMG_CAP_H) + (rows - 1) * gapY;
    const y0 = top + Math.max(0, (avail - blockH) / 2);
    const out: ImgCell[] = [];
    for (let i = 0; i < count; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const inRow = r === rows - 1 && count % cols ? count % cols : cols;
        const rowW = inRow * w + (inRow - 1) * gapX;
        const x0 = colX + (colW - rowW) / 2;
        out.push({ x: Math.round(x0 + c * (w + gapX)), y: Math.round(y0 + r * (h + IMG_CAP_H + gapY)), w: Math.round(w), h: Math.round(h) });
    }
    return out;
}

/* ناحية الصور بالنسبة للنص، وحجمها. الافتراضي: الناحية البعيدة عن النص. */
export type ImgSide = 'auto' | 'left' | 'right' | 'top' | 'bottom';
export function imgSideOf(v: unknown, rtl: boolean): 'left' | 'right' | 'top' | 'bottom' {
    if (v === 'left' || v === 'right' || v === 'top' || v === 'bottom') return v;
    return rtl ? 'left' : 'right';
}
export function imgScaleOf(v: unknown): number {
    const n = Number(v);
    if (!Number.isFinite(n)) return 100;
    return Math.max(50, Math.min(140, Math.round(n)));
}

export type ImgPlan = {
    mode: 'column' | 'band';
    cells: ImgCell[];
    textX: number; textW: number; textTop: number; textH: number;
};

/* تخطيط الصور والنص مع بعض: عمود جانب النص أو شريط فوقه/تحته. نفس الدالة
   بتستخدمها المعاينة والتصدير، فأرقام الشاشة هي أرقام الملف. */
export function imagePlan(n: number, side: 'left' | 'right' | 'top' | 'bottom', scalePct: number, rtl: boolean, logoSz: unknown, contentTop: number, defBottom: number): ImgPlan {
    const k = imgScaleOf(scalePct) / 100;
    const gap = 12;
    /* صورة واحدة مالهاش شريط فوق/تحت: بترجع عمود في الناحية اللي هي واقفة فيها. */
    if (n < 2 && (side === 'top' || side === 'bottom')) side = 'right';
    if (side === 'top' || side === 'bottom') {
        const W = 820;
        const cols = Math.max(1, Math.min(MAX_SLIDE_IMAGES, n));
        const cellW = ((W - gap * (cols - 1)) / cols) * k;
        const cellH = cellW / IMG_CELL_ASPECT;
        const bandH = cellH + IMG_CAP_H;
        const cells: ImgCell[] = [];
        const rowW = cols * cellW + (cols - 1) * gap;
        const x0 = 90 + (W - rowW) / 2;
        const y0 = side === 'top' ? contentTop : defBottom - bandH;
        for (let i = 0; i < cols; i++) cells.push({ x: Math.round(x0 + i * (cellW + gap)), y: Math.round(y0), w: Math.round(cellW), h: Math.round(cellH) });
        const textTop = side === 'top' ? y0 + bandH + 14 : contentTop;
        const textBottom = side === 'top' ? defBottom : y0 - 14;
        return { mode: 'band', cells, textX: 90, textW: W, textTop, textH: Math.max(60, textBottom - textTop) };
    }
    const colW = Math.round((n > 1 ? 405 : 405) * k);
    const colX = side === 'left' ? 90 : 1000 - 90 - colW;
    const bottom = contentBottom(rtl, logoSz, colX, colX + colW, defBottom);
    const cells = imageGrid(n, colX, colW, contentTop, bottom);
    const textW = Math.max(240, 1000 - 90 - colW - 90 - 20);
    const textX = side === 'left' ? colX + colW + 20 : 90;
    return { mode: 'column', cells, textX, textW, textTop: contentTop, textH: Math.max(80, defBottom - contentTop) };
}

export function slideImages(sl: DeckSlide): DeckImageItem[] {
    const out: DeckImageItem[] = [];
    if (sl.image) out.push({ src: sl.image, name: imgName(sl.imageName), shape: sl.imgShape, shadow: sl.imgShadow, crop: cleanCrop(sl.imgCrop) });
    for (const e of sl.extra || []) if (e && e.src) out.push({ src: e.src, name: imgName(e.name), shape: sl.imgShape, shadow: sl.imgShadow, crop: cleanCrop(e.crop) });
    return out.slice(0, MAX_SLIDE_IMAGES);
}

/* قص على canvas بنسبة الإطار المطلوب: الناتج صورة مقصوصة فعليًا، فبوربوينت بيعرضها
   زي ما هي من غير بيانات قص ممكن تتفسر غلط. */
export async function cropImage(src: string, crop: DeckCrop | undefined, aspect: number): Promise<string> {
    if (!crop) return src;
    try {
        const img = await new Promise<HTMLImageElement>((res, rej) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = rej;
            i.src = src;
        });
        const W = img.naturalWidth, H = img.naturalHeight;
        let bw = W, bh = W / aspect;
        if (bh > H) { bh = H; bw = H * aspect; }
        bw /= crop.zoom;
        bh /= crop.zoom;
        const maxX = W - bw, maxY = H - bh;
        const sx = Math.max(0, Math.min(maxX, (maxX / 2) * (1 + crop.ox / 50)));
        const sy = Math.max(0, Math.min(maxY, (maxY / 2) * (1 + crop.oy / 50)));
        const c = document.createElement('canvas');
        c.width = Math.round(bw);
        c.height = Math.round(bh);
        const ctx = c.getContext('2d');
        if (!ctx) return src;
        ctx.drawImage(img, sx, sy, bw, bh, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.9);
    } catch {
        return src;
    }
}

export type Template = {
    bg: string; band: string; bandInk: string;
    ink: string; dim: string; accent: string; line: string;
};

/* Every palette is the logo's own teal-and-cream family, the same one the site uses. */
export const TEMPLATES: Record<TemplateId, Template> = {
    cream: { bg: 'F5F0E6', band: '0C3A34', bandInk: 'F5F0E6', ink: '22302D', dim: '5F6F69', accent: '146B5D', line: 'DED6C8' },
    white: { bg: 'FFFFFF', band: '146B5D', bandInk: 'FFFFFF', ink: '1F2E2B', dim: '61706C', accent: '0C3A34', line: 'E2E4DE' },
    dark: { bg: '0C3A34', band: '0C3A34', bandInk: 'F4F8F2', ink: 'F4F8F2', dim: 'BBD1CB', accent: '8FD6C9', line: '2A5C55' },
    graphite: { bg: '2B3333', band: '2B3333', bandInk: 'F5F0E6', ink: 'F5F0E6', dim: 'C7CDC8', accent: 'D9B36A', line: '424B49' },
    /* محايد: بلا لون هوية، رمادي دافئ وطباعة آمنة (أبيض وأسود أو ليزر). */
    neutral: { bg: 'F4F4F2', band: '3A4045', bandInk: 'FAFAF8', ink: '23282B', dim: '6B7278', accent: '4F585E', line: 'DDDDD8' },
};

export const FONTS: Record<FontId, { head: string; body: string; css: string }> = {
    cairo: { head: 'Cairo', body: 'Cairo', css: 'Cairo, Almarai, sans-serif' },
    almarai: { head: 'Almarai', body: 'Almarai', css: 'Almarai, sans-serif' },
    office: { head: 'Arial', body: 'Arial', css: 'Arial, Almarai, sans-serif' },
    /* خطوط موجودة على أي ويندوز/أوفيس: اللي الطالب شايفه هو اللي الدكتور هيشوفه. */
    tahoma: { head: 'Tahoma', body: 'Tahoma', css: 'Tahoma, Arial, sans-serif' },
    tajawal: { head: 'Tajawal', body: 'Tajawal', css: 'Tajawal, Almarai, sans-serif' },
    amiri: { head: 'Amiri', body: 'Amiri', css: 'Amiri, serif' },
    notokufi: { head: 'Noto Kufi Arabic', body: 'Noto Kufi Arabic', css: '"Noto Kufi Arabic", sans-serif' },
    notonaskh: { head: 'Noto Naskh Arabic', body: 'Noto Naskh Arabic', css: '"Noto Naskh Arabic", serif' },
    readex: { head: 'Readex Pro', body: 'Readex Pro', css: '"Readex Pro", sans-serif' },
    plex: { head: 'IBM Plex Sans Arabic', body: 'IBM Plex Sans Arabic', css: '"IBM Plex Sans Arabic", sans-serif' },
    messiri: { head: 'El Messiri', body: 'El Messiri', css: '"El Messiri", sans-serif' },
    changa: { head: 'Changa', body: 'Changa', css: 'Changa, sans-serif' },
    lalezar: { head: 'Lalezar', body: 'Lalezar', css: 'Lalezar, cursive' },
    mada: { head: 'Mada', body: 'Mada', css: 'Mada, sans-serif' },
    rubik: { head: 'Rubik', body: 'Rubik', css: 'Rubik, sans-serif' },
    alexandria: { head: 'Alexandria', body: 'Alexandria', css: 'Alexandria, sans-serif' },
};
/* الخطوط اللي على أي جهاز أولًا — دول الافتراضي والآمن للعرض من جهاز تاني. */
/* خطوط العروض بتتحمّل عند الحاجة بس: ١٠ عائلات كانت في <link> العام وبقت
   تتحمّل أول ما حد يفتح صانع العروض. الموقع نفسه بيستخدم Marcellus/Almarai/Inter/Messiri. */
const DECK_FONT_HREF = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;700;800&family=Alexandria:wght@400;700&family=Changa:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;700&family=Lalezar&family=Mada:wght@400;700&family=Noto+Kufi+Arabic:wght@400;700&family=Noto+Naskh+Arabic:wght@400;700&family=Readex+Pro:wght@400;700&family=Rubik:wght@400;700&family=Tajawal:wght@400;700&display=swap';
let deckFontsAsked = false;
export function ensureDeckFonts(): void {
    if (deckFontsAsked || typeof document === 'undefined') return;
    deckFontsAsked = true;
    if (document.querySelector('link[data-azu-deck-fonts]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = DECK_FONT_HREF;
    l.setAttribute('data-azu-deck-fonts', '1');
    document.head.appendChild(l);
}

export const SYSTEM_FONTS: FontId[] = ['office', 'tahoma'];
export const FONT_ORDER: FontId[] = ['office', 'tahoma', 'cairo', 'tajawal', 'almarai', 'amiri', 'notokufi', 'notonaskh', 'readex', 'plex', 'messiri', 'changa', 'lalezar', 'mada', 'rubik', 'alexandria'];

/* A saved draft from an older build can name a template or a font this build does not
   have. Reading it must never throw: the page has to open whatever is stored. */
export const tplOf = (id: string): Template => TEMPLATES[id as TemplateId] || TEMPLATES.cream;
export const fontOf = (id: string): { head: string; body: string; css: string } => FONTS[id as FontId] || FONTS.cairo;

export const MAX_BULLETS = 8;

/* A point typed as "- x", "• x" or "1. x" keeps its meaning, not its marker. */
const BULLET_MARK = /^(?:[-*•·–—]|\d{1,2}[.)])\s*/;

/* One point longer than this is split at a word boundary instead of being cut:
   a paragraph that runs past the slide edge is worse than two shorter points. */
export const MAX_POINT_CHARS = 150;

function splitLong(line: string): string[] {
    if (line.length <= MAX_POINT_CHARS) return [line];
    const out: string[] = [];
    let rest = line;
    while (rest.length > MAX_POINT_CHARS) {
        const window = rest.slice(0, MAX_POINT_CHARS + 1);
        const cut = Math.max(window.lastIndexOf(' '), window.lastIndexOf('،'), window.lastIndexOf('؛'));
        const at = cut > MAX_POINT_CHARS * 0.55 ? cut : MAX_POINT_CHARS;
        out.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
    }
    if (rest) out.push(rest);
    return out;
}

/* Every point the student wrote, cleaned and split, before the per-slide limit. */
export function pointLines(text: string): string[] {
    return text.split('\n')
        .map((l) => l.trim().replace(BULLET_MARK, '').trim())
        .filter(Boolean)
        .flatMap(splitLong);
}

export function bulletLines(text: string): string[] {
    return pointLines(text).slice(0, MAX_BULLETS);
}

/* Points past the limit are dropped when the file is built; the page offers to split them. */
export function extraBullets(text: string): number {
    return Math.max(0, pointLines(text).length - MAX_BULLETS);
}

/* Longest point as the student typed it, before the automatic split. */
export function longestPoint(text: string): number {
    return text.split('\n')
        .map((l) => l.trim().replace(BULLET_MARK, '').trim())
        .filter(Boolean)
        .reduce((m, l) => Math.max(m, l.length), 0);
}

/* How many extra points the automatic split adds to this slide. */
export function splitExtra(text: string): number {
    const typed = text.split('\n').map((l) => l.trim()).filter(Boolean).length;
    return Math.max(0, pointLines(text).length - typed);
}

export type PlanBullet = { text: string; hot: boolean };
export type PlanSlide = {
    kind: 'cover' | 'body' | 'end';
    title: string;
    subtitle?: string;
    /* معرّف الشريحة اللي الشريحة دي طالعة منها — للتنقل والتمييز في المحرر. */
    srcId?: string;
    /* ملاحظات المتحدث: بتتنقل للملف كـ notes، ومش بتظهر على الشريحة. */
    notes?: string;
    bullets: PlanBullet[];
    page: number;
    numbered?: boolean;
    image?: string;
    /* كل صور الشريحة بالترتيب (الأساسية أول واحدة) وأسماءها. */
    images?: DeckImageItem[];
    imgShape?: ImgShape;
    imgShadow?: number;
    imgPos?: ImgPos;
    imgCrop?: DeckCrop;
    imageName?: string;
    icons?: DeckIcon[];
    imgSide?: ImgSide;
    imgScale?: number;
    table?: DeckTable;
    chart?: DeckChart;
    colors?: SlideColors;
};

/* جدول طويل بيتقسم على أكتر من شريحة: الرأس بيتكرر في كل جزء، والعنوان بياخد «(تابع)».
   من غير كده الصفوف كانت بتتقص عند سقف الشريحة والطالب مش بيعرف إن فيه صفوف ضاعت. */
export const TABLE_ROWS_PER_SLIDE = 8;
export function splitTable(tb: DeckTable, hasBullets: boolean): DeckTable[] {
    const per = hasBullets ? 6 : TABLE_ROWS_PER_SLIDE;
    if (tb.rows.length <= per) return [tb];
    const head = tb.header ? tb.rows[0] : null;
    const body = tb.header ? tb.rows.slice(1) : tb.rows;
    const take = Math.max(1, per - (head ? 1 : 0));
    const out: DeckTable[] = [];
    for (let i = 0; i < body.length; i += take) {
        const slice = body.slice(i, i + take);
        const cells: Record<string, DeckCellStyle> = {};
        for (const [k, v] of Object.entries(tb.cells || {})) {
            const [ri, ci] = k.split(',').map(Number);
            if (head && ri === 0) { cells[k] = v; continue; }
            const idx = ri - (head ? 1 : 0) - i;
            if (idx >= 0 && idx < slice.length) cells[`${idx + (head ? 1 : 0)},${ci}`] = v;
        }
        const part: DeckTable = { header: tb.header, rows: head ? [head, ...slice] : slice };
        if (Object.keys(cells).length) part.cells = cells;
        if (tb.numFmt) part.numFmt = tb.numFmt;
        out.push(part);
    }
    return out;
}

export function cellFill(tok: DeckCellStyle['fill'], accent: string, ink: string, line: string): string | undefined {
    if (tok === 'accent') return accent;
    if (tok === 'ink') return ink;
    if (tok === 'soft') return line;
    return undefined;
}
/* لو الخلية اتلوّنت بلون داكن ومفيش لون نص مختار، النص بيبقى بلون الشريط عشان يبان —
   ده اللي كان بيطلّع رقم داكن على أخضر داكن. */
export function autoInkFor(fill?: DeckCellStyle['fill']): DeckCellStyle['ink'] | undefined {
    return fill === 'accent' || fill === 'ink' ? 'bandInk' : undefined;
}
export function cellInk(tok: DeckCellStyle['ink'], head: boolean, accent: string, ink: string, bandInk: string): string {
    if (tok === 'bandInk') return bandInk;
    if (tok === 'ink') return ink;
    if (tok === 'accent') return accent;
    return head ? bandInk : ink;
}

export function buildPlan(s: DeckSettings, slides: DeckSlide[]): PlanSlide[] {
    const out: PlanSlide[] = [];
    const deckTitle = s.title.trim();
    out.push({ kind: 'cover', title: deckTitle || '—', subtitle: s.subtitle.trim(), bullets: [], page: 0 });
    let page = 1;
    const css = FONTS[s.font].css;
    /* علامة التكملة بتتبع لغة العنوان نفسه: عرض إنجليزي بعنوان عربي لازم ياخد «(تابع)». */
    const contFor = (title: string) => (/[\u0600-\u06FF]/.test(title) ? ' (تابع)' : ' (cont.)');
    const cont = contFor(deckTitle);
    for (const sl of slides) {
        const title = sl.title.trim();
        const bs = bulletLines(sl.bullets);
        if (!bs.length) {
            /* شريحة من غير نقط بس فيها صورة أو جدول أو رسم: بتدخل بكل اللي فيها —
               الصورة كانت بتتشال هنا لو الشريحة ملهاش نقط. */
            if (title || sl.table || sl.chart || sl.image) {
                const tchunks = sl.table ? splitTable(sl.table, false) : [];
                out.push({ kind: 'body', title, bullets: [], page: page++, srcId: sl.id, notes: sl.notes, table: tchunks[0], chart: sl.chart, colors: sl.colors, image: sl.image, images: slideImages(sl), imgCrop: cleanCrop(sl.imgCrop), imgShape: sl.imgShape, imgShadow: sl.imgShadow, imgPos: sl.imgPos, icons: cleanIcons(sl.icons), imgSide: sl.imgSide, imgScale: sl.imgScale });
                for (let t = 1; t < tchunks.length; t++) {
                    out.push({ kind: 'body', title: `${title}${contFor(title)}`.trim(), bullets: [], page: page++, srcId: sl.id, table: tchunks[t], colors: sl.colors });
                }
            }
            continue;
        }
        /* Points that cannot fit on one slide at the smallest readable size move to a
           "(cont.)" slide instead of running past the edge of the slide. */
        const chunks: string[][] = [];
        let rest = bs;
        while (rest.length) {
            let take = rest.length;
            while (take > 1 && !bodyFits(rest.slice(0, take), css)) take--;
            chunks.push(rest.slice(0, take));
            rest = rest.slice(take);
        }
        const tchunks2 = sl.table ? splitTable(sl.table, true) : [];
        for (let c = 0; c < chunks.length; c++) {
            const head = c === 0 ? title : `${title}${contFor(title)}`.trim();
            const chunk = chunks[c];
            if (!s.progressive) {
                out.push({ kind: 'body', title: head, bullets: chunk.map((b) => ({ text: b, hot: false })), page: page++, srcId: sl.id, notes: c === 0 ? sl.notes : undefined, image: c === 0 ? sl.image : undefined, images: c === 0 ? slideImages(sl) : undefined, imgCrop: c === 0 ? cleanCrop(sl.imgCrop) : undefined, imgShape: c === 0 ? sl.imgShape : undefined, imgShadow: c === 0 ? sl.imgShadow : undefined, imgPos: c === 0 ? sl.imgPos : undefined, table: c === 0 ? tchunks2[0] : undefined, chart: c === 0 ? sl.chart : undefined, colors: c === 0 ? sl.colors : undefined, icons: c === 0 ? cleanIcons(sl.icons) : undefined, imgSide: c === 0 ? sl.imgSide : undefined, imgScale: c === 0 ? sl.imgScale : undefined });
                continue;
            }
            for (let k = 0; k < chunk.length; k++) {
                out.push({
                    kind: 'body',
                    title: head,
                    bullets: chunk.slice(0, k + 1).map((b, i) => ({ text: b, hot: i === k })),
                    page: page++,
                    srcId: sl.id,
                    notes: c === 0 && k === 0 ? sl.notes : undefined,
                    image: c === 0 && k === 0 ? sl.image : undefined,
                    images: c === 0 && k === 0 ? slideImages(sl) : undefined,
                    imgCrop: c === 0 && k === 0 ? cleanCrop(sl.imgCrop) : undefined,
                    imgShape: c === 0 && k === 0 ? sl.imgShape : undefined,
                    imgShadow: c === 0 && k === 0 ? sl.imgShadow : undefined,
                    imgPos: c === 0 && k === 0 ? sl.imgPos : undefined,
                    icons: c === 0 && k === 0 ? cleanIcons(sl.icons) : undefined,
                    imgSide: c === 0 && k === 0 ? sl.imgSide : undefined,
                    imgScale: c === 0 && k === 0 ? sl.imgScale : undefined,
                    table: c === 0 && k === 0 ? tchunks2[0] : undefined,
                    chart: c === 0 && k === 0 ? sl.chart : undefined,
                    colors: c === 0 && k === 0 ? sl.colors : undefined,
                });
            }
        }
        for (let t = 1; t < tchunks2.length; t++) {
            out.push({ kind: 'body', title: `${title}${contFor(title)}`.trim(), bullets: [], page: page++, srcId: sl.id, table: tchunks2[t], colors: sl.colors });
        }
    }
    /* صفحة المراجع: مرقّمة، وبتتقسم لو أكتر من شريحة واحدة. */
    const refs = s.refs.split('\n').map((l) => l.trim().replace(/^[-•*\d.\s]+/, '')).filter(Boolean);
    if (refs.length) {
        const refTitle = s.lang === 'ar' ? 'المراجع' : 'References';
        let rest = refs;
        let first = true;
        while (rest.length) {
            let take = rest.length;
            while (take > 1 && !bodyFits(rest.slice(0, take), css)) take--;
            out.push({
                kind: 'body',
                title: first ? refTitle : `${refTitle}${cont}`,
                bullets: rest.slice(0, take).map((b) => ({ text: b, hot: false })),
                page: page++,
                numbered: true,
            });
            rest = rest.slice(take);
            first = false;
        }
    }
    if (s.closing) out.push({ kind: 'end', title: deckTitle, bullets: [], page: page++ });
    return out;
}

/* "عنوان الشريحة" then lines starting with - * • become bullets. A line starting with #
   starts a new slide. Everything else under a heading is a bullet too. */
export function parseOutline(text: string): { title: string; bullets: string[] }[] {
    const out: { title: string; bullets: string[] }[] = [];
    let cur: { title: string; bullets: string[] } | null = null;
    for (const raw of text.split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        if (line.startsWith('#')) {
            const title = line.replace(/^#+/, '').trim();
            cur = { title, bullets: [] };
            out.push(cur);
            continue;
        }
        const bullet = line.replace(/^[-*•·]\s*/, '');
        if (!cur) { cur = { title: '', bullets: [] }; out.push(cur); }
        cur.bullets.push(bullet);
    }
    /* مفيش حد لعدد الشرائح: الحد الحقيقي هو حجم بيانات العرض نفسه. */
    return out.filter((s) => s.title || s.bullets.length);
}

export function safeFileName(title: string): string {
    const base = title.trim().replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
    return `${base || 'presentation'}.pptx`;
}

export function fitTitle(text: string): number {
    const n = text.length;
    if (n <= 26) return 40;
    if (n <= 44) return 34;
    if (n <= 70) return 28;
    return 24;
}

/* A point that would run past the bottom of the slide shrinks instead of spilling.
   The size is measured on a real element with the same styles the slide uses, because
   guessing from a character count left Arabic text hanging outside the slide. */
const SIZE_CACHE = new Map<string, number>();

/** Does this set of points fit the slide at the smallest readable size? */
export function bodyFits(bullets: string[], fontCss = 'Cairo, Almarai, sans-serif'): boolean {
    return measureHeight(bullets, fontCss, 11) <= 370;
}

/* Height of the point list at a given size, measured on a real element. */
function measureHeight(bullets: string[], fontCss: string, size: number): number {
    try {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;height:562px;visibility:hidden;pointer-events:none;';
        const box = document.createElement('div');
        box.style.cssText = 'position:absolute;top:140px;left:90px;width:820px;';
        const ul = document.createElement('ul');
        ul.style.cssText = `margin:0;padding:0;padding-inline-start:24px;list-style:disc;line-height:1.15;direction:rtl;text-align:right;font-family:${fontCss};font-size:${(size * 100) / 72}px;`;
        for (const b of bullets) {
            const li = document.createElement('li');
            li.style.marginBottom = `${(12 * 100) / 72}px`;
            li.textContent = b;
            ul.appendChild(li);
        }
        host.appendChild(box); box.appendChild(ul); document.body.appendChild(host);
        try { return ul.getBoundingClientRect().height; } finally { host.remove(); }
    } catch { return 0; }
}

export function fitBody(count: number, bullets: string[] = [], fontCss = 'Cairo, Almarai, sans-serif'): number {
    const base = count <= 2 ? 21 : count <= 4 ? 19 : count <= 6 ? 17 : 15;
    if (!bullets.length) return base;
    const key = `${fontCss}|${bullets.join('\u0001')}`;
    const hit = SIZE_CACHE.get(key);
    if (hit) return hit;

    let out = base;
    try {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;height:562px;visibility:hidden;pointer-events:none;';
        const box = document.createElement('div');
        box.style.cssText = 'position:absolute;top:140px;left:90px;width:820px;';
        const ul = document.createElement('ul');
        ul.style.cssText = `margin:0;padding:0;padding-inline-start:24px;list-style:disc;line-height:1.15;direction:rtl;text-align:right;font-family:${fontCss};`;
        host.appendChild(box); box.appendChild(ul); document.body.appendChild(host);
        try {
            for (let size = base; size >= 11; size--) {
                const px = (size * 100) / 72;
                ul.style.fontSize = `${px}px`;
                ul.textContent = '';
                for (const b of bullets) {
                    const li = document.createElement('li');
                    li.style.marginBottom = `${(12 * 100) / 72}px`;
                    li.textContent = b;
                    ul.appendChild(li);
                }
                if (ul.getBoundingClientRect().height <= 370) { out = size; break; }
                out = 11;
            }
        } finally { host.remove(); }
    } catch { /* no DOM (tests): keep the base size */ }

    if (SIZE_CACHE.size > 300) SIZE_CACHE.clear();
    SIZE_CACHE.set(key, out);
    return out;
}

export function fitHeading(text: string): number {
    const n = text.length;
    if (n <= 34) return 24;
    if (n <= 52) return 21;
    return 18;
}


/* قص الصورة لشكلها (مستطيل / حواف مدورة / دايرة) على خلفية شفافة قبل التضمين،
   عشان بوربوينت يرسم الشكل نفسه مش مربع حواليه. */
async function shapeImage(dataUrl: string, shape: ImgShape): Promise<string> {
    if (shape === 'rect') return dataUrl;
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => reject(new Error('image'));
            im.src = dataUrl;
        });
        const w = img.naturalWidth || 1400;
        const h = img.naturalHeight || 900;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return dataUrl;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.beginPath();
        if (shape === 'circle') {
            const r = Math.min(w, h) / 2;
            ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        } else {
            const rad = Math.min(w, h) * 0.12;
            const x = 0, y = 0;
            ctx.moveTo(x + rad, y);
            ctx.lineTo(x + w - rad, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
            ctx.lineTo(x + w, y + h - rad);
            ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
            ctx.lineTo(x + rad, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
            ctx.lineTo(x, y + rad);
            ctx.quadraticCurveTo(x, y, x + rad, y);
        }
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
        return c.toDataURL('image/png');
    } catch { return dataUrl; }
}

export async function logoCircleData(): Promise<string> {
    try {
        const res = await fetch(`${import.meta.env.BASE_URL}icon-192.png`);
        if (!res.ok) return '';
        const blob = await res.blob();
        /* اللوجو بيتقص دايرة على خلفية شفافة قبل ما يدخل الملف: من غير كده بوربوينت
           بيرسم الصورة بمربعها الأصلي، فيطلع مربع حوالين اللوجو. */
        const circle = await new Promise<string>((resolve) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const S = 256;
                    const c = document.createElement('canvas');
                    c.width = S; c.height = S;
                    const ctx = c.getContext('2d');
                    if (!ctx) { resolve(''); return; }
                    ctx.clearRect(0, 0, S, S);
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();
                    /* الأيقونة نفسها فيها مربع غامق حوالين دايرة اللوجو، فبنكبّرها جوه القص
                       بمقدار K عشان الدايرة الكريمية تملأ الإطار وميظهرش أي هالة غامقة حوالينها. */
                    const K = 1.30;
                    const off = (S * K - S) / 2;
                    ctx.drawImage(img, -off, -off, S * K, S * K);
                    ctx.restore();
                    resolve(c.toDataURL('image/png').replace(/^data:image\/png;base64,/, ''));
                } catch { resolve(''); }
            };
            img.onerror = () => resolve('');
            img.src = URL.createObjectURL(blob);
        });
        if (circle) return `image/png;base64,${circle}`;
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return `image/png;base64,${btoa(bin)}`;
    } catch { return ''; }
}

export async function exportPptx(plan: PlanSlide[], s: DeckSettings): Promise<{ blob: Blob; fileName: string }> {
    const mod: any = await import('pptxgenjs');
    const PptxGenJS: any = mod.default || mod;
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.title = s.title.trim() || 'Presentation';
    pptx.author = s.author.trim() || 'AZU Science';
    pptx.subject = s.subtitle.trim();
    const rtl = s.lang === 'ar';
    pptx.rtlMode = rtl;

    const tpl = tplOf(s.template);
    const font = fontOf(s.font);
    /* The runs carry their own proofing language: Arabic text tagged as English made
       PowerPoint underline every word in red. */
    const langTag = rtl ? 'ar-EG' : 'en-GB';
    const W = 10;
    const H = 5.625;
    const align = rtl ? 'right' : 'left';
    const logo = await logoCircleData();
    const logoSz = LOGO_IN[logoSize(s.logoSz)];

    const rect = (slide: any, x: number, y: number, w: number, h: number, color: string) =>
        slide.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color }, line: { color, width: 0 } });

    /* ---------- cover ---------- */
    const cover = pptx.addSlide();
    cover.background = { color: tpl.bg };
    rect(cover, rtl ? W - 0.2 : 0, 0, 0.2, H, tpl.accent);
    const coverLogo = logoRect(rtl, s.logoSz, 'cover');
    if (logo && logoModeOf(s) !== 'none') cover.addImage({ data: logo, x: coverLogo.x / 100, y: coverLogo.y / 100, w: coverLogo.w / 100, h: coverLogo.h / 100 });
    cover.addText(s.title.trim() || '—', {
        x: 0.9, y: 1.55, w: W - 1.8, h: 1.45, fontFace: font.head, fontSize: fitTitle(s.title.trim()),
        bold: true, color: tpl.ink, align, rtlMode: rtl, lang: langTag, valign: 'bottom', lineSpacingMultiple: 1.05,
    });
    rect(cover, rtl ? W - 2.6 : 0.9, 3.12, 1.7, 0.055, tpl.accent);
    if (s.subtitle.trim()) {
        cover.addText(s.subtitle.trim(), {
            x: 0.9, y: 3.28, w: W - 1.8, h: 0.75, fontFace: font.body, fontSize: 17,
            color: tpl.dim, align, rtlMode: rtl, lang: langTag, valign: 'top',
        });
    }
    /* الغلاف المتقدم: الجامعة والكلية والقسم فوق العنوان، والمشرف قبل سطر الاسم. */
    const head = [s.university.trim(), s.faculty.trim(), s.department.trim()].filter(Boolean);
    if (head.length) {
        cover.addText(head.join('  ·  '), {
            x: 0.9, y: 0.5, w: W - 1.8, h: 0.55, fontFace: font.body, fontSize: 11.5,
            color: tpl.dim, align, rtlMode: rtl, lang: langTag, valign: 'top',
        });
    }
    if (s.supervisor.trim()) {
        cover.addText(`${rtl ? 'المشرف' : 'Supervisor'}: ${s.supervisor.trim()}`, {
            x: 0.9, y: H - 1.2, w: W - 1.8, h: 0.35, fontFace: font.body, fontSize: 12.5,
            color: tpl.ink, align, rtlMode: rtl, lang: langTag, valign: 'middle',
        });
    }
    const byline = [s.author.trim(), coverDate(s.date, rtl)].filter(Boolean).join('  ·  ');
    if (byline) {
        cover.addText(byline, {
            x: 0.9, y: H - 0.85, w: W - 1.8, h: 0.4, fontFace: font.body, fontSize: 12.5,
            color: tpl.dim, align, rtlMode: rtl, lang: langTag, valign: 'middle',
        });
    }

    /* ---------- body slides ---------- */
    for (const p of plan.filter((x) => x.kind === 'body')) {
        const sl = pptx.addSlide();
        /* ألوان الشريحة لو المستخدم اختارها، وإلا ألوان القالب. */
        const cBg = p.colors?.bg || tpl.bg;
        const cInk = p.colors?.ink || tpl.ink;
        const cAcc = p.colors?.accent || tpl.accent;
        const cBand = p.colors?.bg && tpl.band === tpl.bg ? cBg : tpl.band;
        sl.background = { color: cBg };
        const bandH = 0.92;
        /* شريحة من غير عنوان (رسم أو جدول بس): مفيش شريط عنوان فاضي، والمحتوى بيبدأ من فوق. */
        const topH = p.title.trim() ? bandH : 0.26;
        const hasBand = cBand !== cBg;
        if (p.title.trim()) {
            if (hasBand) rect(sl, 0, 0, W, bandH, cBand);
            else rect(sl, 0, bandH, W, 0.025, tpl.line);
            sl.addText(p.title, {
                x: 0.9, y: 0.16, w: W - 1.8, h: bandH - 0.3, fontFace: font.head, fontSize: fitHeading(p.title),
                bold: true, color: hasBand ? tpl.bandInk : cInk, align, rtlMode: rtl, lang: langTag, valign: 'middle',
            });
        }
        rect(sl, rtl ? W - 3.1 : 0.9, topH + 0.18, 2.2, 0.05, cAcc);
        const imgs = p.images && p.images.length ? p.images : (p.image ? [{ src: p.image, name: imgName(p.imageName), shape: p.imgShape, shadow: p.imgShadow, crop: cleanCrop(p.imgCrop) }] : []);
        const multiImg = imgs.length > 1;
        const hasImg = imgs.length > 0;
        const hasTable = !!(p.table && p.table.rows.length);
        const hasChart = !!(p.chart && p.chart.rows.length);
        const imgW = hasImg ? (imgShapeOf(p.imgShape) === 'circle' ? 2.95 : 4.05) : 0;
        /* مساحة النص بتيجي من نفس تخطيط الصور، فالعمود أو الشريط بيوسّع/يضيّق النص معاه. */
        const imgLayout = hasImg ? imagePlan(imgs.length, imgSideOf(p.imgSide, rtl), imgScaleOf(p.imgScale), rtl, s.logoSz, (topH + 0.48) * 100, 562 - 76) : null;
        const textW = imgLayout ? imgLayout.textW / 100 : W - 1.8;
        const textX = imgLayout ? imgLayout.textX / 100 : 0.9;
        const textTop = imgLayout ? imgLayout.textTop / 100 : topH + 0.48;
        /* الصورة بتترسم قبل النص أو بعده حسب ترتيبها. */
        /* أكتر من صورة: عمود الصور بيتقسم بالتساوي عليهم، وكل صورة بتتحفظ نسبها (contain)
           جوه خانتها، واسمها بيتكتب تحتها. من غير تدوير ولا سحب — مكانهم محسوب. */
        const drawImagesGrid = async () => {
            if (!multiImg) return;
            /* عمود الصور بيقف ناحية بعيد عن النص: النص في اليمين عربي وفي الشمال إنجليزي،
               فالصور بتاخد الناحية التانية — مش فوق النص. الخانات من imageGrid نفسها
               اللي المعاينة بتستخدمها، فالملف بيطلع زي الشاشة بالظبط. */
            const plan = imagePlan(imgs.length, imgSideOf(p.imgSide, rtl), imgScaleOf(p.imgScale), rtl, s.logoSz, (topH + 0.48) * 100, 562 - 76);
            const cells = plan.cells;
            for (let i = 0; i < cells.length; i++) {
                const im = imgs[i];
                const c = cells[i];
                const bw = c.w / 100, bh = c.h / 100, bx = c.x / 100, by = c.y / 100;
                const shaped = im.crop
                    ? await cropImage(im.src, im.crop, c.w / c.h)
                    : await shapeImage(im.src, imgShapeOf(im.shape ?? p.imgShape));
                const sh = shadowOf(im.shadow ?? p.imgShadow);
                sl.addImage({
                    data: shaped, x: bx, y: by, w: bw, h: bh,
                    altText: im.name || undefined,
                    sizing: { type: 'contain', w: bw, h: bh },
                    ...(sh > 0 ? { shadow: { type: 'outer', blur: Math.round(2 + sh * 0.38), offset: Math.round(1 + sh * 0.09), angle: 90, opacity: Math.min(0.6, 0.15 + sh * 0.004) } } : {}),
                });
                if (im.name) {
                    sl.addText(im.name, {
                        x: bx, y: by + bh + 0.02, w: bw, h: 0.28,
                        fontFace: font.body, fontSize: 10, color: tpl.dim, align: 'center',
                        rtlMode: rtl, lang: langTag, valign: 'middle', margin: 0,
                    });
                }
            }
        };
        const drawImage = async () => {
            if (!hasImg || multiImg) return;
            const ip = p.imgPos || {};
            const cl = clampImg(ip, imgShapeOf(p.imgShape), ip?.rot ?? 0, logoRect(rtl, s.logoSz), imgSideOf(p.imgSide, rtl) === 'left' ? 0.9 : undefined);
            /* من غير سحب: الصورة بتقف في خانتها من نفس تخطيط المعاينة (ناحية وحجم). */
            const c0 = imgLayout ? imgLayout.cells[0] : null;
            const usePlan = !!c0 && ip.x === undefined && ip.y === undefined;
            const pxW = usePlan ? c0!.w / 100 : cl.w / 100;
            const pxH = usePlan ? c0!.h / 100 : pxW * (2.95 / imgW);
            const pxX = usePlan ? c0!.x / 100 : cl.x / 100;
            const pxY = usePlan ? c0!.y / 100 : cl.y / 100;
            const picAspect = pxW / pxH;
            const cropped = p.imgCrop ? await cropImage(imgs[0].src, p.imgCrop, picAspect) : imgs[0].src;
            const shaped = await shapeImage(cropped, imgShapeOf(p.imgShape));
            const sh = shadowOf(p.imgShadow);
            sl.addImage({
                data: shaped, x: pxX, y: pxY, w: pxW, h: pxH,
                altText: (imgs[0] && imgs[0].name) || undefined,
                sizing: { type: 'contain', w: pxW, h: pxH },
                ...(ip.rot ? { rotate: Math.round(ip.rot) } : {}),
                ...(sh > 0 ? { shadow: { type: 'outer', blur: Math.round(2 + sh * 0.38), offset: Math.round(1 + sh * 0.09), angle: 90, opacity: Math.min(0.6, 0.15 + sh * 0.004) } } : {}),
            });
            /* إطار الصورة: مستطيل من غير تعبئة فوق الصورة — pptxgenjs مش بيرسم line على الصورة نفسها. */
            if (p.colors?.frame) {
                sl.addShape(pptx.ShapeType.rect, {
                    x: pxX, y: pxY, w: pxW, h: pxH,
                    ...(ip.rot ? { rotate: Math.round(ip.rot) } : {}),
                    fill: { color: p.colors.frame, transparency: 100 },
                    line: { color: p.colors.frame, width: 1.5 },
                });
            }
        };
        /* الأشكال العلمية: PNG شفاف من نفس مسار الـSVG اللي على الشاشة. */
        const drawIcons = async () => {
            const list = p.icons || [];
            for (const ic of list) {
                const png = await iconPng(ic.icon, ic.color ? `#${ic.color}` : ic.ink === 'ink' ? `#${cInk}` : `#${cAcc}`, 512);
                if (!png) continue;
                const sz = ic.w / 100;
                sl.addImage({
                    data: png, x: ic.x / 100, y: ic.y / 100, w: sz, h: sz,
                    altText: ic.label || ICON_LABEL[ic.icon]?.[s.lang === 'ar' ? 'ar' : 'en'] || ic.icon,
                    sizing: { type: 'contain', w: sz, h: sz },
                });
                if (ic.label) {
                    sl.addText(ic.label, {
                        x: ic.x / 100, y: (ic.y + ic.w) / 100, w: sz, h: 0.28,
                        fontFace: font.body, fontSize: 10, color: tpl.dim, align: 'center',
                        rtlMode: rtl, lang: langTag, valign: 'middle', margin: 0,
                    });
                }
            }
        };
        if (!(p.imgPos?.z === 'front')) { await drawImagesGrid(); await drawImage(); }
        if (p.bullets.length) {
            const runs = p.bullets.map((b) => ({
                text: b.text,
                options: {
                    fontFace: font.body,
                    fontSize: fitBody(p.bullets.length, p.bullets.map((b) => b.text), font.css),
                    color: b.hot ? cAcc : cInk,
                    bold: b.hot,
                    bullet: p.numbered ? { type: 'number' } : { code: '25CF' },
                    breakLine: true,
                    paraSpaceAfter: 12,
                    rtlMode: rtl, lang: langTag,
                    align,
                },
            }));
            sl.addText(runs, {
                x: textX, y: textTop, w: textW, h: hasTable || hasChart ? 1.6 : Math.max(1.0, H - bandH - 1.0 - Math.max(0, textTop - (topH + 0.48))),
                fontFace: font.body, color: cInk, align, rtlMode: rtl, lang: langTag,
                valign: 'top', lineSpacingMultiple: 1.15,
            });
        }
        if (p.imgPos?.z === 'front') { await drawImagesGrid(); await drawImage(); }
        /* جدول الشريحة: تحت النقط (أو مكانها لو مفيش نقط)، بنفس ألوان القالب. */
        if (hasTable) {
            const tb = p.table!;
            const top = topH + 0.48 + (p.bullets.length ? 1.75 : 0);
            const cellRows = tb.rows.map((row, ri) => row.map((cell, ci) => {
                const head = ri === 0 && tb.header;
                const st = tb.cells?.[`${ri},${ci}`];
                const fill = cellFill(st?.fill, cAcc, cInk, tpl.line) || (head ? cAcc : cBg);
                return {
                    text: fmtCellText(cell, tb.numFmt),
                    options: {
                        fontFace: font.body,
                        fontSize: 11,
                        color: cellInk(st?.ink || autoInkFor(st?.fill), head, cAcc, cInk, tpl.bandInk),
                        bold: head,
                        fill: { color: fill },
                        align,
                        rtlMode: rtl,
                        lang: langTag,
                        valign: 'middle' as const,
                    },
                };
            }));
            /* ارتفاع الصف بيتحدد بالمحتوى مش بيتوزّع على مساحة الشريحة: من غير كده
               صفين بس بيتمدّدوا لنص الشريحة وبيطلع شكل غلط في باور بوينت. */
            const availH = Math.max(0.8, Math.min(H - 0.85, contentBottom(rtl, s.logoSz, textX * 100, (textX + textW) * 100, 562 - 76) / 100) - top);
            const rowH = Math.max(0.26, Math.min(0.42, (availH - 0.06) / Math.max(1, tb.rows.length)));
            sl.addTable(cellRows, {
                /* مساحة الشعار في الركن: من غيرها آخر صف بيركب عليه في الملف. */
                x: textX, y: top, w: textW, rowH,
                border: { type: 'solid', color: tpl.line, pt: 0.75 },
                fontFace: font.body, fontSize: 11, color: cInk,
                align, rtlMode: rtl, lang: langTag, valign: 'middle', autoPage: false,
            });
        }
        /* الرسم البياني: chart حقيقي جوه الملف (ppt/charts/chartN.xml) مش صورة. */
        if (hasChart) {
            const ch = p.chart!;
            const top = topH + 0.48 + (p.bullets.length ? 1.2 : 0);
            /* الرسم بيشارك الشريحة مع الصورة زي النقط: عمود جنبها، مش فوقها. */
            const chartW = textW;
            const chartX = textX;
            const ctype = ch.type === 'line' ? pptx.ChartType.line : ch.type === 'pie' ? pptx.ChartType.pie : pptx.ChartType.bar;
            const chLabels = ch.rows.map((r) => r.label);
            const chData = [
                { name: ch.title || 'Data', labels: chLabels, values: ch.rows.map((r) => r.value) },
                ...(ch.series || []).map((sr) => ({ name: sr.name, labels: chLabels, values: sr.values })),
            ];
            sl.addChart(ctype, chData, {
                x: chartX, y: top, w: chartW,
                h: Math.max(1.2, Math.min(4.4, contentBottom(rtl, s.logoSz, chartX * 100, (chartX + chartW) * 100, 440) / 100) - top),
                chartColors: [cAcc, cInk, tpl.dim, tpl.line],
                showLegend: ch.type === 'pie' || chData.length > 1, legendPos: 'b', legendColor: cInk, legendFontFace: font.body, legendFontSize: 10,
                showTitle: !!ch.title, title: ch.title, titleFontFace: font.head, titleFontSize: 12, titleColor: cInk,
                showValue: !!ch.showValues,
                /* pptxgenjs مش بيكتب عنوان المحور غير لما showCatAxisTitle/showValAxisTitle يبقوا true — من غيرهم العنوان بيتوه في السكوت. */
                ...(ch.xTitle ? { showCatAxisTitle: true, catAxisTitle: ch.xTitle, catAxisTitleFontFace: font.body, catAxisTitleFontSize: 10, catAxisTitleColor: cInk } : {}),
                ...(ch.yTitle ? { showValAxisTitle: true, valAxisTitle: ch.yTitle, valAxisTitleFontFace: font.body, valAxisTitleFontSize: 10, valAxisTitleColor: cInk } : {}),
                catAxisLabelFontFace: font.body, catAxisLabelColor: cInk, catAxisLabelFontSize: 10,
                valAxisLabelFontFace: font.body, valAxisLabelColor: tpl.dim, valAxisLabelFontSize: 10,
            });
        }
        /* الأشكال العلمية بتترسم بعد الجدول والرسم، زي ترتيبها في المعاينة. */
        await drawIcons();
        /* ملاحظات المتحدث: بتتحفظ جوه الملف كـ notes على الشريحة، وبتظهر في
           «عرض الملاحظات» بس، مش على الشريحة نفسها. */
        if (p.notes && p.notes.trim()) sl.addNotes(p.notes.trim());
        if (s.numbers) {
            sl.addText(String(p.page), {
                x: rtl ? 0.55 : W - 0.95, y: H - 0.45, w: 0.5, h: 0.3,
                fontFace: font.body, fontSize: 10, color: tpl.dim, align: rtl ? 'right' : 'left', lang: langTag,
            });
        }
        /* اللوجو إجباري على كل شريحة داخلية، في الركن المقابل لرقم الشريحة. */
        /* اللوجو في ركن، ورقم الشريحة في الركن المقابل — مسافة أمان بينهم. */
        const bl = logoRect(rtl, s.logoSz);
        if (logo && logoModeOf(s) === 'all') sl.addImage({ data: logo, x: bl.x / 100, y: bl.y / 100, w: bl.w / 100, h: bl.h / 100 });
    }

    /* ---------- closing ---------- */
    if (plan.some((x) => x.kind === 'end')) {
        const end = pptx.addSlide();
        end.background = { color: tpl.bg };
        rect(end, rtl ? W - 0.2 : 0, 0, 0.2, H, tpl.accent);
        rect(end, rtl ? W - 2.6 : 0.9, 2.35, 1.7, 0.055, tpl.accent);
        end.addText(rtl ? 'شكرًا' : 'Thank you', {
            x: 0.9, y: 2.45, w: W - 1.8, h: 1.0, fontFace: font.head, fontSize: 40, bold: true,
            color: tpl.ink, align, rtlMode: rtl, lang: langTag, valign: 'top',
        });
        const line = [s.title.trim(), s.author.trim()].filter(Boolean).join('  ·  ');
        if (line) {
            end.addText(line, {
                x: 0.9, y: 3.55, w: W - 1.8, h: 0.5, fontFace: font.body, fontSize: 14,
                color: tpl.dim, align, rtlMode: rtl, lang: langTag,
            });
        }
        const el = logoRect(rtl, s.logoSz);
        if (logo && logoModeOf(s) !== 'none') end.addImage({ data: logo, x: el.x / 100, y: el.y / 100, w: el.w / 100, h: el.h / 100 });
    }

    const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
    return { blob, fileName: safeFileName(s.title) };
}
