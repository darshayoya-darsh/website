/* Ready-made deck structures: a project presentation, a defence (viva), a lecture and a
   report. Each is a list of section titles in both languages, and the same file turns the
   student's points into slides that follow the chosen structure — the tool does the
   distribution, so nothing has to be arranged by hand. */

export type StarterId = 'project' | 'defense' | 'lecture' | 'report';

export type StarterSection = { ar: string; en: string };

export type Starter = {
    id: StarterId;
    ar: string;
    en: string;
    descAr: string;
    descEn: string;
    sections: StarterSection[];
};

export const STARTERS: Starter[] = [
    {
        id: 'project',
        ar: 'عرض مشروع',
        en: 'Project presentation',
        descAr: 'من المشكلة للنتائج والتوصيات، بالشكل اللي بيتوقعوه في مناقشة مشروع التخرج.',
        descEn: 'From the problem to the results and recommendations, the way a graduation project is presented.',
        sections: [
            { ar: 'المقدمة والمشكلة', en: 'Introduction and problem' },
            { ar: 'الهدف من المشروع', en: 'Aim of the project' },
            { ar: 'الخلفية النظرية', en: 'Background' },
            { ar: 'الأدوات والمواد', en: 'Tools and materials' },
            { ar: 'خطوات العمل', en: 'Method' },
            { ar: 'النتائج', en: 'Results' },
            { ar: 'المناقشة', en: 'Discussion' },
            { ar: 'الخاتمة والتوصيات', en: 'Conclusion and recommendations' },
            { ar: 'المراجع', en: 'References' },
        ],
    },
    {
        id: 'defense',
        ar: 'دفاع ومناقشة',
        en: 'Defence (viva)',
        descAr: 'ترتيب لجنة المناقشة: المشكلة، المنهجية، النتائج، الإضافة العلمية، والأسئلة المتوقعة.',
        descEn: 'The order a defence committee expects: problem, method, results, contribution and the questions you may get.',
        sections: [
            { ar: 'عنوان الرسالة وأهميته', en: 'Title and why it matters' },
            { ar: 'مشكلة البحث', en: 'Research problem' },
            { ar: 'أسئلة البحث وأهدافه', en: 'Research questions and aims' },
            { ar: 'المنهجية', en: 'Methodology' },
            { ar: 'النتائج الرئيسية', en: 'Key results' },
            { ar: 'الإضافة العلمية', en: 'Scientific contribution' },
            { ar: 'الحدود والتوصيات', en: 'Limitations and recommendations' },
            { ar: 'العمل المستقبلي', en: 'Future work' },
            { ar: 'أسئلة متوقعة وإجاباتها', en: 'Expected questions and answers' },
        ],
    },
    {
        id: 'lecture',
        ar: 'محاضرة',
        en: 'Lecture',
        descAr: 'محاضرة من الأهداف للأمثلة المحلولة والملخص، بنقط قليلة في كل شريحة.',
        descEn: 'A lecture from objectives to worked examples and a summary, with few points per slide.',
        sections: [
            { ar: 'أهداف المحاضرة', en: 'Lecture objectives' },
            { ar: 'تمهيد ومفاهيم أساسية', en: 'Warm-up and key concepts' },
            { ar: 'الفكرة الأولى', en: 'Core idea 1' },
            { ar: 'الفكرة الثانية', en: 'Core idea 2' },
            { ar: 'أمثلة محلولة', en: 'Worked examples' },
            { ar: 'تطبيق عملي', en: 'Practice' },
            { ar: 'ملخص المحاضرة', en: 'Summary' },
            { ar: 'واجب أو قراءة', en: 'Homework or reading' },
        ],
    },
    {
        id: 'report',
        ar: 'تقرير',
        en: 'Report',
        descAr: 'تقرير مختصر: الملخص، البيانات، التحليل، النتائج والتوصيات.',
        descEn: 'A short report: summary, data, analysis, findings and recommendations.',
        sections: [
            { ar: 'الملخص التنفيذي', en: 'Executive summary' },
            { ar: 'الخلفية والهدف', en: 'Background and aim' },
            { ar: 'البيانات والمصادر', en: 'Data and sources' },
            { ar: 'التحليل', en: 'Analysis' },
            { ar: 'النتائج', en: 'Findings' },
            { ar: 'التوصيات', en: 'Recommendations' },
            { ar: 'الملاحق', en: 'Appendix' },
        ],
    },
];

export const STARTER_MAX_POINTS = 60;

export type StarterSlide = { title: string; bullets: string };

/* Points go into the sections in order, a few per slide; anything past the last section
   continues on slides marked (تابع). A section the student left without points still gets
   its slide, so the structure stays complete and nothing has to be added by hand. */
export function buildFromStarter(id: StarterId, lang: 'ar' | 'en', points: string[], perSlide = 4): StarterSlide[] {
    const st = STARTERS.find((s) => s.id === id) || STARTERS[0];
    const clean = points.map((p) => p.trim()).filter(Boolean).slice(0, STARTER_MAX_POINTS);
    const titles = st.sections.map((s) => s[lang]);
    const out: StarterSlide[] = [];
    let i = 0;
    for (const title of titles) {
        const chunk = clean.slice(i, i + perSlide);
        i += chunk.length;
        out.push({ title, bullets: chunk.join('\n') });
    }
    const last = titles[titles.length - 1];
    const cont = lang === 'ar' ? ' (تابع)' : ' (cont.)';
    while (i < clean.length) {
        const chunk = clean.slice(i, i + perSlide);
        i += chunk.length;
        out.push({ title: `${last}${cont}`, bullets: chunk.join('\n') });
    }
    return out;
}
