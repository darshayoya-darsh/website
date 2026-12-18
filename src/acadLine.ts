import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { pickLang } from './labels';

/* مصدر واحد لنص الهوية الأكاديمية (كلية · قسم · سنة · شعبة) عشان ميتكررش في مكان
   والتاني مايتصلحش. الشعبة بتتشال لو هي نفسها اسم القسم: «الفيزياء والرياضيات»
   و«فيزياء ورياضيات» نفس الحاجة بعد شيل «ال» والتشكيل والمسافات. */

const norm = (x: string) => x
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/ال/g, '')
    .replace(/[\s\u00A0]+/g, '')
    .toLowerCase();

export function facultyText(id?: string | null): string {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? pickLang(f.en, f.ar) : (id || '');
}

export function deptText(id?: string | null): string {
    const d = DEPARTMENTS.find((x) => x.id === id);
    return d ? pickLang(d.en, d.ar) : (id || '');
}

export function yearText(year?: number | null): string {
    return year ? (YEAR_NAMES[year] || '') : '';
}

/* اسم الشعبة، أو فاضي لو هو نفسه اسم القسم. */
export function trackText(track?: string | null, dept?: string | null): string {
    const t = (track || '').trim();
    if (!t) return '';
    const d = dept === undefined ? '' : (dept || '');
    return d && norm(t) === norm(d) ? '' : t;
}

export type AcadProfile = { faculty?: string | null; department?: string | null; year?: number | null; track?: string | null };

export function acadParts(p: AcadProfile): { faculty: string; dept: string; year: string; track: string } {
    const dept = deptText(p.department);
    return {
        faculty: facultyText(p.faculty),
        dept,
        year: yearText(p.year),
        track: trackText(p.track, dept),
    };
}

/* السطر جاهز للعرض: اختار الترتيب اللي يناسب المكان. */
export function acadLine(p: AcadProfile, order: 'yearFirst' | 'facultyFirst' = 'yearFirst'): string {
    const a = acadParts(p);
    const list = order === 'facultyFirst'
        ? [a.faculty, a.dept, a.year, a.track]
        : [a.year, a.dept, a.track];
    return list.filter(Boolean).join(' · ');
}
