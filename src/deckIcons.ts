/* مكتبة الأشكال والأيقونات العلمية.
   كل الأيقونات SVG بحبكة واحدة (خط 1.8، أطراف مدورة، 24×24) — نفس حبكة أيقونات
   المنصة في Icon.tsx، ومفيش إيموجي ولا صور خارجية. نفس المسار بيتعرض في المعاينة
   وبيتصدّر في الملف (PNG شفاف بدقة 4×)، فاللي على الشاشة هو اللي في باور بوينت. */

export type IconGroup = 'chem' | 'bio' | 'phys' | 'math' | 'general';

export const ICON_GROUPS: { id: IconGroup; key: string }[] = [
    { id: 'chem', key: 'deck.icons_chem' },
    { id: 'bio', key: 'deck.icons_bio' },
    { id: 'phys', key: 'deck.icons_phys' },
    { id: 'math', key: 'deck.icons_math' },
    { id: 'general', key: 'deck.icons_general' },
];

/* المسارات الداخلية لكل أيقونة (بدون <svg>)، على viewBox 0 0 24 24. */
export const ICON_SVG: Record<string, string> = {
    /* كيمياء */
    atom: '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    molecule: '<circle cx="6" cy="17" r="2.2"/><circle cx="17.5" cy="15" r="2.2"/><circle cx="12" cy="6" r="2.2"/><path d="M7.7 15.2 10.6 8.3M13.8 7.3l2.1 5.8M8.2 17h7.1"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/>',
    testtube: '<path d="M8.5 2.5h7"/><path d="M10 2.5v14a2 2 0 0 0 4 0v-14"/><path d="M10 13h4"/><path d="M6 21h12"/>',
    thermo: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>',
    bond: '<path d="M5 19L19 5"/><path d="M8 20L20 8"/><circle cx="5" cy="19" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="1.6" fill="currentColor" stroke="none"/>',

    /* أحياء */
    dna: '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6"/><path d="M17 3c0 6-10 6-10 12s10 6 10 6"/><path d="M8.6 7h6.8M8.6 17h6.8"/>',
    cell: '<path d="M6.4 4.6c3-1.7 7.1-1.2 9.7.8 2.6 2 4 5.4 3.2 8.6-.8 3.2-3.6 5.6-7 5.9-3.4.3-6.9-1.5-8.3-4.6-1.4-3.1-.6-8.1 2.4-10.7z"/><circle cx="10.8" cy="10.6" r="2.6"/><circle cx="15.6" cy="15.2" r="1.2"/>',
    chromosome: '<path d="M6 3.5 18 20.5"/><path d="M18 3.5 6 20.5"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    bacteria: '<rect x="3.5" y="8" width="12" height="8" rx="4"/><path d="M15.5 12h2.6c1.4 0 2.4 1 2.4 2.2"/><circle cx="7.6" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="11" cy="12" r=".9" fill="currentColor" stroke="none"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 9-10 4-1.3 7-1 7-1s.3 3-1 7c-2 6-6 9-8 11z"/><path d="M4 21c4-6 8-9 12-11"/>',
    microscope: '<path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
    brain: '<path d="M9.5 3A3 3 0 0 0 7 6a3 3 0 0 0-1.5 5.6A3 3 0 0 0 7 17a3 3 0 0 0 2.5 4V3z"/><path d="M14.5 3A3 3 0 0 1 17 6a3 3 0 0 1 1.5 5.6A3 3 0 0 1 17 17a3 3 0 0 1-2.5 4V3z"/>',

    /* فيزياء */
    magnet: '<path d="M6 3v9a6 6 0 0 0 12 0V3"/><path d="M6 7h4M14 7h4"/>',
    wave: '<path d="M2 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/><path d="M2 20h20"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    planet: '<circle cx="12" cy="11" r="6"/><path d="M4.5 17.5c3.5 2 10.5 1 15-2.5"/><circle cx="16" cy="8" r="1" fill="currentColor" stroke="none"/>',
    spark: '<path d="M12 2l2.2 6.2L21 10l-6.8 1.8L12 18l-2.2-6.2L3 10l6.8-1.8L12 2z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',

    /* رياضيات */
    sigma: '<path d="M18 5H7l6 7-6 7h11"/>',
    graph: '<path d="M4 3v17h17"/><path d="M7 16l4-5 3 2 4-6"/>',
    cycle: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2"/>',

    /* عام */
    books: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/><path d="M9 8h7"/>',
    journal: '<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3V3z"/><path d="M8 3v18"/><path d="M12 8h4M12 12h4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    cap: '<path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v5"/>',
    landmark: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2L3 7h18l-9-5z"/><path d="M4 11h16"/>',
    paw: '<circle cx="7" cy="8" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="8" r="2"/><path d="M12 11c3 0 5.5 2.2 5.5 4.8 0 2-1.6 3.2-3.4 3.2-1 0-1.6-.4-2.1-.4s-1.1.4-2.1.4c-1.8 0-3.4-1.2-3.4-3.2C6.5 13.2 9 11 12 11z"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .3-9 6 6 0 0 0-11.6 1.5A3.8 3.8 0 0 0 6.5 19z"/>',
    rock: '<path d="M3 20l4-12 5 3 3-7 6 16H3z"/><path d="M7 8l2 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
};

export const ICON_ORDER: Record<IconGroup, string[]> = {
    chem: ['atom', 'molecule', 'bond', 'flask', 'testtube', 'thermo'],
    bio: ['dna', 'cell', 'chromosome', 'bacteria', 'leaf', 'microscope', 'brain'],
    phys: ['magnet', 'wave', 'sun', 'planet', 'spark', 'target'],
    math: ['sigma', 'graph', 'cycle', 'calc'],
    general: ['books', 'journal', 'globe', 'clock', 'database', 'chip', 'gear', 'cap', 'landmark', 'paw', 'heart', 'cloud', 'rock', 'search', 'users'],
};

export const ICON_NAMES: string[] = ICON_GROUPS.flatMap((g) => ICON_ORDER[g.id]);

/* اسم عربي/إنجليزي للأيقونة بيتكتب كوصف للصورة في الملف (altText) — من غير ما
   يظهر على الشريحة، إلا لو الطالب كتب تسمية تحت الشكل بنفسه. */
export const ICON_LABEL: Record<string, { ar: string; en: string }> = {
    atom: { ar: 'ذرة', en: 'Atom' },
    molecule: { ar: 'جزيء', en: 'Molecule' },
    bond: { ar: 'رابطة', en: 'Bond' },
    flask: { ar: 'دورق', en: 'Flask' },
    testtube: { ar: 'أنبوبة اختبار', en: 'Test tube' },
    thermo: { ar: 'ترمومتر', en: 'Thermometer' },
    dna: { ar: 'DNA', en: 'DNA' },
    cell: { ar: 'خلية', en: 'Cell' },
    chromosome: { ar: 'كروموسوم', en: 'Chromosome' },
    bacteria: { ar: 'بكتيريا', en: 'Bacteria' },
    leaf: { ar: 'ورقة نبات', en: 'Leaf' },
    microscope: { ar: 'ميكروسكوب', en: 'Microscope' },
    brain: { ar: 'مخ', en: 'Brain' },
    magnet: { ar: 'مغناطيس', en: 'Magnet' },
    wave: { ar: 'موجة', en: 'Wave' },
    sun: { ar: 'شمس', en: 'Sun' },
    planet: { ar: 'كوكب', en: 'Planet' },
    spark: { ar: 'طاقة', en: 'Energy' },
    target: { ar: 'هدف', en: 'Target' },
    sigma: { ar: 'سيجما', en: 'Sigma' },
    graph: { ar: 'منحنى', en: 'Curve' },
    cycle: { ar: 'دورة', en: 'Cycle' },
    calc: { ar: 'آلة حاسبة', en: 'Calculator' },
    books: { ar: 'كتب', en: 'Books' },
    journal: { ar: 'مجلة علمية', en: 'Journal' },
    globe: { ar: 'كرة أرضية', en: 'Globe' },
    clock: { ar: 'ساعة', en: 'Clock' },
    database: { ar: 'بيانات', en: 'Data' },
    chip: { ar: 'شريحة', en: 'Chip' },
    gear: { ar: 'ترس', en: 'Gear' },
    cap: { ar: 'قبعة تخرج', en: 'Graduation cap' },
    landmark: { ar: 'جامعة', en: 'University' },
    paw: { ar: 'أثر', en: 'Paw' },
    heart: { ar: 'قلب', en: 'Heart' },
    cloud: { ar: 'سحابة', en: 'Cloud' },
    rock: { ar: 'صخر', en: 'Rock' },
    search: { ar: 'بحث', en: 'Search' },
    users: { ar: 'فريق', en: 'Team' },
};

/* SVG كامل جاهز للعرض أو للتحويل لصورة. */
export function iconSvg(name: string, color: string, stroke = 1.8): string {
    const body = ICON_SVG[name] || ICON_SVG.spark;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" color="${color}">${body}</svg>`;
}

/* PNG شفاف بدقة 4× من نفس المسار — ده اللي بيتحط في باور بوينت. */
export async function iconPng(name: string, color: string, px = 512): Promise<string> {
    const svg = iconSvg(name, color).replace('width="24" height="24"', `width="${px}" height="${px}"`);
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = px;
            c.height = px;
            const ctx = c.getContext('2d');
            if (!ctx) { resolve(''); return; }
            ctx.drawImage(img, 0, 0, px, px);
            resolve(c.toDataURL('image/png'));
        };
        img.onerror = () => resolve('');
        img.src = url;
    });
}
