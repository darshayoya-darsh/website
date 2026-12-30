import type { Subject, Term } from './dictData';

/* يربط مقرر الطالب بمجالات القاموس، وبيختار مصطلحات المقرر نفسها.
   السبب: صفحة المقرر كانت بتعرض أول ٦ مصطلحات من قاموس القسم كله، فكل مقررات
   القسم — من الاستاتيكا للقرآن — كانت بتطلع نفس الكلمات. دلوقتي الربط باسم
   المقرر وكوده: كل مقرر بياخد المجالات اللي اسمه بيحددها، ومقرر مش علمي
   (قرآن، فقه، لغة) مش بياخد مصطلحات علمية غلط. */

export type { Term };
export type AreaRef = { subject: Subject; area: string };

/* قواعد بتحدد مجال جوه المادة نفسها (استاتيكا، عضوية، حفريات…). */
const RULES: { re: RegExp; areas: AreaRef[]; stop?: boolean }[] = [
    // فيزياء
    { re: /استاتيكا|إستاتيكا|توازن|عزوم/, areas: [{ subject: 'physics', area: 'الميكانيكا' }] },
    { re: /ديناميكا(?!.*حرار)|حركة|كينماتيكا|ميكانيكا/, areas: [{ subject: 'physics', area: 'الميكانيكا' }] },
    { re: /حرار|ثيرمو/, areas: [{ subject: 'physics', area: 'الحرارة والديناميكا الحرارية' }] },
    { re: /موجات|بصريات|ضوء/, areas: [{ subject: 'physics', area: 'الموجات والبصريات' }] },
    { re: /كهرب|مغناطيس|تيار/, areas: [{ subject: 'physics', area: 'الكهرباء والمغناطيسية' }] },
    { re: /حديثة|كم\b|ذرية|ليزر/, areas: [{ subject: 'physics', area: 'الذرية والحديثة والكم' }] },
    { re: /نووي|إشعاع|اشعاع/, areas: [{ subject: 'physics', area: 'النووية' }] },
    { re: /إلكتروني|الكتروني|صلب|أشباه موصلات/, areas: [{ subject: 'physics', area: 'الحالة الصلبة والإلكترونيات' }] },
    { re: /نسبية|نسبى/, areas: [{ subject: 'physics', area: 'الذرية والحديثة والكم' }] },
    // كيمياء
    { re: /كيمياء حيوي|حيوية/, areas: [{ subject: 'micro', area: 'الجزيئية والتطبيقية' }, { subject: 'chemistry', area: 'العضوية' }] },
    { re: /عضوي/, areas: [{ subject: 'chemistry', area: 'العضوية' }] },
    { re: /غير عضوي|فلزات|لافلزات|تناسقية/, areas: [{ subject: 'chemistry', area: 'غير العضوية' }] },
    { re: /كيمياء تحليلي|تحليلية|تحليل كيميائي|تحليل كمي|تحليل نوعي|تحليل آلي/, areas: [{ subject: 'chemistry', area: 'التحليلية' }] },
    { re: /فيزيائي|سطوح|اتزان|حفز|كهروكيميائ|بلمر|صناعي|عمليات موحدة|أطياف/, areas: [{ subject: 'chemistry', area: 'الفيزيائية' }] },
    // رياضيات
    { re: /تفاضل|تكامل|تحليل رياضي|تحليل دالي|تحليل عددي|تحليل حقيقي|تحليل مركب|معادلات/, areas: [{ subject: 'math', area: 'التحليل' }] },
    { re: /طرق رياضية|نماذج رياضية|دوال|منطق رياضي|متغير مركب|عشوائية|توبولوج|بحوث عمليات|نظرية رسوم|رياضية متقطعة/, areas: [{ subject: 'math', area: 'التحليل' }, { subject: 'math', area: 'الجبر والهندسة' }] },
    { re: /جبر|هندسة|خطي|مجرد|طوبولوج/, areas: [{ subject: 'math', area: 'الجبر والهندسة' }] },
    { re: /إحصاء|احصاء|احتمال/, areas: [{ subject: 'math', area: 'الاحتمالات والإحصاء' }] },
    // حاسب
    { re: /برمج|هياكل بيانات|خوارزم|ذكاء|اصطناعي|تشفير|وسائط متعددة/, areas: [{ subject: 'cs', area: 'البرمجة وهياكل البيانات' }] },
    { re: /شبكات|قواعد بيانات|نظم\S*\s*تشغيل|معالجة ملفات|تركيب بيانات|تحليل وتصميم|تصميم نظم/, areas: [{ subject: 'cs', area: 'النظم والشبكات وقواعد البيانات' }] },
    // أحياء
    { re: /أجنة|جنين|تكاثر|بذور|توالد/, areas: [{ subject: 'zoology', area: 'الأجنة' }, { subject: 'botany', area: 'التكاثر والأجنة' }] },
    { re: /أنسجة|هستو/, areas: [{ subject: 'zoology', area: 'الأنسجة' }] },
    { re: /فسيولوج/, areas: [{ subject: 'zoology', area: 'فسيولوجيا الحيوان' }, { subject: 'botany', area: 'فسيولوجيا النبات' }] },
    { re: /فسيولوج\S*\s*حيوان/, areas: [{ subject: 'zoology', area: 'فسيولوجيا الحيوان' }], stop: true },
    { re: /فسيولوج\S*\s*نبات/, areas: [{ subject: 'botany', area: 'فسيولوجيا النبات' }], stop: true },
    { re: /تشريح|مورفولوج/, areas: [{ subject: 'zoology', area: 'تشريح الحيوان' }, { subject: 'botany', area: 'التشريح والمورفولوجيا' }] },
    { re: /وراثة|جين/, areas: [{ subject: 'zoology', area: 'الوراثة' }, { subject: 'botany', area: 'الوراثة النباتية' }] },
    { re: /بيئة|إيكولوج|تلوث|مصايد/, areas: [{ subject: 'zoology', area: 'البيئة' }, { subject: 'botany', area: 'البيئة النباتية' }] },
    { re: /ميكروب|بكتري|فيروس|فيرولوج|مناعة|كائنات\S*\s*دقيقة|خميرة|اكتينوميس/, areas: [{ subject: 'micro', area: 'البكتيريا' }, { subject: 'micro', area: 'الفيروسات والمناعة' }] },
    { re: /بيولوجيا جزيئية|جزيئية/, areas: [{ subject: 'micro', area: 'الجزيئية والتطبيقية' }], stop: true },
    { re: /بيولوج|علم حياة|علم خلية|وظائف الأعضاء|وظائف أعضاء|أدوية|أغشية|جزيئات كبيرة|إنزيمات|هرمونات/, areas: [{ subject: 'zoology', area: 'فسيولوجيا الحيوان' }, { subject: 'zoology', area: 'الأنسجة' }] },
    { re: /قشريات|أرشيجونيات|قراد|حلم|رخويات|ديدان|حشرات/, areas: [{ subject: 'zoology', area: 'التصنيف والتنوع' }] },
    { re: /طفيليات|باراسيتولوج/, areas: [{ subject: 'zoology', area: 'التصنيف والتنوع' }, { subject: 'micro', area: 'الفيروسات والمناعة' }] },
    { re: /بحار|بحرية|قاعيات|هوائم|أسماك|مصائد|معائد|استزراع/, areas: [{ subject: 'zoology', area: 'التصنيف والتنوع' }, { subject: 'zoology', area: 'البيئة' }] },
    { re: /سمية|سموم|مبيد|آفات|مكافحة/, areas: [{ subject: 'zoology', area: 'البيئة' }, { subject: 'chemistry', area: 'التحليلية' }] },
    { re: /تصنيف|تنوع|حبليات|لافقاريات|فقاريات|أسماك|حشرات|طحالب|فطريات/, areas: [{ subject: 'zoology', area: 'التصنيف والتنوع' }, { subject: 'botany', area: 'التصنيف والتنوع' }] },
    // جيولوجيا
    { re: /معادن|صخور|بلور|جيوكيميائ/, areas: [{ subject: 'geology', area: 'المعادن والصخور' }] },
    { re: /تكتون|زلازل|تركيب أرض|جيولوجيا تركيب/, areas: [{ subject: 'geology', area: 'التكتونيات والتركيب' }] },
    { re: /طبقات|حفريات|حفائر|أحافير|احافير|رسوبي|استراتجراف|سترانجراف/, areas: [{ subject: 'geology', area: 'الطبقات والحفريات' }] },
    { re: /آبار|استشعار|سيزمي|خامات|مجهريات|تنقيب/, areas: [{ subject: 'geology', area: 'المعادن والصخور' }] },
    // فلك وأرصاد
    { re: /فلك|نجوم|كواكب|مجموعة شمسية/, areas: [{ subject: 'astromet', area: 'الفلك' }] },
    { re: /أرصاد|ارصاد|مناخ|طقس|سينوبتك|ظواهر|غلاف جوي|رياح|طبقة حدية|تنبؤات جوية|ظواهر الجو/, areas: [{ subject: 'astromet', area: 'الأرصاد الجوية' }] },
];

/* احتياطي: المادة نفسها، لما مفيش مجال محدد اتطابق. */
const GENERIC: { re: RegExp; areas: AreaRef[] }[] = [
    { re: /فيزياء/, areas: [
        { subject: 'physics', area: 'الميكانيكا' }, { subject: 'physics', area: 'الحرارة والديناميكا الحرارية' },
        { subject: 'physics', area: 'الموجات والبصريات' }, { subject: 'physics', area: 'الكهرباء والمغناطيسية' }] },
    { re: /كيمياء/, areas: [{ subject: 'chemistry', area: 'الكيمياء العامة' }] },
    { re: /صناعات|تكنولوجيا|بتروكيماو|صباغة|طلاءات|لب الورق|منتجات طبيعية|إيض|ايض/, areas: [{ subject: 'chemistry', area: 'العضوية' }, { subject: 'chemistry', area: 'الفيزيائية' }] },
    { re: /رياضة|رياضيات/, areas: [{ subject: 'math', area: 'التحليل' }, { subject: 'math', area: 'الجبر والهندسة' }] },
    { re: /حاسب|حاسبات|معلومات/, areas: [{ subject: 'cs', area: 'النظم والشبكات وقواعد البيانات' }, { subject: 'cs', area: 'البرمجة وهياكل البيانات' }] },
    { re: /حيوان/, areas: [{ subject: 'zoology', area: 'تشريح الحيوان' }, { subject: 'zoology', area: 'فسيولوجيا الحيوان' }] },
    { re: /نبات/, areas: [{ subject: 'botany', area: 'التشريح والمورفولوجيا' }, { subject: 'botany', area: 'فسيولوجيا النبات' }] },
    { re: /جيولوج/, areas: [{ subject: 'geology', area: 'المعادن والصخور' }, { subject: 'geology', area: 'الطبقات والحفريات' }] },
];

/* مقررات مش علمية: منعرضش لها مصطلحات القسم الأقرب، لأنها غلط عليها. */
const NOT_SCIENCE = /قرآن|قران|فقه|عقيدة|أخلاق|اخلاق|سيرة|تفسير|حديث شريف|لغة|انجليزي|إنجليزي|عربي|تاريخ|فلسفة|مهارات|حقوق|قانون|تربية|ثقافة|ندوة|مشروع/;

const DEPT_BASE: Record<string, AreaRef[]> = {
    biology: [{ subject: 'zoology', area: 'التصنيف والتنوع' }, { subject: 'botany', area: 'التصنيف والتنوع' }, { subject: 'micro', area: 'البكتيريا' }],
    'physics-math': [{ subject: 'physics', area: 'الميكانيكا' }, { subject: 'math', area: 'التحليل' }],
    chemistry: [{ subject: 'chemistry', area: 'الكيمياء العامة' }],
    geology: [{ subject: 'geology', area: 'المعادن والصخور' }],
};

/* «ال» في أول الكلمة مش جزء من الكلمة: بنشيلها قبل المطابقة عشان «الذكاء الاصطناعي»
   تطابق «ذكاء اصطناعي» و«الاستاتيكا» تطابق «استاتيكا». */
const strip = (s: string) => s.replace(/(^|[\s\-()،,.:/])ال/g, '$1');

export function courseAreas(names: string[], dept?: string | null, deptBase = false): AreaRef[] {
    const out: AreaRef[] = [];
    const seen = new Set<string>();
    const push = (a: AreaRef) => { const k = a.subject + '|' + a.area; if (!seen.has(k)) { seen.add(k); out.push(a); } };
    const text = strip(names.filter(Boolean).join(' '));
    for (const r of RULES) {
        if (!r.re.test(text)) continue;
        r.areas.forEach(push);
        if (r.stop) break;
    }
    if (out.length === 0) for (const r of GENERIC) if (r.re.test(text)) r.areas.forEach(push);
    if (out.length === 0 && deptBase && dept && DEPT_BASE[dept] && !NOT_SCIENCE.test(text)) DEPT_BASE[dept].forEach(push);
    return out;
}

export function areasForCourses(names: string[], dept?: string | null): Set<string> {
    return new Set(courseAreas(names, dept, true).map((a) => a.subject + '|' + a.area));
}

const HINTS: { re: RegExp; keys: string[] }[] = [
    { re: /حرار|ثيرمو/, keys: ['temperature', 'heat', 'entropy', 'ideal gas', 'thermodynamic', 'thermal', 'internal energy', 'carnot'] },
    { re: /استاتيكا|إستاتيكا/, keys: ['torque', 'friction', 'equilibrium', 'center of gravity', 'normal force', 'stress', 'strain', 'force', 'vector', 'cross product'] },
    { re: /ديناميكا(?!.*حرار)|حركة|كينماتيكا/, keys: ['velocity', 'acceleration', 'momentum', 'displacement', 'projectile', 'newton', 'work', 'energy', 'impulse'] },

    { re: /موجات|بصريات|ضوء/, keys: ['wavelength', 'frequency', 'refraction', 'reflection', 'lens', 'interference', 'diffraction', 'polarization', 'resonance', 'wave'] },
    { re: /كهرب|مغناطيس|تيار/, keys: ['charge', 'electric field', 'current', 'resistance', 'voltage', 'capacitor', 'magnetic field', 'ohm', 'induction', 'circuit'] },
    { re: /حديثة|الكم|ذرية|ليزر/, keys: ['photon', 'photoelectric', 'quantum', 'planck', 'wave-particle', 'uncertainty', 'bohr', 'relativity'] },
    { re: /نووي|إشعاع|اشعاع/, keys: ['nucleus', 'radioactiv', 'half-life', 'isotope', 'fission', 'fusion', 'decay', 'dose', 'binding energy'] },
    { re: /إلكترونيات|الكترونيات|صلب|أشباه موصلات/, keys: ['semiconductor', 'diode', 'transistor', 'band gap', 'doping', 'lattice', 'fermi'] },
    { re: /عضوي/, keys: ['alkane', 'alkene', 'alcohol', 'benzene', 'carbon', 'functional group', 'isomer', 'aromatic', 'polymer'] },
    { re: /غير عضوي|فلزات|لافلزات|تناسقية/, keys: ['transition metal', 'complex', 'ligand', 'oxidation', 'coordination', 'periodic'] },
    { re: /تحليل/, keys: ['titration', 'titrimetric', 'gravimetric', 'spectrophotomet', 'chromatograph', 'buffer', 'precipitation'] },
    { re: /فيزيائي|سطوح|اتزان|حفز|كهروكيميائ|بلمر|صناعي|عمليات موحدة|أطياف/, keys: ['thermodynamic', 'kinetic', 'electrochem', 'equilibrium', 'polymer', 'catalyst', 'surface', 'phase'] },
    { re: /كيمياء حيوي|حيوية/, keys: ['amino acid', 'protein', 'enzyme', 'carbohydrate', 'lipid', 'metabolism', 'atp', 'dna'] },
    { re: /تفاضل|تكامل|تحليل|معادلات/, keys: ['derivative', 'integral', 'limit', 'series', 'differential equation', 'continuity'] },
    { re: /جبر|هندسة|خطي|مجرد|طوبولوج/, keys: ['matrix', 'vector space', 'group', 'determinant', 'linear', 'eigen'] },
    { re: /إحصاء|احصاء|احتمال/, keys: ['probability', 'random variable', 'mean', 'variance', 'distribution', 'hypothesis'] },
    { re: /برمج|هياكل بيانات|خوارزم|حاسب|حاسبات|معلومات/, keys: ['algorithm', 'array', 'stack', 'tree', 'complexity', 'database', 'network', 'protocol'] },
];

export function pickCourseTerms(all: Term[], areas: AreaRef[], names: string[], n = 6): Term[] {
    const keys = areas.map((a) => a.subject + '|' + a.area).filter((k, i, arr) => arr.indexOf(k) === i);
    if (keys.length === 0) return [];
    const text = strip(names.filter(Boolean).join(' ')).toLowerCase();
    const hint = HINTS.find((h) => h.re.test(text));
    const tokens = text.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !/^\d+$/.test(w));
    const groups = new Map<string, { t: Term; i: number; s: number }[]>();
    all.forEach((t, i) => {
        const k = t.subject + '|' + t.area;
        if (!keys.includes(k)) return;
        const hay = (t.en + ' ' + t.ar).toLowerCase();
        let s = 900;
        if (hint) { const h = hint.keys.findIndex((key) => hay.includes(key)); if (h >= 0) s = h; }
        const tok = tokens.findIndex((w) => hay.includes(w));
        if (tok >= 0) s = Math.min(s, 200 + tok);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push({ t, i, s });
    });
    for (const list of groups.values()) list.sort((a, b) => a.s - b.s || a.i - b.i);
    /* Areas take turns so a course that spans four fields shows one term from each,
       not six from the first field. */
    const out: Term[] = [];
    const seen = new Set<string>();
    /* Terms of one family («الاحتكاك السكوني» و«الاحتكاك الحركي» و«معامل الاحتكاك»)
       count as one idea: the first is enough while there are other ideas to show. */
    const family = (t: Term) => (t.ar.split(/[\s(]/)[0] || t.ar).toLowerCase();
    const fams = new Set<string>();
    const lists = keys.map((k) => (groups.get(k) || []).slice());
    const take = (skipFamily: boolean) => {
        let moved = true;
        while (out.length < n && moved) {
            moved = false;
            for (const list of lists) {
                while (list.length) {
                    const x = list.shift()!;
                    if (seen.has(x.t.ar)) continue;
                    const f = family(x.t);
                    if (skipFamily && fams.has(f)) continue;
                    seen.add(x.t.ar); fams.add(f); out.push(x.t); moved = true;
                    break;
                }
                if (out.length >= n) break;
            }
        }
    };
    take(true);
    if (out.length < n) take(false);
    return out;
}
