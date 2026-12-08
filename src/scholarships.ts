/* Scholarships: content model.
   Every entry was read from the programme's own official page on CHECKED.
   Where a detail was not on the official page it is left out or marked as
   "see the official page"; deadlines appear only when the page states them. */

export const CHECKED = '2026-11-29';
export const CHECKED_AR = '29 November 2026';

export type SchId = 'physics' | 'math' | 'chemistry' | 'astromet' | 'geology' | 'zoology' | 'botmicro';
export interface SchSection { id: SchId; ar: string; en: string; icon: string; blurb: string }

export const SCH_SECTIONS: SchSection[] = [
    { id: 'physics', ar: 'الفيزياء', en: 'Physics', icon: 'atom', blurb: 'Master and doctoral scholarships in physics, nuclear physics and theoretical physics.' },
    { id: 'math', ar: 'الرياضيات', en: 'Mathematics', icon: 'sigma', blurb: 'Master scholarships in pure and applied mathematics and modelling.' },
    { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry', icon: 'flask', blurb: 'Master scholarships in chemistry, theoretical chemistry and computational chemistry.' },
    { id: 'astromet', ar: 'الفلك والأرصاد', en: 'Astronomy and Meteorology', icon: 'planet', blurb: 'Scholarships in astronomy, astrophysics, and atmospheric and Earth sciences.' },
    { id: 'geology', ar: 'الجيولوجيا', en: 'Geology', icon: 'rock', blurb: 'Master scholarships in geology and Earth resources.' },
    { id: 'zoology', ar: 'علم الحيوان', en: 'Zoology', icon: 'paw', blurb: 'Master scholarships in animal science, biodiversity and genomics.' },
    { id: 'botmicro', ar: 'النبات والميكروبيولوجي', en: 'Botany and Microbiology', icon: 'leaf', blurb: 'Scholarships in plant science, crops and microbiology.' },
];

export type SchLevel = 'master' | 'phd' | 'diploma' | 'research';
export const LEVEL_AR: Record<SchLevel, string> = { master: 'Master', phd: 'PhD', diploma: 'Postgraduate diploma', research: 'Research' };

export interface Scholarship {
    id: string;
    /** countries used by the filter chips */
    cc: string[];
    name: string;
    ar: string;
    country: string;
    levels: SchLevel[];
    /** section ids, or 'all' for programmes open to every field */
    fields: SchId[] | 'all';
    coverage: string[];
    eligibility: string[];
    conditions: string[];
    /** only text the official page states; empty means "see the official page" */
    deadline: string;
    status?: string;
    url: string;
    extraUrl?: { label: string; url: string };
}

/* The list itself lives in the database (table `scholarships`, see schStore.ts).
   This file keeps only the structure and the labels the code needs. */

export const COUNTRY_EN: Record<string, string> = {
    "أستراليا": "Australia",
    "أفريقيا (مراكز AIMS)": "Africa (AIMS centres)",
    "ألمانيا وتشيلي": "Germany and Chile",
    "ألمانيا": "Germany",
    "أوروبا": "Europe",
    "أيرلندا": "Ireland",
    "إسبانيا وأوروبا": "Spain and Europe",
    "إسبانيا وفرنسا": "Spain and France",
    "إستونيا والسويد وفرنسا وفنلندا": "Estonia, Sweden, France and Finland",
    "إيطاليا (تريستا)": "Italy (Trieste)",
    "إيطاليا وأوروبا": "Italy and Europe",
    "السعودية": "Saudi Arabia",
    "السويد": "Sweden",
    "الصين": "China",
    "المجر": "Hungary",
    "المملكة المتحدة": "United Kingdom",
    "النمسا": "Austria",
    "الولايات المتحدة": "United States",
    "اليابان": "Japan",
    "بلجيكا وأوروبا": "Belgium and Europe",
    "تركيا": "Turkiye",
    "دولة نامية أخرى غير دولتك": "Another developing country, not your own",
    "سويسرا": "Switzerland",
    "فرنسا وأوروبا": "France and Europe",
    "فرنسا": "France",
    "كندا": "Canada",
    "كوريا الجنوبية": "South Korea",
    "ماليزيا": "Malaysia",
    "هولندا وأوروبا": "Netherlands and Europe",
    "هولندا": "Netherlands",
};


export function sectionById(id: string) { return SCH_SECTIONS.find(s => s.id === id); }
/* The live list, filled from the published rows (see schStore.ts). */
let CURRENT: Scholarship[] = [];
export function setScholarships(list: Scholarship[]) { CURRENT = list; }
export function currentScholarships() { return CURRENT; }
export function forSection(id: SchId) { return CURRENT.filter(s => Array.isArray(s.fields) && s.fields.includes(id)); }
export function openToAll() { return CURRENT.filter(s => s.fields === 'all'); }

export interface CountryNote { country: string; countryAr: string; text: string; textAr: string; url: string }
/** Official findings that a country has no scholarship open to Egyptians, so nobody wastes time. */
export const COUNTRY_NOTES: CountryNote[] = [
    { country: 'Finland', countryAr: 'فنلندا', text: 'There are no Finnish government scholarships for bachelor\'s or master\'s study. Some universities offer their own fee waivers, and any claim of fully funded Finnish government scholarships is misleading according to the official site.', textAr: 'فنلندا مفيش منح حكومية فنلندية للبكالوريوس أو الماجستير. بعض الجامعات بتقدم إعفاءات من مصاريفها، وأي كلام عن منح حكومية فنلندية كاملة التمويل مضلل حسب الموقع الرسمي.', url: 'https://www.studyinfinland.fi/news-events/scholarship-facts' },
    { country: 'Italy (Invest Your Talent)', countryAr: 'إيطاليا (Invest Your Talent)', text: 'The Italian embassy scholarship in Cairo (9 months) covers only advanced engineering and technology programmes, architecture and economics, and does not include the basic sciences. The 2026 round deadline was 11 May 2026 and has passed.', textAr: 'منحة السفارة الإيطالية في القاهرة (9 شهور) بتغطي برامج الهندسة والتكنولوجيا المتقدمة والعمارة والاقتصاد بس، ومش من ضمنها العلوم الأساسية. الموعد النهائي لدورة 2026 كان 11 مايو 2026 وعدّى.', url: 'https://ambilcairo.esteri.it/it/news/dall_ambasciata/2026/04/invest-your-talent-in-italy-applications-open-deadline-may-11th/' },
    { country: 'Norway', countryAr: 'النرويج', text: 'The Norwegian government does not offer individual scholarships to degree students. What is available to students of any country is only the joint Erasmus Mundus scholarships, which are in the list above.', textAr: 'الحكومة النرويجية مش بتقدم منح فردية لطلاب الدرجات العلمية. اللي متاح لأي طالب من أي بلد هو منح Erasmus Mundus المشتركة بس، وهي موجودة في القائمة فوق.', url: 'https://studyinnorway.no/scholarships-degree-students' },
    { country: 'Czechia', countryAr: 'التشيك', text: 'Czech government scholarships for developing countries in 2027/2028 are limited to 13 countries and Egypt is not among them.', textAr: 'منح الحكومة التشيكية للدول النامية 2027/2028 محصورة في 13 دولة ومصر مش من ضمنهم.', url: 'https://profesnirozvoj.msmt.gov.cz/media/wp-content/uploads/2026/08/FAQ_2026-1.pdf' },
    { country: 'Poland', countryAr: 'بولندا', text: 'The Banach (NAWA) master\'s programme for 2026/27 is limited to a list of countries that does not include Egypt.', textAr: 'برنامج Banach (NAWA) للماجستير 2026/27 محصور في قائمة دول مش من ضمنها مصر.', url: 'https://nawa.gov.pl/en/students/foreign-students/the-banach-scholarship-programme/information-for-applicants' },
];

export function countriesOf(list: Scholarship[]): { name: string; n: number }[] {
    const m = new Map<string, number>();
    for (const s of list) for (const c of s.cc) m.set(c, (m.get(c) || 0) + 1);
    return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'en'));
}
