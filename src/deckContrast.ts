/* فحص تباين الألوان قبل التصدير.
   المقصود: طالب اختار لون نص قريب من الخلفية → العرض بيتعرض ويبقى مش مقروء،
   وده مش بيبان في المعاينة على شاشته. الفحص بيقيس نسبة التباين (معيار WCAG)
   بين لون النص ولون الخلفية، وبيقترح لون نص بديل بنفس العائلة لكن مقروء. */

export type ContrastIssue = {
    /* رقم صفحة الشريحة في العرض (زي ما الطالب شايفه في المعاينة والعداد). */
    page: number;
    slideId: string;
    /* أي لون في الشريحة اللي فشل: نص عادي (ink)، نقطة مميزة (accent)، أو نص الشريط/رأس الجدول (band). */
    field: 'ink' | 'accent' | 'band';
    ratio: number;
    need: number;
    ink: string;
    bg: string;
    suggested: string;
};

const hex2rgb = (hex: string): [number, number, number] | null => {
    const h = hex.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

const rgb2hex = (r: number, g: number, b: number) =>
    [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();

/* سطوع نسبي حسب WCAG 2.1 */
export function luminance(hex: string): number {
    const rgb = hex2rgb(hex);
    if (!rgb) return 0;
    const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

export function contrastRatio(a: string, b: string): number {
    const la = luminance(a), lb = luminance(b);
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
}

/* بيغمّق أو بيفتّح لون النص لحد ما يوصل لنسبة التباين المطلوبة، وبيرجّع أقرب
   لون يعدّي — مش بيقلب اللون لأسود على طول. */
export function fixInk(ink: string, bg: string, need = 4.5): string {
    const rgb = hex2rgb(ink) || [0, 0, 0];
    const dark = luminance(bg) > 0.4;
    let best = rgb2hex(...(rgb as [number, number, number]));
    for (let step = 1; step <= 20; step++) {
        const k = step / 20;
        const next = dark
            ? rgb2hex(rgb[0] * (1 - k), rgb[1] * (1 - k), rgb[2] * (1 - k))
            : rgb2hex(rgb[0] + (255 - rgb[0]) * k, rgb[1] + (255 - rgb[1]) * k, rgb[2] + (255 - rgb[2]) * k);
        best = next;
        if (contrastRatio(next, bg) >= need) return next;
    }
    return dark ? '000000' : 'FFFFFF';
}
