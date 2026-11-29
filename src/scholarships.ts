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
        id: 'fulbright-ma', name: 'Fulbright Egypt Master\'s Scholarship', ar: 'منحة فولبرايت مصر للماجستير', country: 'الولايات المتحدة',
        levels: ['master'], fields: 'all',
        coverage: ['ممولة بالكامل لمدة تصل إلى سنتين', 'مصروف شهري ورسوم دراسية وتأمين صحي وتذكرة سفر'],
        eligibility: ['مواطن مصري مقيم في مصر', 'في العلوم يلزم تقدير جيد جدا على الأقل', 'اللغة الإنجليزية: TOEFL iBT 80 أو IELTS 6.5 أو ITP 550 أو Duolingo 105 كحد أدنى'],
        conditions: ['التقديم من خلال موقع فولبرايت مصر'],
        deadline: 'نداء العام الدراسي 2028-2029 يفتح في فبراير 2027 (التواريخ الدقيقة غير معلنة في الصفحة)',
        url: 'https://fulbright-egypt.org/program/student/',
    },
    {
        id: 'fulbright-js', name: 'Fulbright Egypt PhD Joint Supervision', ar: 'فولبرايت الإشراف المشترك للدكتوراه', country: 'الولايات المتحدة',
        levels: ['phd'], fields: 'all',
        coverage: ['ممولة بالكامل (راجع صفحة البرنامج لتفاصيل المخصصات)'],
        eligibility: ['طالب مسجل في برنامج دكتوراه في جامعة مصرية', 'وجود مشرف مشارك من جامعة أمريكية'],
        conditions: ['برنامج بحثي لفترة محددة داخل أمريكا ثم العودة لإكمال الدكتوراه في مصر'],
        deadline: '', url: 'https://fulbright-egypt.org/program/js/',
    },
    {
        id: 'gates-cambridge', name: 'Gates Cambridge Scholarship', ar: 'منحة جيتس كامبريدج', country: 'المملكة المتحدة',
        levels: ['phd', 'master'], fields: 'all',
        coverage: ['تغطي التكلفة الكاملة للدراسة في كامبريدج', 'بدل معيشة، وتمويل إضافي اختياري (حضور مؤتمرات، بدل أطفال)'],
        eligibility: ['مواطن من أي دولة خارج المملكة المتحدة', 'الدراسة في جامعة كامبريدج: دكتوراه أو MLitt أو ماجستير سنة واحدة'],
        conditions: ['حوالي 70 منحة سنويا، ثلثاها تقريبا للدكتوراه', 'لا تغطي رسوم المعامل والأجهزة (يتحملها القسم)'],
        deadline: '', url: 'https://www.gatescambridge.org/programme/the-scholarship/',
        extraUrl: { label: 'شروط التقديم', url: 'https://www.gatescambridge.org/apply/eligibility/' },
    },
    {
        id: 'chevening', name: 'Chevening Scholarships', ar: 'منحة شيفنينج', country: 'المملكة المتحدة',
        levels: ['master'], fields: 'all',
        coverage: ['الرسوم الدراسية', 'مصروف شهري', 'تذكرة سفر اقتصادية وبدل وصول ومغادرة وتكلفة التأشيرة'],
        eligibility: ['ماجستير لمدة سنة', 'خبرة عمل سنتان (2800 ساعة)', 'العودة لبلدك سنتين بعد المنحة'],
        conditions: ['صفحة مصر فيها شروط ومواعيد خاصة بالبلد'],
        deadline: '', status: 'باب التقديم لعام 2027-2028 مغلق حاليا',
        url: 'https://www.chevening.org/scholarship/egypt/',
        extraUrl: { label: 'ماذا تغطي المنحة', url: 'https://www.chevening.org/faqs/what-does-a-chevening-scholarship-cover/' },
    },
    {
        id: 'swiss-esks', name: 'Swiss Government Excellence Scholarships', ar: 'المنحة الممتازة للحكومة السويسرية', country: 'سويسرا',
        levels: ['phd', 'research'], fields: 'all',
        coverage: ['2450 فرنك سويسري شهريا', 'دكتوراه حتى 36 شهرا، أو بحث حتى 12 شهرا'],
        eligibility: ['حاصل على درجة الماجستير', 'السن 35 سنة أو أقل', 'مصر ضمن الدول المشاركة'],
        conditions: ['لا توجد منح ماجستير ضمن هذا البرنامج لمصر', 'المواعيد تختلف حسب الدولة (راجع صفحة السفارة)'],
        deadline: '', url: 'https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships',
        extraUrl: { label: 'صفحة السفارة السويسرية في مصر', url: 'https://www.schweiz-aegypten.eda.admin.ch/en/scholarships' },
    },
    {
        id: 'eiffel', name: 'Eiffel Excellence Scholarship', ar: 'منحة إيفل للتميز', country: 'فرنسا',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['منحة حكومية فرنسية (المبالغ في لائحة البرنامج الرسمية)'],
        eligibility: ['ماجستير: السن 29 سنة أو أقل', 'دكتوراه: السن 35 سنة أو أقل'],
        conditions: ['لا يتقدم الطالب بنفسه: الترشيح يتم من المؤسسة الفرنسية التي قبلتك'],
        deadline: 'موعد ترشيح المؤسسات لدورة 2027: 6 يناير 2027',
        url: 'https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program',
        extraUrl: { label: 'لائحة البرنامج 2027 (PDF)', url: 'https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf' },
    },
    {
        id: 'si-global', name: 'Swedish Institute Scholarships for Global Professionals', ar: 'منحة المعهد السويدي للمهنيين', country: 'السويد',
        levels: ['master'], fields: 'all',
        coverage: ['ممولة بالكامل: الرسوم الدراسية كاملة', '12000 كرونة سويدية شهريا', '15000 كرونة سويدية للسفر'],
        eligibility: ['مصر ضمن الدول المؤهلة', 'ماجستير في تخصصات منها العلوم والتقنية (STEM)', '3000 ساعة عمل قبل فبراير 2027'],
        conditions: ['خطوتان: التقديم على الجامعة أولا ثم بوابة المعهد السويدي'],
        deadline: 'التقديم للجامعة: 16 أكتوبر 2026 إلى 15 يناير 2027. بوابة المعهد: 8 إلى 24 فبراير 2027 (14:59 بتوقيت وسط أوروبا). النتائج 22 أبريل 2027',
        url: 'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
    },
    {
        id: 'stipendium-hungaricum', name: 'Stipendium Hungaricum', ar: 'المنحة المجرية', country: 'المجر',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['دراسة بدون رسوم', 'ماجستير: 43700 فورنت شهريا', 'سكن مجاني أو 40000 فورنت شهريا، وتأمين صحي'],
        eligibility: ['مصر ضمن الدول المرسلة في نداء 2026/27'],
        conditions: ['نداء 2027/28 لم يتم التأكد منه بعد (غير موثق)', 'الدكتوراه لها نداء منفصل'],
        deadline: '', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf',
        extraUrl: { label: 'نداء الدكتوراه 2026/27 (PDF)', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/PhD_Call_for_Applications_2026_27.pdf' },
    },
    {
        id: 'turkiye', name: 'Turkiye Scholarships (YTB)', ar: 'منحة تركيا', country: 'تركيا',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['توزيع على جامعة وقسم', 'الرسوم الدراسية وسكن وتأمين صحي', 'سنة لغة تركية وتذكرة سفر مرة عند البدء ومرة عند التخرج', 'مصروف شهري: ماجستير 9500 ليرة، دكتوراه 13000 ليرة (المبالغ حسب الصفحة)'],
        eligibility: ['شروط التقدير واللغة تختلف حسب البرنامج (راجع الصفحة الرسمية)'],
        conditions: ['التقديم عبر نظام TBBS'],
        deadline: 'فترة التقديم السنوية: من 10 يناير إلى 20 فبراير (حسب الصفحة)',
        url: 'https://www.turkiyeburslari.gov.tr/fulltimeprograms',
    },
    {
        id: 'ictp-pgd', name: 'ICTP Postgraduate Diploma Programme', ar: 'دبلوم الدراسات العليا في ICTP', country: 'إيطاليا (تريستا)',
        levels: ['diploma'], fields: ['physics', 'math', 'astromet'],
        coverage: ['دراسة بدون رسوم', 'حوالي 10 منح لكل تخصص تغطي السفر والمعيشة'],
        eligibility: ['ماجستير أو ما يعادله، أو بكالوريوس متميز جدا', 'السن عادة أقل من 28 سنة'],
        conditions: ['سنة واحدة', 'التخصصات: الطاقات العالية والكونيات، المادة المكثفة، فيزياء نظام الأرض، الرياضيات، علوم الحياة الكمية'],
        deadline: '28 فبراير 2027', url: 'https://www.ictp.it/opportunity/ictp-postgraduate-diploma-programme',
        extraUrl: { label: 'إعلان نداء التقديم', url: 'https://www.ictp.it/news/2026/11/call-applications-postgraduate-diploma-programme' },
    },
    {
        id: 'psi', name: 'Perimeter Scholars International', ar: 'برنامج بيريميتر الدولي', country: 'كندا',
        levels: ['master'], fields: ['physics'],
        coverage: ['ماجستير علوم في الفيزياء من جامعة واترلو', 'منح كاملة: رسوم وسكن ووجبات ومصروف وتأمين وسفر'],
        eligibility: ['درجة الفيزياء ليست شرطا صارما حسب الأسئلة الشائعة'],
        conditions: ['المنح لعدد يصل إلى كل المقبولين'],
        deadline: '24 يناير 2027', url: 'https://perimeterinstitute.ca/training/masters-program/psi-financial-support',
    },
    {
        id: 'nucphys', name: 'Erasmus Mundus Master in Nuclear Physics', ar: 'ماجستير إيراسموس موندوس في الفيزياء النووية', country: 'إسبانيا وفرنسا',
        levels: ['master'], fields: ['physics'],
        coverage: ['برنامج سنتان (120 وحدة)', 'تكلفة المشاركة 18000 يورو للبرنامج كله، ومبلغ المنح غير مذكور في الصفحة (راجع الصفحة الرسمية)'],
        eligibility: ['راجع شروط القبول في صفحة التقديم'],
        conditions: ['الدفعة 2027-2029 هي الحادية عشرة'],
        deadline: 'حسب الأسئلة الشائعة: يفتح النداء في خريف 2026 ويغلق في نهاية العام',
        url: 'https://emm-nucphys.eu/en/application-admission/application-procedure',
        extraUrl: { label: 'الرسوم والتمويل', url: 'https://www.emm-nucphys.eu/en/application-admission/fees-funding' },
    },
    {
        id: 'intermaths', name: 'InterMaths Erasmus Mundus Joint Master', ar: 'ماجستير إنترماثس إيراسموس موندوس', country: 'إيطاليا وأوروبا',
        levels: ['master'], fields: ['math'],
        coverage: ['18 منحة كاملة', '1400 يورو شهريا', 'قيمة المساهمة 33600 يورو'],
        eligibility: ['بكالوريوس في الرياضيات أو الرياضيات التطبيقية أو الفيزياء أو الهندسة أو ما يشبهها بخلفية رياضية قوية', 'طلب واحد يشمل ثلاثة برامج ماجستير'],
        conditions: ['من حصل سابقا على منحة إيراسموس موندوس للماجستير لا يتقدم لمنحة ثانية'],
        deadline: '17 فبراير 2027 الساعة 1 ظهرا بتوقيت وسط أوروبا',
        url: 'https://www.intermaths.eu/erasmus-mundus/apply',
    },
    {
        id: 'mathsdisc', name: 'MATHS-DISC Erasmus Mundus Joint Master', ar: 'ماجستير ماثس ديسك إيراسموس موندوس', country: 'أوروبا',
        levels: ['master'], fields: ['math'],
        coverage: ['حوالي 15 منحة إيراسموس موندوس و4 منح للمناطق المستهدفة سنويا', '1400 يورو شهريا لمدة 24 شهرا', 'بدون رسوم وتأمين شامل'],
        eligibility: ['بكالوريوس 180 وحدة على الأقل في الرياضيات أو مجال قريب (فيزياء، هندسة، حاسب، اقتصاد، إحصاء) بخلفية رياضية قوية'],
        conditions: ['المنح حسب ترتيب القبول مع مراعاة التوزيع الجغرافي والنوع'],
        deadline: 'يفتح 16 ديسمبر 2026 ويغلق 26 فبراير 2027 الساعة 17:00 بتوقيت وسط أوروبا',
        url: 'https://www.mathsdisc.eu/study-programme/scholarships-maths-master-degree/',
        extraUrl: { label: 'طريقة التقديم', url: 'https://www.mathsdisc.eu/admission/how-to-apply/' },
    },
    {
        id: 'aims', name: 'AIMS Structured Master\'s in Mathematical Sciences', ar: 'ماجستير AIMS في العلوم الرياضية', country: 'أفريقيا (مراكز AIMS)',
        levels: ['master'], fields: ['math'],
        coverage: ['منح كاملة للطلاب الأفارقة: سفر وسكن ومصروف، بدون رسوم دراسية'],
        eligibility: ['درجة 4 سنوات في الرياضيات أو علوم بمحتوى رياضي كبير', 'أهلية المصريين بالتحديد غير موثقة، راجع الصفحة'],
        conditions: ['دفعة أغسطس: التقديم حتى 31 مارس. دفعة يناير: حتى 31 أكتوبر. التقديم يفتح 1 ديسمبر'],
        deadline: '', url: 'https://aims.ac.za/faqs/',
    },
    {
        id: 'tccm', name: 'TCCM Erasmus Mundus Master', ar: 'ماجستير الكيمياء النظرية والحسابية', country: 'أوروبا',
        levels: ['master'], fields: ['chemistry', 'physics'],
        coverage: ['15 منحة ممولة بالكامل سنويا', 'رسوم التسجيل والتأمين الصحي وبدل معيشة 1400 يورو شهريا'],
        eligibility: ['بكالوريوس أو طالب سنة أخيرة في الكيمياء أو الفيزياء أو علم المواد', 'التخصصات الأخرى مقبولة مع مقررات تعويضية', 'شهادة لغة: IELTS 6.5 أو ما يعادله، ويعفى من درس بالإنجليزية'],
        conditions: ['من حصل سابقا على منحة إيراسموس موندوس للماجستير غير مؤهل'],
        deadline: 'فترة التقديم من نوفمبر إلى فبراير (التاريخ الدقيق للإغلاق غير مذكور في الصفحة)',
        url: 'https://www.emtccm.org/scholarships/',
        extraUrl: { label: 'شروط منحة إيراسموس موندوس', url: 'https://www.emtccm.org/scholarship-call/' },
    },
    {
        id: 'mass', name: 'MASS Erasmus Mundus Astrophysics and Space Science', ar: 'ماجستير الفيزياء الفلكية وعلوم الفضاء', country: 'أوروبا',
        levels: ['master'], fields: ['astromet'],
        coverage: ['منحة إيراسموس موندوس: تكاليف المشاركة والتأمين و1400 يورو شهريا'],
        eligibility: ['راجع الصفحة الرسمية'],
        conditions: ['تقديم جديد للتمويل مخطط في 2027'],
        deadline: '', status: 'لا يقبل طلبات حاليا بسبب نقص التمويل',
        url: 'https://www.master-mass.eu/call-for-applications/',
    },
    {
        id: 'emerald', name: 'EMerald Erasmus Mundus in Georesources Engineering', ar: 'ماجستير هندسة الموارد الأرضية', country: 'بلجيكا وأوروبا',
        levels: ['master'], fields: ['geology'],
        coverage: ['منحة إيراسموس موندوس (قيمتها غير مؤكدة في صفحة الأسئلة الشائعة)'],
        eligibility: ['بكالوريوس هندسة مع أساسيات جيولوجيا (3 سنوات أو 180 وحدة) أو هندسة تعدين أو كيميائية أو جيولوجية أو معادن، أو ماجستير جيولوجيا', 'يلزم 22.5 وحدة رياضيات جامعية على الأقل'],
        conditions: ['البرنامج يمنح دبلوم هندسة'],
        deadline: 'المنحة: 28 فبراير 2027. غير الممولين من غير الاتحاد الأوروبي: 30 أبريل 2027',
        url: 'https://www.emerald.uliege.be/faqs/',
    },
    {
        id: 'emabg', name: 'EMABG Animal Biodiversity and Genomics', ar: 'ماجستير التنوع الحيوي الحيواني والجينوميات', country: 'أوروبا',
        levels: ['master'], fields: ['zoology'],
        coverage: ['منح إيراسموس موندوس (راجع صفحة المنح لقيمتها وهيكلها)'],
        eligibility: ['بكالوريوس 180 وحدة على الأقل في علوم الحيوان', 'IELTS أكاديمي 7 (6.5 في المحادثة) أو TOEFL iBT 92 (23 في المحادثة)'],
        conditions: ['الدفعة الثالثة'],
        deadline: 'من 15 سبتمبر 2026 إلى 15 يناير 2027',
        url: 'https://www.emabg.eu/application/admission-requirements/',
        extraUrl: { label: 'صفحة المنح', url: 'https://www.emabg.eu/scholarships/' },
    },
    {
        id: 'planthealth', name: 'PlantHealth Erasmus Mundus Master', ar: 'ماجستير صحة النبات وأنظمة المحاصيل المستدامة', country: 'إسبانيا وأوروبا',
        levels: ['master'], fields: ['botmicro'],
        coverage: ['منح إيراسموس موندوس متاحة (قيمتها غير مذكورة في صفحة الإعلان)'],
        eligibility: ['راجع الصفحة الرسمية'],
        conditions: ['الدفعة 12 (2027-2029)'],
        deadline: 'من 1 أكتوبر 2026 إلى 31 ديسمبر 2026',
        url: 'https://planthealth.upv.es/web/news/first_call_for_applications_master_intake_12_2027_2029/',
    },
];

export function sectionById(id: string) { return SCH_SECTIONS.find(s => s.id === id); }
export function forSection(id: SchId) { return SCHOLARSHIPS.filter(s => Array.isArray(s.fields) && s.fields.includes(id)); }
export function openToAll() { return SCHOLARSHIPS.filter(s => s.fields === 'all'); }
