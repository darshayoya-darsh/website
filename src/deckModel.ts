/* Presentation builder model: the student's slides turn into a flat list of slides
   (one point per press when "progressive" is on) and then into a .pptx file.
   The file is built in the browser with PptxGenJS — no server, no upload, no account.

   Deliberate limits, learned the hard way on this project:
   - No embedded fonts and no hand-written animation XML. Both broke the file on
     PowerPoint for Android. Fonts are named only, and motion is replaced by
     splitting the content across more slides. */

export type TemplateId = 'cream' | 'white' | 'dark' | 'graphite' | 'neutral';
export type FontId = 'cairo' | 'almarai' | 'office';
export type DeckLang = 'ar' | 'en';

/* جدول الشريحة: صفوف من خلايا نصية، وأول صف ممكن يكون عنوان. */
export type DeckTable = { rows: string[][]; header: boolean };
export const TABLE_MAX_ROWS = 10;
export const TABLE_MAX_COLS = 6;
export const TABLE_MIN_ROWS = 2;
export const TABLE_MIN_COLS = 2;

/* بترجّع نسخة سليمة من الجدول أو undefined: بتقصّ الزيادة وبتوحّد عدد الأعمدة. */
export function cleanTable(v: unknown): DeckTable | undefined {
    const tb = v as { rows?: unknown; header?: unknown } | null | undefined;
    if (!tb || !Array.isArray(tb.rows)) return undefined;
    const rows = (tb.rows as unknown[])
        .filter((r) => Array.isArray(r))
        .slice(0, TABLE_MAX_ROWS)
        .map((r) => (r as unknown[]).slice(0, TABLE_MAX_COLS).map((c) => (typeof c === 'string' ? c : '')));
    if (rows.length < TABLE_MIN_ROWS) return undefined;
    const cols = Math.max(TABLE_MIN_COLS, ...rows.map((r) => r.length));
    return { header: !!tb.header, rows: rows.map((r) => Array.from({ length: cols }, (_, j) => r[j] ?? '')) };
}

export type DeckSlide = { id: string; title: string; bullets: string; image?: string; table?: DeckTable };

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
};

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
    cairo: { head: 'Cairo', body: 'Tajawal', css: 'Cairo, Almarai, sans-serif' },
    almarai: { head: 'Almarai', body: 'Almarai', css: 'Almarai, sans-serif' },
    office: { head: 'Arial', body: 'Arial', css: 'Arial, Almarai, sans-serif' },
};

/* A saved draft from an older build can name a template or a font this build does not
   have. Reading it must never throw: the page has to open whatever is stored. */
export const tplOf = (id: string): Template => TEMPLATES[id as TemplateId] || TEMPLATES.cream;
export const fontOf = (id: string): { head: string; body: string; css: string } => FONTS[id as FontId] || FONTS.cairo;

export const MAX_INPUT_SLIDES = 40;
export const MAX_BULLETS = 8;
export const MAX_PLAN_SLIDES = 120;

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
    bullets: PlanBullet[];
    page: number;
    numbered?: boolean;
    image?: string;
    table?: DeckTable;
};

export function buildPlan(s: DeckSettings, slides: DeckSlide[]): PlanSlide[] {
    const out: PlanSlide[] = [];
    const deckTitle = s.title.trim();
    out.push({ kind: 'cover', title: deckTitle || '—', subtitle: s.subtitle.trim(), bullets: [], page: 0 });
    let page = 1;
    const css = FONTS[s.font].css;
    const cont = s.lang === 'ar' ? ' (تابع)' : ' (cont.)';
    for (const sl of slides) {
        const title = sl.title.trim();
        const bs = bulletLines(sl.bullets);
        if (!bs.length) {
            if (title || sl.table) out.push({ kind: 'body', title, bullets: [], page: page++, table: sl.table });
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
        for (let c = 0; c < chunks.length; c++) {
            const head = c === 0 ? title : `${title}${cont}`.trim();
            const chunk = chunks[c];
            if (!s.progressive) {
                out.push({ kind: 'body', title: head, bullets: chunk.map((b) => ({ text: b, hot: false })), page: page++, image: c === 0 ? sl.image : undefined, table: c === 0 ? sl.table : undefined });
                continue;
            }
            for (let k = 0; k < chunk.length; k++) {
                out.push({
                    kind: 'body',
                    title: head,
                    bullets: chunk.slice(0, k + 1).map((b, i) => ({ text: b, hot: i === k })),
                    page: page++,
                    image: c === 0 && k === 0 ? sl.image : undefined,
                    table: c === 0 && k === 0 ? sl.table : undefined,
                });
            }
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
    return out.filter((s) => s.title || s.bullets.length).slice(0, MAX_INPUT_SLIDES);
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

async function logoData(): Promise<string> {
    try {
        const res = await fetch(`${import.meta.env.BASE_URL}icon-192.png`);
        if (!res.ok) return '';
        const bytes = new Uint8Array(await res.arrayBuffer());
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
    const logo = s.logo ? await logoData() : '';

    const rect = (slide: any, x: number, y: number, w: number, h: number, color: string) =>
        slide.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color }, line: { color, width: 0 } });

    /* ---------- cover ---------- */
    const cover = pptx.addSlide();
    cover.background = { color: tpl.bg };
    rect(cover, rtl ? W - 0.2 : 0, 0, 0.2, H, tpl.accent);
    if (logo) cover.addImage({ data: logo, x: rtl ? 0.62 : W - 1.32, y: 0.45, w: 0.7, h: 0.7 });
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
        cover.addText(`${rtl ? 'إشراف' : 'Supervisor'}: ${s.supervisor.trim()}`, {
            x: 0.9, y: H - 1.2, w: W - 1.8, h: 0.35, fontFace: font.body, fontSize: 12.5,
            color: tpl.ink, align, rtlMode: rtl, lang: langTag, valign: 'middle',
        });
    }
    const byline = [s.author.trim(), s.date.trim()].filter(Boolean).join('  ·  ');
    if (byline) {
        cover.addText(byline, {
            x: 0.9, y: H - 0.85, w: W - 1.8, h: 0.4, fontFace: font.body, fontSize: 12.5,
            color: tpl.dim, align, rtlMode: rtl, lang: langTag, valign: 'middle',
        });
    }

    /* ---------- body slides ---------- */
    for (const p of plan.filter((x) => x.kind === 'body')) {
        const sl = pptx.addSlide();
        sl.background = { color: tpl.bg };
        const bandH = 0.92;
        const hasBand = tpl.band !== tpl.bg;
        if (hasBand) rect(sl, 0, 0, W, bandH, tpl.band);
        else rect(sl, 0, bandH, W, 0.025, tpl.line);
        sl.addText(p.title || ' ', {
            x: 0.9, y: 0.16, w: W - 1.8, h: bandH - 0.3, fontFace: font.head, fontSize: fitHeading(p.title),
            bold: true, color: hasBand ? tpl.bandInk : tpl.ink, align, rtlMode: rtl, lang: langTag, valign: 'middle',
        });
        rect(sl, rtl ? W - 3.1 : 0.9, bandH + 0.18, 2.2, 0.05, tpl.accent);
        /* صورة الشريحة: على الجنب المقابل للنص، بمقاس محفوظ النسبة. */
        const hasImg = !!p.image;
        const hasTable = !!(p.table && p.table.rows.length);
        if (hasImg) {
            sl.addImage({ data: p.image!, x: rtl ? 0.7 : W - 4.75, y: bandH + 0.55, w: 4.05, h: 2.95, sizing: { type: 'contain', w: 4.05, h: 2.95 } });
        }
        if (p.bullets.length) {
            const runs = p.bullets.map((b) => ({
                text: b.text,
                options: {
                    fontFace: font.body,
                    fontSize: fitBody(p.bullets.length, p.bullets.map((b) => b.text), font.css),
                    color: b.hot ? tpl.accent : tpl.ink,
                    bold: b.hot,
                    bullet: p.numbered ? { type: 'number' } : { code: '25CF' },
                    breakLine: true,
                    paraSpaceAfter: 12,
                    rtlMode: rtl, lang: langTag,
                    align,
                },
            }));
            sl.addText(runs, {
                x: 0.9, y: bandH + 0.48, w: hasImg ? 4.5 : W - 1.8, h: hasTable ? 1.6 : H - bandH - 1.0,
                fontFace: font.body, color: tpl.ink, align, rtlMode: rtl, lang: langTag,
                valign: 'top', lineSpacingMultiple: 1.15,
            });
        }
        /* جدول الشريحة: تحت النقط (أو مكانها لو مفيش نقط)، بنفس ألوان القالب. */
        if (hasTable) {
            const tb = p.table!;
            const top = bandH + 0.48 + (p.bullets.length ? 1.75 : 0);
            const cellRows = tb.rows.map((row, ri) => row.map((cell) => ({
                text: cell,
                options: {
                    fontFace: font.body,
                    fontSize: 11,
                    color: ri === 0 && tb.header ? tpl.bandInk : tpl.ink,
                    bold: ri === 0 && tb.header,
                    fill: ri === 0 && tb.header ? { color: tpl.accent } : { color: tpl.bg },
                    align,
                    rtlMode: rtl,
                    lang: langTag,
                    valign: 'middle' as const,
                },
            })));
            sl.addTable(cellRows, {
                x: 0.9, y: top, w: W - 1.8, h: Math.max(0.8, H - top - 0.55),
                border: { type: 'solid', color: tpl.line, pt: 0.75 },
                fontFace: font.body, fontSize: 11, color: tpl.ink,
                align, rtlMode: rtl, lang: langTag, valign: 'middle', autoPage: false,
            });
        }
        if (s.numbers) {
            sl.addText(String(p.page), {
                x: rtl ? W - 0.95 : 0.55, y: H - 0.45, w: 0.5, h: 0.3,
                fontFace: font.body, fontSize: 10, color: tpl.dim, align: rtl ? 'left' : 'right', lang: langTag,
            });
        }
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
    }

    const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
    return { blob, fileName: safeFileName(s.title) };
}
