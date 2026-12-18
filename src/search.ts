import { DEPARTMENTS, PROGRAMS, SOFTWARE, SOFTWARE_DISCIPLINES, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { rest } from './api';
import { bylawTracksFor } from './bylaw';
import { RESEARCH_DISCIPLINES, RESOURCES, KIND_LABEL, discAr } from './research';
/* أسماء المدن بالعربي دايمًا: قايمة البحث بتتبني مرة واحدة عند التحميل، فلو استخدمنا
   دالة بتتغير مع اللغة كانت هتتجمد على لغة أول تحميل (وكانت بتطلّع Cairo في الواجهة العربية). */
const CITY_AR: Record<string, string> = { Cairo: 'القاهرة', Assiut: 'أسيوط' };

/* ta: العنوان بالعربي لما العنوان الأساسي إنجليزي (اسم صفحة)، عشان الواجهة العربية متعرضش لاتيني. */
export type SearchItem = { g: string; t: string; ta?: string; s?: string; to: string; k: string; f?: string };

export const normAr = (s: string) => s.toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();

const GROUPS = ['المواد الدراسية', 'الأقسام', 'البرامج المتميزة', 'البرامج العلمية', 'البحث العلمي', 'الكليات', 'الصفحات'] as const;
export const SEARCH_GROUP_ORDER: string[] = [...GROUPS];

export const SEARCH_ITEMS: SearchItem[] = (() => {
    const items: SearchItem[] = [];
    const push = (g: string, t: string, s: string | undefined, to: string, extra = '', ta?: string) =>
        items.push({ g, t, ta, s, to, k: normAr(`${t} ${ta ?? ''} ${s ?? ''} ${extra}`) });

    for (const f of FACULTIES) push('الكليات', `علوم ${f.ar.split(' ')[1]} — ${CITY_AR[f.city] ?? f.city}`, undefined, `/academic/${f.id}`, `كلية علوم ${f.en} ${f.city}`);

    for (const d of DEPARTMENTS) push('الأقسام', d.ar, d.en, `/academic/boys-cairo/basic/${d.id}`, `قسم ${d.ar}`);

    // Program pages are closed for now, so they are not listed in search.
    // for (const p of PROGRAMS) push('البرامج المتميزة', p.ar, p.en, `/academic/boys-cairo/special/${p.id}`, 'برنامج');
    for (const s of SOFTWARE) push('البرامج العلمية', s.name, SOFTWARE_DISCIPLINES.find(d => d.id === s.disc)?.ar, `/tools/software/${s.id}`, 'برنامج علمي software');

    push('الصفحات', 'Interactive periodic table', 'العناصر الـ118 وخصائصها وتلوين حسب الفئة والحالة والسالبية', '/tools/periodic', 'جدول دوري عناصر periodic table elements chemistry', 'الجدول الدوري التفاعلي');
    push('الصفحات', '3D models', 'جزيئات البروتين والـDNA ومجسمات مراصد ومركبات ناسا', '/tools/models', 'مجسمات 3d ثلاثي الأبعاد جزيئات بروتين dna نموذج ناسا هابل molecule model', 'المجسمات ثلاثية الأبعاد');
    push('الصفحات', 'منشئ العرض التقديمي', 'توليد ملف PowerPoint من عناوينك ونقطك بقالب وخط وألوان متناسقة', '/tools/deck', 'powerpoint pptx عرض تقديمي بوربوينت presentation slides سلايدات');
    push('الصفحات', 'المنظم الدراسي', 'عد تنازلي للامتحانات وخطة مذاكرة ومؤقت بومودورو', '/tools/planner', 'منظم دراسي امتحانات مذاكرة بومودورو planner pomodoro countdown exam study');
    push('الصفحات', 'Science dictionary', 'مصطلحات الفيزياء والكيمياء بالإنجليزي والعربي مع تعريف', '/tools/dictionary', 'قاموس مصطلحات dictionary glossary terms', 'المعجم العلمي');
    push('الصفحات', 'المعمل', 'محاكاة فيزياء وكيمياء تفاعلية ومعامل افتراضية للنبات والحيوان والتشريح', '/tools/lab', 'معمل محاكاة PhET virtual lab simulation تجارب');
    push('الصفحات', 'جدولي', 'جدول المحاضرات حسب القسم والفرقة والشعبة، حفظ وتنزيل لتقويم جوجل', '/tools/schedule', 'جدول محاضرات schedule timetable تقويم');
    push('الصفحات', 'Academic calculator', 'حساب المعدل الفصلي والتراكمي وحاسبة الهدف', '/tools/calculator', 'GPA معدل حسابة', 'الحاسبة الأكاديمية');
    push('الصفحات', 'راسم الدوال', 'اكتب دالة وتشوف رسمها فورًا، وغيّر المعاملات والمجال والتقريب', '/tools/grapher', 'رسم دوال رسم بياني graph plot function grapher منحنى دالة');
    push('الصفحات', 'مولّد تقارير التجارب', 'هيكل تقرير تجربة بجداول وحسابات تلقائية وتصدير PDF', '/tools/lab-report', 'تقرير تجربة معمل lab report تجارب حساب متوسط انحراف PDF');
    push('الصفحات', 'تجارب وخبرات', 'تجارب طلاب وخريجين في التدريب والمهارات', '/experiences', 'experiences تجارب خبرات تدريب');
    push('الصفحات', 'Science software library', 'دليل البرامج لكل تخصص', '/tools/software', 'software hub', 'مكتبة البرامج العلمية');
    push('الصفحات', 'أدوات الطالب', undefined, '/tools', 'tools');
    push('الصفحات', 'الدليل الأكاديمي', 'الكليات والأقسام والمواد', '/academic', 'academic');
    push('الصفحات', 'البحث العلمي', 'Research Hub — المصادر والمنصات وأدوات الباحث', '/research', 'research بحث علمي');

    push('البحث العلمي', 'Research Hub', 'بوابة البحث العلمي — أكاديمية ومكتبة وأدوات ودوريات', '/research', 'research hub بحث', 'بوابة البحث العلمي');
    push('البحث العلمي', 'Research Academy', 'سبع مراحل من الأساسيات للنشر', '/research/academy', 'academy كورس تعلم بحث', 'أكاديمية البحث العلمي');
    push('البحث العلمي', 'Science library', 'قواعد بيانات ومستودعات ومصادر لكل التخصصات', '/research/resources', 'resources مكتبة مصادر', 'المكتبة العلمية');
    push('البحث العلمي', 'Researcher tools', 'اكتشاف الأبحاث، إدارة المراجع، الكتابة، التحليل', '/research/tools', 'tools أدوات باحث', 'أدوات الباحث');
    push('البحث العلمي', 'Journals and magazines', 'الفرق بين المحكمة والمفترسة وقبل النشر', '/research/journals', 'journals نشر مجلة تحكيم', 'الدوريات والمجلات');
    for (const d of RESEARCH_DISCIPLINES) push('البحث العلمي', `بحث ${d.ar}`, d.en, `/research/discipline/${d.id}`, `research ${d.en} تخصص مصادر`);
    for (const r of RESOURCES) {
        const to = r.disc.length ? `/research/discipline/${r.disc[0]}` : '/research/resources';
        push('البحث العلمي', r.name, [r.ar, KIND_LABEL[r.kind].ar, r.disc.map(discAr).join(' · ')].filter(Boolean).join(' · '), to, `${r.about} ${r.url}`);
    }
    push('الصفحات', 'الفرص والمنح', undefined, '/opportunities', 'opportunities تدريب منح');
    push('الصفحات', 'الأخبار والإعلانات', undefined, '/news', 'news اخبار');
    push('الصفحات', 'المجتمع الطلابي', undefined, '/community', 'community');
    push('الصفحات', 'عن المنصة', 'من نحن', '/about', 'about');
    push('الصفحات', 'الأسئلة الشائعة', undefined, '/faq', 'faq اسئلة');
    push('الصفحات', 'تواصل معنا', undefined, '/contact', 'contact');
    push('الصفحات', 'Report a problem page', undefined, '/report', 'report مشكلة بلاغ', 'الإبلاغ عن مشكلة');
    push('الصفحات', 'Sign in', undefined, '/signin', 'sign in login دخول', 'تسجيل الدخول');

    return items;
})();

/* Course results come from the same per-faculty source the course pages use (live academic_courses table,
   built-in bylaw only until it loads), so every faculty is searchable and every link opens that faculty's page.
   Rebuilt only when the live data version changes. */
let courseCache: { ver: number; items: SearchItem[] } | null = null;
function courseItems(ver: number): SearchItem[] {
    if (courseCache && courseCache.ver === ver) return courseCache.items;
    const items: SearchItem[] = [];
    for (const f of FACULTIES) {
        const fl = `علوم ${f.ar.split(' ')[1]} — ${CITY_AR[f.city] ?? f.city}`;
        for (const d of DEPARTMENTS) for (const y of [1, 2, 3, 4]) {
            const tracks = bylawTracksFor(f.id, d.id, y);
            tracks.forEach((tr, ti) => {
                for (const term of [1, 2]) {
                    const courses = term === 1 ? tr.t1 : tr.t2;
                    courses.forEach((c, ci) => {
                        const sub = `${d.ar} — ${YEAR_NAMES[y]} — ${TERM_NAMES[term]}${tracks.length > 1 ? ` — شعبة ${tr.track}` : ''} — ${fl}`;
                        const cbase = tracks.length > 1
                            ? `/academic/${f.id}/basic/${d.id}/year/${y}/track/${ti}/term/${term}`
                            : `/academic/${f.id}/basic/${d.id}/year/${y}/term/${term}`;
                        items.push({ g: 'المواد الدراسية', t: c[1], s: [c[0], sub].filter(Boolean).join(' · '), to: `${cbase}/course/${ci}`, k: normAr(`${c[1]} ${c[0] ?? ''} ${sub} مادة`), f: f.id });
                    });
                }
            });
        }
    }
    courseCache = { ver, items };
    return items;
}

/* `faculty` (the signed-in student's own faculty, if set) puts that faculty's courses first. */
export function searchAll(query: string, ver = 0, faculty?: string | null): SearchItem[] {
    const tokens = normAr(query).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const match = (i: SearchItem) => tokens.every(t => i.k.includes(t));
    const courses = courseItems(ver).filter(match);
    if (faculty) courses.sort((a, b) => Number(b.f === faculty) - Number(a.f === faculty));
    const rest = SEARCH_ITEMS.filter(match).map(i => {
        const m = faculty && faculty !== 'boys-cairo' && i.g === 'الأقسام' ? i.to.match(/^\/academic\/boys-cairo\/basic\/([a-z-]+)$/) : null;
        return m && [1, 2, 3, 4].some(y => bylawTracksFor(faculty!, m[1], y).length) ? { ...i, to: `/academic/${faculty}/basic/${m[1]}` } : i;
    });
    return [...courses, ...rest];
}


/* بحث من غير نتيجة: بنسجّل الكلمة عشان الإدارة تعرف إيه اللي الطلبة بيدوّروا عليه ومش لاقيينه.
   التسجيل مش بيوقف البحث ولا بيظهر أي خطأ لو الجدول مش موجود. */
export function logSearchMiss(term: string, lang: string, faculty?: string | null): void {
    const clean = term.trim().toLowerCase().slice(0, 80);
    if (clean.length < 3) return;
    void rest('/search_misses', {
        method: 'POST',
        body: JSON.stringify({ term: clean, lang, faculty: faculty || null }),
        headers: { Prefer: 'return=minimal' },
    }).catch(() => { /* الجدول مش موجود على القاعدة دي، أو الشبكة وقعت */ });
}
