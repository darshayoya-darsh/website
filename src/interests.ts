/* قايمة الاهتمامات المعتمدة (بند 8): بدل النص الحر، الطالب بيختار من قايمة واضحة،
   وده اللي بيخلّي التوصيات أدق. أي اهتمام بره القايمة بيتحفظ برضه في ملفه. */

export interface InterestGroup { id: string; ar: string; items: string[] }

export const INTEREST_GROUPS: InterestGroup[] = [
    {
        id: 'chem', ar: 'Chemistry',
        items: ['Analytical chemistry', 'Organic chemistry', 'Inorganic chemistry', 'Physical chemistry', 'Biochemistry', 'Polymers', 'Industrial chemistry'],
    },
    {
        id: 'phys', ar: 'Physics',
        items: ['Nuclear physics', 'Optics and spectroscopy', 'Electronics', 'Renewable energy', 'Mechanics', 'Astronomy and space'],
    },
    {
        id: 'math', ar: 'Mathematics and computing',
        items: ['Applied mathematics', 'Statistics', 'Programming', 'Data analysis', 'Artificial intelligence', 'Machine learning'],
    },
    {
        id: 'bio', ar: 'Biology and geology',
        items: ['Microbiology', 'Genetics', 'Physiology', 'Botany', 'Zoology', 'Geology', 'Petroleum and geophysics', 'Environmental science'],
    },
    {
        id: 'skills', ar: 'Skills and career',
        items: ['Academic research', 'Scientific writing', 'Lab training', 'Teaching and volunteering', 'Entrepreneurship', 'Scholarships and graduate studies', 'Industry work'],
    },
];

export const ALL_INTERESTS: string[] = INTEREST_GROUPS.flatMap((g) => g.items);

/* ربط الاهتمام بتصنيف المحتوى اللي في المنصة (نفس تصنيفات البرامج والمجالات البحثية) */
const TAG: Record<string, string> = {
    'كيمياء تحليلية': 'chemistry', 'كيمياء عضوية': 'chemistry', 'كيمياء غير عضوية': 'chemistry',
    'كيمياء فيزيائية': 'chemistry', 'كيمياء حيوية': 'chemistry', 'بلمرات': 'chemistry', 'كيمياء صناعية': 'chemistry',
    'فيزياء نووية': 'physics', 'بصريات وطيف': 'physics', 'إلكترونيات': 'physics', 'طاقة متجددة': 'physics',
    'ميكانيكا': 'physics', 'فلك وفضاء': 'astronomy',
    'رياضيات تطبيقية': 'math-cs', 'إحصاء': 'math-cs', 'برمجة': 'math-cs', 'تحليل بيانات': 'math-cs',
    'ذكاء اصطناعي': 'ai', 'تعلم آلي': 'ai',
    'أحياء دقيقة': 'biology', 'وراثة': 'biology', 'فسيولوجيا': 'biology', 'علوم بيئة': 'biology',
    'نبات': 'botany', 'حيوان': 'zoology',
    'جيولوجيا': 'geology', 'بترول وجيوفيزياء': 'geology',
    'بحث أكاديمي': 'research', 'كتابة علمية': 'research', 'تدريب معملي': 'lab',
    /* English labels (current list); the Arabic keys above stay so interests saved earlier still map */
    'Analytical chemistry': 'chemistry', 'Organic chemistry': 'chemistry', 'Inorganic chemistry': 'chemistry', 'Physical chemistry': 'chemistry', 'Biochemistry': 'chemistry', 'Polymers': 'chemistry', 'Industrial chemistry': 'chemistry', 'Nuclear physics': 'physics', 'Optics and spectroscopy': 'physics', 'Electronics': 'physics', 'Renewable energy': 'physics', 'Mechanics': 'physics', 'Astronomy and space': 'astronomy', 'Applied mathematics': 'math-cs', 'Statistics': 'math-cs', 'Programming': 'math-cs', 'Data analysis': 'math-cs', 'Artificial intelligence': 'ai', 'Machine learning': 'ai', 'Microbiology': 'biology', 'Genetics': 'biology', 'Physiology': 'biology', 'Environmental science': 'biology', 'Botany': 'botany', 'Zoology': 'zoology', 'Geology': 'geology', 'Petroleum and geophysics': 'geology', 'Academic research': 'research', 'Scientific writing': 'research', 'Lab training': 'lab',
};

export function interestTag(label: string): string | null {
    return TAG[(label || '').trim()] || null;
}

/* الأسماء العربية للاهتمامات ومجموعاتها — بتظهر لما اللغة عربي، والقيمة الإنجليزية
   تفضل هي المفتاح المحفوظ في ملف الطالب عشان مفيش هجرة بيانات. */
export const GROUP_AR: Record<string, string> = {
    chem: 'كيمياء', phys: 'فيزياء', math: 'رياضيات وحاسب', bio: 'أحياء وجيولوجيا', skills: 'مهارات ومهنة',
};

export const ITEM_AR: Record<string, string> = {
    'Analytical chemistry': 'كيمياء تحليلية', 'Organic chemistry': 'كيمياء عضوية',
    'Inorganic chemistry': 'كيمياء غير عضوية', 'Physical chemistry': 'كيمياء فيزيائية',
    'Biochemistry': 'كيمياء حيوية', 'Polymers': 'بلمرات', 'Industrial chemistry': 'كيمياء صناعية',
    'Nuclear physics': 'فيزياء نووية', 'Optics and spectroscopy': 'بصريات وطيف',
    'Electronics': 'إلكترونيات', 'Renewable energy': 'طاقة متجددة', 'Mechanics': 'ميكانيكا',
    'Astronomy and space': 'فلك وفضاء',
    'Applied mathematics': 'رياضيات تطبيقية', 'Statistics': 'إحصاء', 'Programming': 'برمجة',
    'Data analysis': 'تحليل بيانات', 'Artificial intelligence': 'ذكاء اصطناعي', 'Machine learning': 'تعلم آلي',
    'Microbiology': 'أحياء دقيقة', 'Genetics': 'وراثة', 'Physiology': 'فسيولوجيا', 'Botany': 'نبات',
    'Zoology': 'حيوان', 'Geology': 'جيولوجيا', 'Petroleum and geophysics': 'بترول وجيوفيزياء',
    'Environmental science': 'علوم بيئة',
    'Academic research': 'بحث أكاديمي', 'Scientific writing': 'كتابة علمية', 'Lab training': 'تدريب معملي',
    'Teaching and volunteering': 'تدريس وتطوع', 'Entrepreneurship': 'ريادة أعمال',
    'Scholarships and graduate studies': 'منح ودراسات عليا', 'Industry work': 'عمل في الصناعة',
};
