/* شكل نص المساعدة الواحد. */
export type HelpText = {
    title: string;
    what: string;
    steps: string[];
    mistakes: string[];
    fix: string;
};

export type HelpEntry = {
    /** مسار الصفحة كما هو في الراوتر */
    route: string;
    /** كلمات بتساعد نلاقي الصفحة من نص السؤال */
    keys: string[];
    ar: HelpText;
    en: HelpText;
};

/** مساعد صغير لكتابة المدخل في ملفات المساعدة. */
export const e = (route: string, keys: string[], ar: HelpText, en: HelpText): HelpEntry => ({ route, keys, ar, en });
