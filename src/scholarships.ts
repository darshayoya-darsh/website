/* Scholarships: content model.
   Every entry was read from the programme's own official page on CHECKED.
   Where a detail was not on the official page it is left out or marked as
   "see the official page"; deadlines appear only when the page states them. */

export const CHECKED = '2026-11-29';
export const CHECKED_AR = '29 نوفمبر 2026';

export type SchId = 'physics' | 'math' | 'chemistry' | 'astromet' | 'geology' | 'zoology' | 'botmicro';
export interface SchSection { id: SchId; ar: string; en: string; icon: string; blurb: string }

export const SCH_SECTIONS: SchSection[] = [
    { id: 'physics', ar: 'الفيزياء', en: 'Physics', icon: 'atom', blurb: 'منح الماجستير والدكتوراه للفيزياء والفيزياء النووية والفيزياء النظرية.' },
    { id: 'math', ar: 'الرياضيات', en: 'Mathematics', icon: 'sigma', blurb: 'منح الماجستير في الرياضيات البحتة والتطبيقية والنمذجة.' },
    { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry', icon: 'flask', blurb: 'منح الماجستير في الكيمياء والكيمياء النظرية والحسابية.' },
    { id: 'astromet', ar: 'الفلك والأرصاد', en: 'Astronomy and Meteorology', icon: 'planet', blurb: 'منح الفلك والفيزياء الفلكية وعلوم الغلاف الجوي والأرض.' },
    { id: 'geology', ar: 'الجيولوجيا', en: 'Geology', icon: 'rock', blurb: 'منح الماجستير في الجيولوجيا وموارد الأرض.' },
    { id: 'zoology', ar: 'علم الحيوان', en: 'Zoology', icon: 'paw', blurb: 'منح الماجستير في علوم الحيوان والتنوع الحيوي والجينومات.' },
    { id: 'botmicro', ar: 'النبات والميكروبيولوجي', en: 'Botany and Microbiology', icon: 'leaf', blurb: 'منح علوم النبات والمحاصيل والميكروبيولوجي.' },
];

export type SchLevel = 'master' | 'phd' | 'diploma' | 'research';
export const LEVEL_AR: Record<SchLevel, string> = { master: 'ماجستير', phd: 'دكتوراه', diploma: 'دبلوم دراسات عليا', research: 'بحث' };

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

export const SCHOLARSHIPS: Scholarship[] = [
    {
        id: 'fulbright-ma', cc: ['الولايات المتحدة'], name: 'Fulbright Egypt Master\'s Scholarship', ar: 'منحة فولبرايت مصر للماجستير', country: 'الولايات المتحدة',
        levels: ['master'], fields: 'all',
        coverage: ['ممولة بالكامل لمدة تصل إلى سنتين', 'مصروف شهري ورسوم دراسية وتأمين صحي وتذكرة سفر'],
        eligibility: ['مواطن مصري مقيم في مصر', 'في العلوم يلزم تقدير جيد جدا على الأقل', 'اللغة الإنجليزية: TOEFL iBT 80 أو IELTS 6.5 أو ITP 550 أو Duolingo 105 كحد أدنى'],
        conditions: ['التقديم من خلال موقع فولبرايت مصر'],
        deadline: 'نداء العام الدراسي 2028-2029 يفتح في فبراير 2027 (التواريخ الدقيقة غير معلنة في الصفحة)',
        url: 'https://fulbright-egypt.org/program/student/',
    },
    {
        id: 'fulbright-js', cc: ['الولايات المتحدة'], name: 'Fulbright Egypt PhD Joint Supervision', ar: 'فولبرايت الإشراف المشترك للدكتوراه', country: 'الولايات المتحدة',
        levels: ['phd'], fields: 'all',
        coverage: ['ممولة بالكامل (راجع صفحة البرنامج لتفاصيل المخصصات)'],
        eligibility: ['طالب مسجل في برنامج دكتوراه في جامعة مصرية', 'وجود مشرف مشارك من جامعة أمريكية'],
        conditions: ['برنامج بحثي لفترة محددة داخل أمريكا ثم العودة لإكمال الدكتوراه في مصر'],
        deadline: '', url: 'https://fulbright-egypt.org/program/js/',
    },
    {
        id: 'gates-cambridge', cc: ['المملكة المتحدة'], name: 'Gates Cambridge Scholarship', ar: 'منحة جيتس كامبريدج', country: 'المملكة المتحدة',
        levels: ['phd', 'master'], fields: 'all',
        coverage: ['تغطي التكلفة الكاملة للدراسة في كامبريدج', 'بدل معيشة، وتمويل إضافي اختياري (حضور مؤتمرات، بدل أطفال)'],
        eligibility: ['مواطن من أي دولة خارج المملكة المتحدة', 'الدراسة في جامعة كامبريدج: دكتوراه أو MLitt أو ماجستير سنة واحدة'],
        conditions: ['حوالي 70 منحة سنويا، ثلثاها تقريبا للدكتوراه', 'لا تغطي رسوم المعامل والأجهزة (يتحملها القسم)'],
        deadline: '', url: 'https://www.gatescambridge.org/programme/the-scholarship/',
        extraUrl: { label: 'شروط التقديم', url: 'https://www.gatescambridge.org/apply/eligibility/' },
    },
    {
        id: 'chevening', cc: ['المملكة المتحدة'], name: 'Chevening Scholarships', ar: 'منحة شيفنينج', country: 'المملكة المتحدة',
        levels: ['master'], fields: 'all',
        coverage: ['الرسوم الدراسية', 'مصروف شهري', 'تذكرة سفر اقتصادية وبدل وصول ومغادرة وتكلفة التأشيرة'],
        eligibility: ['ماجستير لمدة سنة', 'خبرة عمل سنتان (2800 ساعة)', 'العودة لبلدك سنتين بعد المنحة'],
        conditions: ['صفحة مصر فيها شروط ومواعيد خاصة بالبلد'],
        deadline: '', status: 'باب التقديم لعام 2027-2028 مغلق حاليا',
        url: 'https://www.chevening.org/scholarship/egypt/',
        extraUrl: { label: 'ماذا تغطي المنحة', url: 'https://www.chevening.org/faqs/what-does-a-chevening-scholarship-cover/' },
    },
    {
        id: 'swiss-esks', cc: ['سويسرا'], name: 'Swiss Government Excellence Scholarships', ar: 'المنحة الممتازة للحكومة السويسرية', country: 'سويسرا',
        levels: ['phd', 'research'], fields: 'all',
        coverage: ['2450 فرنك سويسري شهريا', 'دكتوراه حتى 36 شهرا، أو بحث حتى 12 شهرا'],
        eligibility: ['حاصل على درجة الماجستير', 'السن 35 سنة أو أقل', 'مصر ضمن الدول المشاركة'],
        conditions: ['لا توجد منح ماجستير ضمن هذا البرنامج لمصر', 'المواعيد تختلف حسب الدولة (راجع صفحة السفارة)'],
        deadline: '', url: 'https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships',
        extraUrl: { label: 'صفحة السفارة السويسرية في مصر', url: 'https://www.schweiz-aegypten.eda.admin.ch/en/scholarships' },
    },
    {
        id: 'eiffel', cc: ['فرنسا'], name: 'Eiffel Excellence Scholarship', ar: 'منحة إيفل للتميز', country: 'فرنسا',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['منحة حكومية فرنسية (المبالغ في لائحة البرنامج الرسمية)'],
        eligibility: ['ماجستير: السن 29 سنة أو أقل', 'دكتوراه: السن 35 سنة أو أقل'],
        conditions: ['لا يتقدم الطالب بنفسه: الترشيح يتم من المؤسسة الفرنسية التي قبلتك'],
        deadline: 'موعد ترشيح المؤسسات لدورة 2027: 6 يناير 2027',
        url: 'https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program',
        extraUrl: { label: 'لائحة البرنامج 2027 (PDF)', url: 'https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf' },
    },
    {
        id: 'si-global', cc: ['السويد'], name: 'Swedish Institute Scholarships for Global Professionals', ar: 'منحة المعهد السويدي للمهنيين', country: 'السويد',
        levels: ['master'], fields: 'all',
        coverage: ['ممولة بالكامل: الرسوم الدراسية كاملة', '12000 كرونة سويدية شهريا', '15000 كرونة سويدية للسفر'],
        eligibility: ['مصر ضمن الدول المؤهلة', 'ماجستير في تخصصات منها العلوم والتقنية (STEM)', '3000 ساعة عمل قبل فبراير 2027'],
        conditions: ['خطوتان: التقديم على الجامعة أولا ثم بوابة المعهد السويدي'],
        deadline: 'التقديم للجامعة: 16 أكتوبر 2026 إلى 15 يناير 2027. بوابة المعهد: 8 إلى 24 فبراير 2027 (14:59 بتوقيت وسط أوروبا). النتائج 22 أبريل 2027',
        url: 'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
    },
    {
        id: 'stipendium-hungaricum', cc: ['المجر'], name: 'Stipendium Hungaricum', ar: 'المنحة المجرية', country: 'المجر',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['دراسة بدون رسوم', 'ماجستير: 43700 فورنت شهريا', 'سكن مجاني أو 40000 فورنت شهريا، وتأمين صحي'],
        eligibility: ['مصر ضمن الدول المرسلة في نداء 2026/27'],
        conditions: ['الموقع الرسمي أعلن في 26 نوفمبر 2026 أن التقديم لعام 2027/28 سيفتح قريبا (بدون تاريخ). تفاصيل المبالغ أعلاه من نداء 2026/27', 'الدكتوراه لها نداء منفصل'],
        deadline: '', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf',
        extraUrl: { label: 'نداء الدكتوراه 2026/27 (PDF)', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/PhD_Call_for_Applications_2026_27.pdf' },
    },
    {
        id: 'turkiye', cc: ['تركيا'], name: 'Turkiye Scholarships (YTB)', ar: 'منحة تركيا', country: 'تركيا',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['توزيع على جامعة وقسم', 'الرسوم الدراسية وسكن وتأمين صحي', 'سنة لغة تركية وتذكرة سفر مرة عند البدء ومرة عند التخرج', 'مصروف شهري: ماجستير 9500 ليرة، دكتوراه 13000 ليرة (المبالغ حسب الصفحة)'],
        eligibility: ['شروط التقدير واللغة تختلف حسب البرنامج (راجع الصفحة الرسمية)'],
        conditions: ['التقديم عبر نظام TBBS'],
        deadline: 'فترة التقديم السنوية: من 10 يناير إلى 20 فبراير (حسب الصفحة)',
        url: 'https://www.turkiyeburslari.gov.tr/fulltimeprograms',
    },
    {
        id: 'daad-stem', cc: ['ألمانيا'], name: 'DAAD Study Scholarships for STEM Disciplines', ar: 'منح DAAD لماجستير العلوم والتقنية', country: 'ألمانيا',
        levels: ['master'], fields: 'all',
        coverage: ['992 يورو شهريا', 'تأمين صحي وحوادث ومسؤولية', 'بدل سفر (بطلب)', 'بدل دراسة سنوي 460 يورو', 'لا تغطي الرسوم الدراسية: لازم برنامج ماجستير بدون رسوم'],
        eligibility: ['طلاب متفوقون من الدول النامية والصاعدة (وجود مصر في القائمة غير موثق هنا، راجع الصفحة)', 'ماجستير كامل بدوام كامل في الرياضيات أو الحاسب أو العلوم الطبيعية أو الهندسة بجامعة حكومية ألمانية', 'آخر شهادة لا تزيد عن 6 سنوات تقريبا', 'غير مسموح بالتقديم لمن معه ماجستير بالفعل'],
        conditions: ['التمويل من 10 إلى 24 شهرا حسب مدة البرنامج', 'الطالب مسؤول عن التقديم للقبول في الجامعة الألمانية بنفسه', 'التقديم عبر بوابة DAAD'],
        deadline: 'يتم تحديثه سنويا. راجع قاعدة المنح لتاريخ الدورة الحالية',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=57742130',
    },
    {
        id: 'daad-master', cc: ['ألمانيا'], name: 'DAAD Study Scholarships: Master Studies, All Disciplines', ar: 'منح DAAD للماجستير في كل التخصصات', country: 'ألمانيا',
        levels: ['master'], fields: 'all',
        coverage: ['992 يورو شهريا', 'تأمين صحي وبدل سفر ودعم للغة الألمانية'],
        eligibility: ['أن تكون أنهيت البكالوريوس قبل بداية التمويل', 'صفحة DAAD العامة تذكر أن منح الماجستير موجهة خصوصا لمواطني الدول الصناعية، فأهلية المصريين غير مؤكدة وتحتاج مراجعة قاعدة المنح'],
        conditions: ['الدورة الحالية تمول من أكتوبر 2027 لمدة 10 إلى 24 شهرا'],
        deadline: '', status: 'موعد دورة 2027 كان 30 أكتوبر 2026 وقد انتهى. الدورة القادمة تحدد سنويا',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50026200',
    },
    {
        id: 'daad-phd', cc: ['ألمانيا'], name: 'DAAD Doctoral Programmes in Germany', ar: 'منح DAAD للدكتوراه في ألمانيا', country: 'ألمانيا',
        levels: ['phd'], fields: 'all',
        coverage: ['1400 يورو شهريا', 'تأمين صحي وحوادث ومسؤولية', 'بدل سفر (بطلب)', 'بدل بحث سنوي 460 يورو'],
        eligibility: ['ماجستير بتقدير فوق المتوسط (أو بكالوريوس في حالات استثنائية)', 'آخر شهادة لا تزيد عن 6 سنوات تقريبا', 'لم يقم في ألمانيا أكثر من 15 شهرا عند الموعد'],
        conditions: ['حتى 4 سنوات (3 سنوات أولا ثم تمديد محتمل)', 'مشروع دكتوراه تحت إشراف أو برنامج دكتوراه منظم', 'صفحة DAAD العامة تقول إن منح الدكتوراه الكاملة تمنح لأغلب الدول وخصوصا النامية والصاعدة'],
        deadline: 'التقديم من 1 يونيو حتى الموعد المعلن في قاعدة المنح (تحدث سنويا)',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=57135739',
        extraUrl: { label: 'نظرة عامة على منح DAAD', url: 'https://www.daad.de/en/studying-in-germany/scholarships/daad-scholarships/' },
    },
    {
        id: 'daad-research', cc: ['ألمانيا'], name: 'DAAD Research Grants in Germany', ar: 'منح DAAD للبحث في ألمانيا', country: 'ألمانيا',
        levels: ['research'], fields: 'all',
        coverage: ['1400 يورو شهريا', 'تأمين صحي وبدل سفر (بطلب إذا زادت المدة عن 6 شهور)'],
        eligibility: ['طالب دكتوراه خارج ألمانيا، أو حاصل على الدكتوراه منذ 4 سنوات أو أقل', 'مشروع بحثي بالاتفاق مع مشرف علمي في ألمانيا'],
        conditions: ['طلاب الدكتوراه: من 2 إلى 12 شهرا. ما بعد الدكتوراه: من 2 إلى 6 شهور', 'لا يصلح لمن يدرس الدكتوراه كلها داخل جامعة ألمانية'],
        deadline: 'يحدث سنويا. راجع قاعدة المنح',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database.pdf?detail=57742121',
    },
    {
        id: 'ernst-mach', cc: ['النمسا'], name: 'Ernst Mach Grant (worldwide)', ar: 'منحة إرنست ماخ', country: 'النمسا',
        levels: ['phd', 'research'], fields: 'all',
        coverage: ['منحة بحثية من 1 إلى 9 شهور في جامعة نمساوية (قيمة المنحة غير مذكورة في الصفحة التي قرأناها، راجع الصفحة الرسمية)', 'الأسئلة الشائعة تنبه أن المنحة قد لا تغطي كل المصاريف'],
        eligibility: ['طلاب دكتوراه وخريجون وباحثون ما بعد الدكتوراه من جامعات خارج النمسا، من كل التخصصات', 'السن حتى 35 سنة', 'ليس لطلاب الجامعات النمساوية النظاميين'],
        conditions: ['لا يمكن التمديد', 'برنامج مكمل منفصل لجامعات العلوم التطبيقية للطلاب من خارج أوروبا (موعده 1 فبراير 2027)'],
        deadline: '1 ديسمبر 2026 الساعة 23:59 بتوقيت وسط أوروبا (للإقامة في العام الأكاديمي 2027/28)',
        url: 'https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant/faq-ernst-mach-grant-worldwide',
        extraUrl: { label: 'إعلان OeAD لمنح 2027/28', url: 'https://oead.at/en/news/article/2026/09/oead-scholarship-programmes-and-further-grants-to-austria-for-2027-28' },
    },
    {
        id: 'gks', cc: ['كوريا الجنوبية'], name: 'Global Korea Scholarship (GKS) Graduate Degrees', ar: 'المنحة الكورية العالمية للدراسات العليا', country: 'كوريا الجنوبية',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['تذكرة طيران', 'تدريب على اللغة الكورية', 'الرسوم الدراسية', 'بدل شهري'],
        eligibility: ['السن أقل من 40 سنة', 'بكالوريوس أو ماجستير', 'معدل 80% على الأقل في آخر مرحلة دراسية'],
        conditions: ['ماجستير سنتان ودكتوراه 3 سنوات، بعد سنة لغة', 'التقديم عن طريق مسار السفارة أو مسار الجامعة (راجع الصفحة)', 'مشاركة مصر في مسار السفارة وتفاصيلها غير موثقة هنا'],
        deadline: 'الصفحة الرسمية تذكر فترة التقديم بالشهور فقط (فبراير إلى مارس) دون تاريخ دقيق',
        url: 'https://www.studyinkorea.go.kr/en/plan/scholarship.do',
    },
    {
        id: 'mext', cc: ['اليابان'], name: 'Japanese Government (MEXT) Scholarship: Research Students', ar: 'منحة الحكومة اليابانية (مونبوكاغاكوشو) لطلاب الأبحاث', country: 'اليابان',
        levels: ['master', 'phd', 'research'], fields: 'all',
        coverage: ['143000 إلى 145000 ين شهريا', 'إعفاء من الرسوم الدراسية', 'تذكرة طيران ذهاب وعودة', 'حتى 6 شهور تدريب لغة يابانية عند الحاجة'],
        eligibility: ['السن أقل من 35 سنة', 'مؤهل للقبول في ماجستير أو دكتوراه بجامعة يابانية', 'امتحانات تأهيلية في اليابانية والإنجليزية عند الترشيح عبر السفارة'],
        conditions: ['الترشيح عبر السفارة اليابانية في بلدك أو عبر الجامعة', 'تفاصيل التقديم والمواعيد تحددها السفارة اليابانية في القاهرة (غير موثقة هنا)'],
        deadline: '', url: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
        extraUrl: { label: 'دليل التقديم 2027 لطلاب الأبحاث (PDF)', url: 'https://www.studyinjapan.go.jp/en/_mt/2026/04/01-2027_Research_Guidelines_E.pdf' },
    },
    {
        id: 'kaust', cc: ['السعودية'], name: 'KAUST Fellowship (MS and PhD)', ar: 'زمالة جامعة الملك عبد الله (كاوست)', country: 'السعودية',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['الرسوم الدراسية كاملة', 'مصروف سنوي 20000 دولار للماجستير و25000 إلى 30000 للدكتوراه', 'سكن أساسي وتأمين صحي وتكاليف الانتقال'],
        eligibility: ['بكالوريوس في مجال مرتبط للماجستير، وماجستير للدكتوراه', 'معدل 3.0 من 4 كحد أدنى', 'إثبات اللغة الإنجليزية', 'سن 18 سنة على الأقل'],
        conditions: ['كل مقبول يحصل على الزمالة تلقائيا (قد لا يشمل من لديه تمويل خارجي)', 'التخصصات المتاحة تراجع من موقع الجامعة'],
        deadline: 'خريف 2027 (ماجستير وماجستير/دكتوراه ودكتوراه): 3 يناير 2027 (الجدول تقريبي وقد يتغير)',
        url: 'https://admissions.kaust.edu.sa/fees-funding',
        extraUrl: { label: 'مواعيد القبول', url: 'https://admissions.kaust.edu.sa/how-to-apply/admission-timelines' },
    },
    {
        id: 'australia-awards', cc: ['أستراليا'], name: 'Australia Awards Scholarships (Africa)', ar: 'منح أستراليا (أفريقيا)', country: 'أستراليا',
        levels: ['master'], fields: 'all',
        coverage: ['الرسوم الدراسية كاملة', 'مساهمة في المعيشة', 'برنامج أكاديمي تمهيدي', 'تأمين صحي للطلاب الدوليين طوال المنحة'],
        eligibility: ['مصر ضمن الدول الأفريقية المؤهلة', 'سن 25 سنة على الأقل في 1 فبراير 2027', '5 سنوات خبرة عمل على الأقل بعد التخرج في مجال الدراسة، وموظف وقت التقديم', 'لا يحمل ماجستير'],
        conditions: ['ماجستير بالدراسة في جامعة أسترالية', 'مجالات الأولوية: الزراعة والأمن الغذائي، تغير المناخ، السياسة الخارجية، النوع والإعاقة، التعدين والطاقة'],
        deadline: '', status: 'نداء الدفعة التي تبدأ في 2027 أغلق في 30 أبريل 2026. الصفحة الرسمية تحيل مواعيد 2027 إلى جهة الاتصال المحلية',
        url: 'https://www.dfat.gov.au/sites/default/files/australia-awards-africa-information-for-intake.pdf',
        extraUrl: { label: 'الدول المؤهلة', url: 'https://www.dfat.gov.au/people-to-people/australia-awards/participating-countries' },
    },
    {
        id: 'nl-scholarship', cc: ['هولندا'], name: 'NL Scholarship', ar: 'منحة هولندا NL', country: 'هولندا',
        levels: ['master'], fields: 'all',
        coverage: ['5000 يورو في السنة الأولى. ليست منحة رسوم كاملة (دعم جزئي)'],
        eligibility: ['جنسية من خارج المنطقة الاقتصادية الأوروبية', 'التقديم لبرنامج ماجستير (أو بكالوريوس) بدوام كامل في جامعة هولندية مشاركة', 'لا يحمل شهادة من مؤسسة تعليمية هولندية', 'شروط الجامعة نفسها'],
        conditions: ['التمويل من وزارة التعليم الهولندية وجامعات مشاركة'],
        deadline: 'باب التقديم لعام 2027-2028 مفتوح. التاريخ يحدده كل جامعة (غير مذكور في الصفحة)',
        url: 'https://www.studyinnl.org/finances/nl-scholarship',
    },
    {
        id: 'malaysia-mis', cc: ['ماليزيا'], name: 'Malaysia International Scholarship (MIS)', ar: 'المنحة الماليزية الدولية', country: 'ماليزيا',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['الرسوم الدراسية تدفع للجامعة مباشرة', 'مصروف شهري 1500 رينجت ماليزي', 'السفر والسكن غير مغطيين'],
        eligibility: ['مصر ضمن الدول المؤهلة لعام 2026/2027', 'السن حتى 40 سنة للماجستير و45 للدكتوراه', 'ماجستير: معدل 3.0 أو تقدير جيد مرتفع (2nd Class Upper) في البكالوريوس. دكتوراه: معدل 3.0 أو نتائج ممتازة في الماجستير', 'IELTS 6.0 أو أعلى (أو ما يعادله حسب الدليل)'],
        conditions: ['دراسة بدوام كامل فقط، أي برنامج معتمد، مع أولوية لمجالات محددة في الدليل', 'لا يوجد التزام بالعمل في ماليزيا بعد التخرج'],
        deadline: '', status: 'فترة التقديم لعام 2026/2027 كانت من 4 مارس إلى 3 أبريل 2026 وقد انتهت. موعد الدورة القادمة غير معلن بعد',
        url: 'https://biasiswa.mohe.gov.my/INTER/doc/MIS/FAQ%20MIS%202026.pdf',
        extraUrl: { label: 'دليل المنحة 2026 (PDF)', url: 'https://biasiswa.mohe.gov.my/INTER/doc/MIS/Guidelines%20MIS%202026.pdf' },
    },
    {
        id: 'ireland-goi-ies', cc: ['أيرلندا'], name: 'Government of Ireland International Education Scholarship', ar: 'منحة الحكومة الأيرلندية للتعليم الدولي', country: 'أيرلندا',
        levels: ['master', 'phd', 'diploma'], fields: 'all',
        coverage: ['10000 يورو لسنة دراسية واحدة كمساهمة في التكاليف والمعيشة', 'إعفاء من الرسوم في الجامعة المضيفة (حسب نص النداء)', 'دعم جزئي وليست منحة كاملة'],
        eligibility: ['إقامة أصلية خارج الاتحاد الأوروبي وسويسرا والمملكة المتحدة', 'لازم يكون عندك قبول بالفعل في برنامج ماجستير أو دبلوم دراسات عليا أو دكتوراه بدوام كامل في مؤسسة أيرلندية مؤهلة'],
        conditions: ['التقديم للقبول منفصل عن التقديم للمنحة', 'لا تمدد لأكثر من سنة (الجامعة قد تمدد إعفاء الرسوم)'],
        deadline: '', status: 'نداء 2026 أغلق في 12 مارس 2026. موعد نداء 2027 غير معلن في الصفحة',
        url: 'https://hea.ie/policy/internationalisation/goi-ies/',
        extraUrl: { label: 'وثيقة نداء 2026 (PDF)', url: 'https://hea.ie/assets/uploads/2026/01/2026-GOI-IES-Call-Document.pdf' },
    },
    {
        id: 'ictp-step', cc: ['إيطاليا'], name: 'ICTP/IAEA Sandwich Training Educational Programme (STEP)', ar: 'برنامج STEP للدكتوراه (ICTP والوكالة الدولية للطاقة الذرية)', country: 'إيطاليا (تريستا)',
        levels: ['phd'], fields: ['physics', 'math', 'astromet'],
        coverage: ['زمالة تمويل زيارة 3 شهور سنويا لمدة تصل إلى 3 سنوات متتالية، تحصل منها على الدكتوراه من جامعتك الأصلية (قيمة المبلغ غير مذكورة في الصفحة)'],
        eligibility: ['طالب دكتوراه مسجل في جامعته في دولة نامية (إدراج مصر في القائمة غير موثق هنا)', 'مشروع رسالة مقترح من الطالب والمشرف في بلده', 'تمويل الوكالة الذرية يتطلب أن تكون دولتك عضوا فيها وموافقة رسمية من دولتك', 'مجالات ICTP: المادة المكثفة والفيزياء الإحصائية، الطاقات العالية والكونيات، الرياضيات، فيزياء نظام الأرض'],
        conditions: ['تقديم على الإنترنت ثم يكمل المشرف الجزء الثاني', 'شهادة لغة إنجليزية مطلوبة'],
        deadline: '', url: 'https://www.ictp.it/opportunity/ictpiaea-sandwich-training-education-programme',
    },
    {
        id: 'eso-studentship', cc: ['ألمانيا', 'تشيلي'], name: 'ESO Studentship Programme', ar: 'برنامج طلاب الدكتوراه في المرصد الأوروبي الجنوبي', country: 'ألمانيا وتشيلي',
        levels: ['phd'], fields: ['astromet'],
        coverage: ['فترة تدريب من سنة إلى سنتين في مقر المرصد في ألمانيا أو تشيلي. الصفحة تقول إنها ليست وظائف دكتوراه ممولة 3 سنوات (قيمة المكافأة غير مذكورة في الصفحة)'],
        eligibility: ['مسجل في برنامج دكتوراه في جامعة', 'الأفضلية لطلاب الدول الأعضاء في المرصد لكن ليس شرطا'],
        conditions: ['تقدم على مشروع محدد معلن من المرصد'],
        deadline: 'موعدان سنويا: 20 أبريل و20 أكتوبر', url: 'https://eso.org/sci/activities/fellowships-and-studentships/FeSt-overview/ESOstudentship.html',
    },
    {
        id: 'twas-fellowship', cc: ['دول نامية أخرى'], name: 'TWAS Fellowships for Research and Advanced Training', ar: 'زمالات TWAS للبحث والتدريب المتقدم', country: 'دولة نامية أخرى غير دولتك',
        levels: ['research'], fields: 'all',
        coverage: ['تذكرة سفر اقتصادية ومساهمة في المعيشة بحد أقصى 300 دولار شهريا. لا تغطي TWAS تكاليف أخرى'],
        eligibility: ['ماجستير على الأقل في أي علم طبيعي', 'مواطن دولة نامية وموظف في مؤسسة بحثية في دولة نامية (إدراج مصر غير موثق هنا)', 'لا حد للسن مع أفضلية للباحثين في بداية مسيرتهم'],
        conditions: ['من 3 إلى 12 شهرا في مؤسسة بحثية بدولة نامية أخرى', 'معاهد الأكاديمية الصينية للعلوم غير مؤهلة كمضيف'],
        deadline: '', status: 'باب التقديم مغلق حاليا حسب الصفحة. الموعد السنوي المذكور في الشروط: بداية أكتوبر',
        url: 'https://twas.org/opportunity/twas-fellowships-research-and-advanced-training',
    },
    {
        id: 'each', cc: ['إستونيا', 'السويد', 'فرنسا', 'فنلندا', 'أوروبا (إيراسموس موندوس)'], name: 'EACH Excellence in Analytical Chemistry (Erasmus Mundus)', ar: 'ماجستير الكيمياء التحليلية', country: 'إستونيا والسويد وفرنسا وفنلندا',
        levels: ['master'], fields: ['chemistry'],
        coverage: ['منح إيراسموس موندوس، وأماكن بإعفاء من الرسوم، وأماكن بمصاريف (التفاصيل في صفحة المنح والرسوم للبرنامج)'],
        eligibility: ['برنامج ماجستير مشترك لمدة سنتين، التدريس بالإنجليزية (شروط القبول التفصيلية في صفحة القبول للبرنامج ولم أتحقق منها)'],
        conditions: ['الجامعات: تارتو، أوبسالا، ليون 1، آبو أكاديمي'],
        deadline: 'من 5 نوفمبر 2026 إلى 5 يناير 2027', url: 'https://each.ut.ee/EACH/apply-for-the-each-programme-intake-2027/',
    },
    {
        id: 'sucat', cc: ['فرنسا', 'أوروبا (إيراسموس موندوس)'], name: 'SuCat Sustainable Catalysis (Erasmus Mundus)', ar: 'ماجستير الحفز المستدام', country: 'أوروبا',
        levels: ['master'], fields: ['chemistry'],
        coverage: ['منحة إيراسموس موندوس (قيمتها غير مذكورة في صفحة التقديم)'],
        eligibility: ['بكالوريوس 180 وحدة على الأقل في الكيمياء أو الكيمياء الحيوية أو التقنيات الحيوية أو الهندسة الكيميائية أو العلوم الصيدلية أو الكيمياء التطبيقية', 'إنجليزي جيد'],
        conditions: ['الصفحة تذكر أن المنافسة عالية جدا'],
        deadline: 'حتى 19 فبراير 2027', url: 'https://www.master-sucat.eu/how-to-apply/',
    },
    {
        id: 'groundwatch', cc: ['هولندا', 'أوروبا (إيراسموس موندوس)'], name: 'GroundwatCh Groundwater and Global Change (Erasmus Mundus)', ar: 'ماجستير المياه الجوفية والتغير العالمي', country: 'هولندا وأوروبا',
        levels: ['master'], fields: ['geology'],
        coverage: ['تغطية رسوم المشاركة والتأمين بالكامل', 'بدل 1,400 يورو شهريا للمعيشة والسفر والتجهيز طوال سنتين', 'نحو 15 منحة سنويا'],
        eligibility: ['ماجستير مشترك لمدة سنتين (شروط البكالوريوس التفصيلية في صفحة القبول ولم أتحقق منها)', 'من حصل على منحة إيراسموس موندوس ماجستير سابقا لا يتقدم لأخرى'],
        conditions: ['لا يوجد تقديم منفصل للمنحة، تختار منحة إيراسموس موندوس في الاستمارة'],
        deadline: 'للمنحة لمن جنسيته من خارج أوروبا: 3 يناير 2027', url: 'https://www.groundwatermaster.eu/scholarships',
    },
    {
        id: 'membiomed', cc: ['فرنسا', 'أوروبا (إيراسموس موندوس)'], name: 'MemBioMed Erasmus Mundus Joint Master', ar: 'ماجستير بيولوجيا الأغشية والطب الحيوي', country: 'فرنسا وأوروبا',
        levels: ['master'], fields: ['botmicro', 'zoology'],
        coverage: ['منح إيراسموس موندوس متاحة لكل الجنسيات (القيمة غير مذكورة في صفحة التقديم)'],
        eligibility: ['بكالوريوس علوم في الأحياء أو علوم الحياة مع مقررات متقدمة في بيولوجيا الخلية والكيمياء الحيوية والوراثة والبيولوجيا الجزيئية، 180 وحدة على الأقل', 'تخرج من 2023 أو بعدها', 'معدل تراكمي 65 بالمئة على الأقل من الدرجة الكبرى', 'شهادة لغة إنجليزية رسمية'],
        conditions: ['السيرة بصيغة Europass فقط', 'لا تقبل مستندات بعد الموعد'],
        deadline: 'للدول من خارج أوروبا: 28 فبراير 2027', url: 'https://life.univ-cotedazur.eu/international/membiomed/how-to-apply',
    },
    {
        id: 'murcs', cc: ['المملكة المتحدة', 'أوروبا (إيراسموس موندوس)'], name: 'MUrCS Urban Climate and Sustainability (Erasmus Mundus)', ar: 'ماجستير المناخ الحضري والاستدامة', country: 'أوروبا',
        levels: ['master'], fields: ['astromet'],
        coverage: ['منحة إيراسموس موندوس (القيمة غير مذكورة في صفحة الشروط)'],
        eligibility: ['بكالوريوس في مجال متعلق بالمناخ الحضري أو الاستدامة', 'خبرة عمل سنتين بدوام كامل بعد الدرجة', 'IELTS 6.5 أو TOEFL أو C1'],
        conditions: ['قريب من علوم الجو لكنه تخطيط واستدامة أكثر منه أرصاد بحتة'],
        deadline: '15 يناير 2027', url: 'https://murcs.eu/how-to-apply/eligibility/',
    },
    {
        id: 'csc', cc: ['الصين'], name: 'Chinese Government Scholarship (CSC)', ar: 'المنحة الحكومية الصينية', country: 'الصين',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['التفاصيل في ملف الشروط الرسمي على موقع campuschina.org'],
        eligibility: ['التقديم أونلاين عبر campuschina.org', 'خطاب قبول مبدئي من جامعة صينية واحدة على الأقل', 'الماجستير والدكتوراه بالصينية يتطلبان HSK-4'],
        conditions: ['تحقق من مواعيد التقديم الخاصة بمصر عند السفارة الصينية'],
        deadline: '', status: 'الموعد الخاص بمصر غير موثق. الإعلان الرسمي المرفق مصدره سفارة الصين في المالديف لدورة 2027/2028 وهو مرجع للإجراءات العامة', url: 'https://mv.china-embassy.gov.cn/eng/sgsd/202610/t20261025_12046428.htm',
    },
    {
        id: 'ictp-pgd', cc: ['إيطاليا'], name: 'ICTP Postgraduate Diploma Programme', ar: 'دبلوم الدراسات العليا في ICTP', country: 'إيطاليا (تريستا)',
        levels: ['diploma'], fields: ['physics', 'math', 'astromet'],
        coverage: ['دراسة بدون رسوم', 'حوالي 10 منح لكل تخصص تغطي السفر والمعيشة'],
        eligibility: ['ماجستير أو ما يعادله، أو بكالوريوس متميز جدا', 'السن عادة أقل من 28 سنة'],
        conditions: ['سنة واحدة', 'التخصصات: الطاقات العالية والكونيات، المادة المكثفة، فيزياء نظام الأرض، الرياضيات، علوم الحياة الكمية'],
        deadline: '28 فبراير 2027', url: 'https://www.ictp.it/opportunity/ictp-postgraduate-diploma-programme',
        extraUrl: { label: 'إعلان نداء التقديم', url: 'https://www.ictp.it/news/2026/11/call-applications-postgraduate-diploma-programme' },
    },
    {
        id: 'psi', cc: ['كندا'], name: 'Perimeter Scholars International', ar: 'برنامج بيريميتر الدولي', country: 'كندا',
        levels: ['master'], fields: ['physics'],
        coverage: ['ماجستير علوم في الفيزياء من جامعة واترلو', 'منح كاملة: رسوم وسكن ووجبات ومصروف وتأمين وسفر'],
        eligibility: ['درجة الفيزياء ليست شرطا صارما حسب الأسئلة الشائعة'],
        conditions: ['المنح لعدد يصل إلى كل المقبولين'],
        deadline: '24 يناير 2027', url: 'https://perimeterinstitute.ca/training/masters-program/psi-financial-support',
    },
    {
        id: 'nucphys', cc: ['إسبانيا', 'فرنسا', 'أوروبا (إيراسموس موندوس)'], name: 'Erasmus Mundus Master in Nuclear Physics', ar: 'ماجستير إيراسموس موندوس في الفيزياء النووية', country: 'إسبانيا وفرنسا',
        levels: ['master'], fields: ['physics'],
        coverage: ['برنامج سنتان (120 وحدة)', 'تكلفة المشاركة 18000 يورو للبرنامج كله، ومبلغ المنح غير مذكور في الصفحة (راجع الصفحة الرسمية)'],
        eligibility: ['راجع شروط القبول في صفحة التقديم'],
        conditions: ['الدفعة 2027-2029 هي الحادية عشرة'],
        deadline: 'حسب الأسئلة الشائعة: يفتح النداء في خريف 2026 ويغلق في نهاية العام',
        url: 'https://emm-nucphys.eu/en/application-admission/application-procedure',
        extraUrl: { label: 'الرسوم والتمويل', url: 'https://www.emm-nucphys.eu/en/application-admission/fees-funding' },
    },
    {
        id: 'intermaths', cc: ['إيطاليا', 'أوروبا (إيراسموس موندوس)'], name: 'InterMaths Erasmus Mundus Joint Master', ar: 'ماجستير إنترماثس إيراسموس موندوس', country: 'إيطاليا وأوروبا',
        levels: ['master'], fields: ['math'],
        coverage: ['18 منحة كاملة', '1400 يورو شهريا', 'قيمة المساهمة 33600 يورو'],
        eligibility: ['بكالوريوس في الرياضيات أو الرياضيات التطبيقية أو الفيزياء أو الهندسة أو ما يشبهها بخلفية رياضية قوية', 'طلب واحد يشمل ثلاثة برامج ماجستير'],
        conditions: ['من حصل سابقا على منحة إيراسموس موندوس للماجستير لا يتقدم لمنحة ثانية'],
        deadline: '17 فبراير 2027 الساعة 1 ظهرا بتوقيت وسط أوروبا',
        url: 'https://www.intermaths.eu/erasmus-mundus/apply',
    },
    {
        id: 'mathsdisc', cc: ['أوروبا (إيراسموس موندوس)'], name: 'MATHS-DISC Erasmus Mundus Joint Master', ar: 'ماجستير ماثس ديسك إيراسموس موندوس', country: 'أوروبا',
        levels: ['master'], fields: ['math'],
        coverage: ['حوالي 15 منحة إيراسموس موندوس و4 منح للمناطق المستهدفة سنويا', '1400 يورو شهريا لمدة 24 شهرا', 'بدون رسوم وتأمين شامل'],
        eligibility: ['بكالوريوس 180 وحدة على الأقل في الرياضيات أو مجال قريب (فيزياء، هندسة، حاسب، اقتصاد، إحصاء) بخلفية رياضية قوية'],
        conditions: ['المنح حسب ترتيب القبول مع مراعاة التوزيع الجغرافي والنوع'],
        deadline: 'يفتح 16 ديسمبر 2026 ويغلق 26 فبراير 2027 الساعة 17:00 بتوقيت وسط أوروبا',
        url: 'https://www.mathsdisc.eu/study-programme/scholarships-maths-master-degree/',
        extraUrl: { label: 'طريقة التقديم', url: 'https://www.mathsdisc.eu/admission/how-to-apply/' },
    },
    {
        id: 'aims', cc: ['أفريقيا (مراكز AIMS)'], name: 'AIMS Structured Master\'s in Mathematical Sciences', ar: 'ماجستير AIMS في العلوم الرياضية', country: 'أفريقيا (مراكز AIMS)',
        levels: ['master'], fields: ['math'],
        coverage: ['منح كاملة للطلاب الأفارقة: سفر وسكن ومصروف، بدون رسوم دراسية'],
        eligibility: ['درجة 4 سنوات في الرياضيات أو علوم بمحتوى رياضي كبير', 'أهلية المصريين بالتحديد غير موثقة، راجع الصفحة'],
        conditions: ['دفعة أغسطس: التقديم حتى 31 مارس. دفعة يناير: حتى 31 أكتوبر. التقديم يفتح 1 ديسمبر'],
        deadline: '', url: 'https://aims.ac.za/faqs/',
    },
    {
        id: 'tccm', cc: ['أوروبا (إيراسموس موندوس)'], name: 'TCCM Erasmus Mundus Master', ar: 'ماجستير الكيمياء النظرية والحسابية', country: 'أوروبا',
        levels: ['master'], fields: ['chemistry', 'physics'],
        coverage: ['15 منحة ممولة بالكامل سنويا', 'رسوم التسجيل والتأمين الصحي وبدل معيشة 1400 يورو شهريا'],
        eligibility: ['بكالوريوس أو طالب سنة أخيرة في الكيمياء أو الفيزياء أو علم المواد', 'التخصصات الأخرى مقبولة مع مقررات تعويضية', 'شهادة لغة: IELTS 6.5 أو ما يعادله، ويعفى من درس بالإنجليزية'],
        conditions: ['من حصل سابقا على منحة إيراسموس موندوس للماجستير غير مؤهل'],
        deadline: 'فترة التقديم من نوفمبر إلى فبراير (التاريخ الدقيق للإغلاق غير مذكور في الصفحة)',
        url: 'https://www.emtccm.org/scholarships/',
        extraUrl: { label: 'شروط منحة إيراسموس موندوس', url: 'https://www.emtccm.org/scholarship-call/' },
    },
    {
        id: 'mass', cc: ['أوروبا (إيراسموس موندوس)'], name: 'MASS Erasmus Mundus Astrophysics and Space Science', ar: 'ماجستير الفيزياء الفلكية وعلوم الفضاء', country: 'أوروبا',
        levels: ['master'], fields: ['astromet'],
        coverage: ['منحة إيراسموس موندوس: تكاليف المشاركة والتأمين و1400 يورو شهريا'],
        eligibility: ['راجع الصفحة الرسمية'],
        conditions: ['تقديم جديد للتمويل مخطط في 2027'],
        deadline: '', status: 'لا يقبل طلبات حاليا بسبب نقص التمويل',
        url: 'https://www.master-mass.eu/call-for-applications/',
    },
    {
        id: 'emerald', cc: ['بلجيكا', 'أوروبا (إيراسموس موندوس)'], name: 'EMerald Erasmus Mundus in Georesources Engineering', ar: 'ماجستير هندسة الموارد الأرضية', country: 'بلجيكا وأوروبا',
        levels: ['master'], fields: ['geology'],
        coverage: ['منحة إيراسموس موندوس (قيمتها غير مؤكدة في صفحة الأسئلة الشائعة)'],
        eligibility: ['بكالوريوس هندسة مع أساسيات جيولوجيا (3 سنوات أو 180 وحدة) أو هندسة تعدين أو كيميائية أو جيولوجية أو معادن، أو ماجستير جيولوجيا', 'يلزم 22.5 وحدة رياضيات جامعية على الأقل'],
        conditions: ['البرنامج يمنح دبلوم هندسة'],
        deadline: 'المنحة: 28 فبراير 2027. غير الممولين من غير الاتحاد الأوروبي: 30 أبريل 2027',
        url: 'https://www.emerald.uliege.be/faqs/',
    },
    {
        id: 'emabg', cc: ['أوروبا (إيراسموس موندوس)'], name: 'EMABG Animal Biodiversity and Genomics', ar: 'ماجستير التنوع الحيوي الحيواني والجينوميات', country: 'أوروبا',
        levels: ['master'], fields: ['zoology'],
        coverage: ['منح إيراسموس موندوس (راجع صفحة المنح لقيمتها وهيكلها)'],
        eligibility: ['بكالوريوس 180 وحدة على الأقل في علوم الحيوان', 'IELTS أكاديمي 7 (6.5 في المحادثة) أو TOEFL iBT 92 (23 في المحادثة)'],
        conditions: ['الدفعة الثالثة'],
        deadline: 'من 15 سبتمبر 2026 إلى 15 يناير 2027',
        url: 'https://www.emabg.eu/application/admission-requirements/',
        extraUrl: { label: 'صفحة المنح', url: 'https://www.emabg.eu/scholarships/' },
    },
    {
        id: 'planthealth', cc: ['إسبانيا', 'أوروبا (إيراسموس موندوس)'], name: 'PlantHealth Erasmus Mundus Master', ar: 'ماجستير صحة النبات وأنظمة المحاصيل المستدامة', country: 'إسبانيا وأوروبا',
        levels: ['master'], fields: ['botmicro'],
        coverage: ['منح إيراسموس موندوس متاحة (قيمتها غير مذكورة في صفحة الإعلان)'],
        eligibility: ['راجع الصفحة الرسمية'],
        conditions: ['الدفعة 12 (2027-2029)'],
        deadline: 'من 1 أكتوبر 2026 إلى 31 ديسمبر 2026',
        url: 'https://planthealth.upv.es/web/news/first_call_for_applications_master_intake_12_2027_2029/',
    },
];

export function sectionById(id: string) { return SCH_SECTIONS.find(s => s.id === id); }
/* The live list: starts as the built-in list and is replaced by the rows published from the admin panel
   (see schStore.ts). Kept here so the build-time SEO pages can still import this file without browser code. */
let CURRENT: Scholarship[] = SCHOLARSHIPS;
export function setScholarships(list: Scholarship[]) { CURRENT = list; }
export function currentScholarships() { return CURRENT; }
export function forSection(id: SchId) { return CURRENT.filter(s => Array.isArray(s.fields) && s.fields.includes(id)); }
export function openToAll() { return CURRENT.filter(s => s.fields === 'all'); }

export interface CountryNote { country: string; text: string; url: string }
/** Official findings that a country has no scholarship open to Egyptians, so nobody wastes time. */
export const COUNTRY_NOTES: CountryNote[] = [
    { country: 'فنلندا', text: 'لا توجد منح حكومية فنلندية للبكالوريوس أو الماجستير. بعض الجامعات تقدم إعفاءات رسوم خاصة بها، وأي إعلان عن منح حكومية فنلندية ممولة بالكامل مضلل حسب الموقع الرسمي.', url: 'https://www.studyinfinland.fi/news-events/scholarship-facts' },
    { country: 'إيطاليا (Invest Your Talent)', text: 'منحة سفارة إيطاليا في القاهرة (مدتها 9 شهور) لبرامج الهندسة والتكنولوجيا المتقدمة والعمارة والاقتصاد فقط، ولا تشمل العلوم الأساسية. موعد دورة 2026 كان 11 مايو 2026 وقد انتهى.', url: 'https://ambilcairo.esteri.it/it/news/dall_ambasciata/2026/04/invest-your-talent-in-italy-applications-open-deadline-may-11th/' },
    { country: 'النرويج', text: 'الحكومة النرويجية لا تقدم منحا فردية لطلاب الدرجات العلمية. المتاح للطلاب من أي بلد هو منح إيراسموس موندوس المشتركة فقط، وهي موجودة في القائمة أعلاه.', url: 'https://studyinnorway.no/scholarships-degree-students' },
    { country: 'التشيك', text: 'منح الحكومة التشيكية للدول النامية في عام 2027/2028 محصورة في 13 دولة وليست مصر بينها.', url: 'https://profesnirozvoj.msmt.gov.cz/media/wp-content/uploads/2026/08/FAQ_2026-1.pdf' },
    { country: 'بولندا', text: 'برنامج بناخ للماجستير (NAWA) لعام 2026/27 محصور في قائمة دول ليست مصر بينها.', url: 'https://nawa.gov.pl/en/students/foreign-students/the-banach-scholarship-programme/information-for-applicants' },
];

export function countriesOf(list: Scholarship[]): { name: string; n: number }[] {
    const m = new Map<string, number>();
    for (const s of list) for (const c of s.cc) m.set(c, (m.get(c) || 0) + 1);
    return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'ar'));
}
