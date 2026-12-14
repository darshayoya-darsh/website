/* Presentation builder model: the student's slides turn into a flat list of slides
   (one point per press when "progressive" is on) and then into a .pptx file.
   The file is built in the browser with PptxGenJS — no server, no upload, no account.

   Deliberate limits, learned the hard way on this project:
   - No embedded fonts and no hand-written animation XML. Both broke the file on
     PowerPoint for Android. Fonts are named only, and motion is replaced by
     splitting the content across more slides. */

export type TemplateId = 'cream' | 'white' | 'dark' | 'graphite';
export type FontId = 'cairo' | 'almarai' | 'office';
export type DeckLang = 'ar' | 'en';

export type DeckSlide = { id: string; title: string; bullets: string };

export type DeckSettings = {
    title: string;
    subtitle: string;
    author: string;
    date: string;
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
};

export const FONTS: Record<FontId, { head: string; body: string; css: string }> = {
    cairo: { head: 'Cairo', body: 'Tajawal', css: 'Cairo, Almarai, sans-serif' },
    almarai: { head: 'Almarai', body: 'Almarai', css: 'Almarai, sans-serif' },
    office: { head: 'Arial', body: 'Arial', css: 'Arial, Almarai, sans-serif' },
};

export const MAX_INPUT_SLIDES = 40;
export const MAX_BULLETS = 8;
export const MAX_PLAN_SLIDES = 120;

export function bulletLines(text: string): string[] {
    return text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, MAX_BULLETS);
}

export type PlanBullet = { text: string; hot: boolean };
export type PlanSlide = {
    kind: 'cover' | 'body' | 'end';
    title: string;
    subtitle?: string;
    bullets: PlanBullet[];
    page: number;
};

export function buildPlan(s: DeckSettings, slides: DeckSlide[]): PlanSlide[] {
    const out: PlanSlide[] = [];
    const deckTitle = s.title.trim();
    out.push({ kind: 'cover', title: deckTitle || '—', subtitle: s.subtitle.trim(), bullets: [], page: 0 });
    let page = 1;
    for (const sl of slides) {
        const title = sl.title.trim();
        const bs = bulletLines(sl.bullets);
        if (!bs.length) {
            if (title) out.push({ kind: 'body', title, bullets: [], page: page++ });
            continue;
        }
        if (!s.progressive) {
            out.push({ kind: 'body', title, bullets: bs.map((b) => ({ text: b, hot: false })), page: page++ });
            continue;
        }
        for (let k = 0; k < bs.length; k++) {
            out.push({
                kind: 'body',
                title,
                bullets: bs.slice(0, k + 1).map((b, i) => ({ text: b, hot: i === k })),
                page: page++,
            });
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

export function fitBody(count: number): number {
    if (count <= 2) return 21;
    if (count <= 4) return 19;
    if (count <= 6) return 17;
    return 15;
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

    const tpl = TEMPLATES[s.template];
    const font = FONTS[s.font];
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
        bold: true, color: tpl.ink, align, rtlMode: rtl, valign: 'bottom', lineSpacingMultiple: 1.05,
    });
    rect(cover, rtl ? W - 2.6 : 0.9, 3.12, 1.7, 0.055, tpl.accent);
    if (s.subtitle.trim()) {
        cover.addText(s.subtitle.trim(), {
            x: 0.9, y: 3.28, w: W - 1.8, h: 0.75, fontFace: font.body, fontSize: 17,
            color: tpl.dim, align, rtlMode: rtl, valign: 'top',
        });
    }
    const byline = [s.author.trim(), s.date.trim()].filter(Boolean).join('  ·  ');
    if (byline) {
        cover.addText(byline, {
            x: 0.9, y: H - 0.85, w: W - 1.8, h: 0.4, fontFace: font.body, fontSize: 12.5,
            color: tpl.dim, align, rtlMode: rtl, valign: 'middle',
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
            bold: true, color: hasBand ? tpl.bandInk : tpl.ink, align, rtlMode: rtl, valign: 'middle',
        });
        rect(sl, rtl ? W - 3.1 : 0.9, bandH + 0.18, 2.2, 0.05, tpl.accent);
        if (p.bullets.length) {
            const runs = p.bullets.map((b) => ({
                text: b.text,
                options: {
                    fontFace: font.body,
                    fontSize: fitBody(p.bullets.length),
                    color: b.hot ? tpl.accent : tpl.ink,
                    bold: b.hot,
                    bullet: { code: '25CF' },
                    breakLine: true,
                    paraSpaceAfter: 12,
                    rtlMode: rtl,
                    align,
                },
            }));
            sl.addText(runs, {
                x: 0.9, y: bandH + 0.48, w: W - 1.8, h: H - bandH - 1.0,
                fontFace: font.body, color: tpl.ink, align, rtlMode: rtl,
                valign: 'top', lineSpacingMultiple: 1.15,
            });
        }
        if (s.numbers) {
            sl.addText(String(p.page), {
                x: rtl ? W - 0.95 : 0.55, y: H - 0.45, w: 0.5, h: 0.3,
                fontFace: 'Arial', fontSize: 10, color: tpl.dim, align: rtl ? 'left' : 'right',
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
            color: tpl.ink, align, rtlMode: rtl, valign: 'top',
        });
        const line = [s.title.trim(), s.author.trim()].filter(Boolean).join('  ·  ');
        if (line) {
            end.addText(line, {
                x: 0.9, y: 3.55, w: W - 1.8, h: 0.5, fontFace: font.body, fontSize: 14,
                color: tpl.dim, align, rtlMode: rtl,
            });
        }
    }

    const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
    return { blob, fileName: safeFileName(s.title) };
}
