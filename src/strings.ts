/* Every user-facing string in one place, in both languages.
   Keys are grouped by area. Arabic is written as Arabic, not translated word for word:
   scientific terms use the standard Arabic term with the English in brackets where a
   student would search for it. Official names (faculties, departments, programmes,
   courses) never come from here; they stay as they are in both languages. */
import type { Lang } from './i18n';

type Row = Record<Lang, string>;
/* نصوص الشاشات الكبيرة بتوصل مع الشاشة نفسها (ملفات strings_*.ts) وبتتسجل هنا عند تحميلها. */
export function registerStrings(more: Record<string, Row>) { Object.assign(STRINGS, more); }

/* البحث العكسي: نص إنجليزي معروف → النص العربي المقابل. بيستخدمه عرض رسالة الخطأ
   عشان الرسالة اللي اتولدت والإنجليزي هو لغة الواجهة تفضل مفهومة بعد تبديل اللغة. */
export function arFor(en: string): string | undefined {
    const want = en.trim();
    for (const k of Object.keys(STRINGS)) {
        const r = STRINGS[k];
        if (r && r.en === want && r.ar) return r.ar;
    }
    return undefined;
}

export const STRINGS: Record<string, Row> = {
'deck.close': { en: 'Close message', ar: 'إغلاق الرسالة' },

    /* ---------- navigation and header ---------- */

    /* ---------- «يومي» — the student's day card on the home page ---------- */
    'day.kicker': { en: 'Your day', ar: 'يومك' },
    'day.title': { en: 'My day', ar: 'يومي' },
    'day.today_lectures': { en: "Today's lectures", ar: 'محاضرات النهاردة' },
    'day.no_lectures': { en: 'No lectures today.', ar: 'مفيش محاضرات النهاردة.' },
    'day.next_exam': { en: 'Next exam', ar: 'أقرب امتحان' },
    'day.days_left': { en: '{n} days left', ar: 'فاضل {n} يوم' },
    'day.day_left': { en: '{n} day left', ar: 'فاضل {n} يوم' },
    'day.exam_today': { en: 'Today', ar: 'النهاردة' },
    'day.year_status': { en: 'Year status', ar: 'حالتك الدراسية' },
    'day.open_schedule': { en: 'Open my schedule', ar: 'افتح جدولي' },
    'nav.home': { en: 'Home', ar: 'الرئيسية' },
    'nav.academic': { en: 'Academic', ar: 'الدراسة' },
    'nav.tools': { en: 'Tools', ar: 'الأدوات' },
    'nav.research': { en: 'Research', ar: 'البحث العلمي' },
    'nav.scholarships': { en: 'Scholarships', ar: 'المنح' },
    'nav.experiences': { en: 'Experiences', ar: 'التجارب' },
    'nav.opportunities': { en: 'Opportunities', ar: 'الفرص' },
    'nav.news': { en: 'News', ar: 'الأخبار' },
    'nav.community': { en: 'Community', ar: 'المجتمع' },
    'nav.activities': { en: 'Activities', ar: 'الأنشطة' },
    'nav.alumni': { en: 'Alumni', ar: 'الخريجين' },
    'nav.about': { en: 'About', ar: 'عن المنصة' },
    'nav.faq': { en: 'FAQ', ar: 'الأسئلة الشائعة' },
    'nav.contact': { en: 'Contact Us', ar: 'تواصل معنا' },
    'nav.report': { en: 'Report an Issue', ar: 'أبلغ عن مشكلة' },
    'nav.suggestions': { en: 'Suggestions', ar: 'المقترحات' },

    'header.brand_sub': { en: 'The Student Platform for the Faculties of Science', ar: 'منصة طلاب كليات العلوم' },
    'header.search': { en: 'Search everything', ar: 'ابحث في كل المنصة' },
    'header.menu': { en: 'Menu', ar: 'القائمة' },
    'header.assistant': { en: 'AZU Science smart assistant', ar: 'مساعد AZU Science الذكي' },
    'header.main_nav': { en: 'Main', ar: 'التنقل الرئيسي' },
    'nav.group.study': { en: 'STUDY', ar: 'الدراسة' },
    'nav.group.community': { en: 'COMMUNITY', ar: 'المجتمع' },
    'nav.group.about': { en: 'ABOUT', ar: 'عن المنصة' },
    'header.close_menu': { en: 'Close menu', ar: 'إغلاق القائمة' },
    'header.account': { en: 'My account', ar: 'حسابي' },
    'header.signin': { en: 'Sign in', ar: 'تسجيل الدخول' },

    'search.placeholder': { en: 'Search for a course, department or program…', ar: 'ابحث عن مقرر أو قسم أو برنامج…' },
    'search.empty': { en: 'No matching results.', ar: 'لا توجد نتائج مطابقة.' },
    'search.close': { en: 'Close search', ar: 'إغلاق البحث' },

    /* ---------- colour mode and language ---------- */
    'theme.group': { en: 'Colour mode', ar: 'وضع الألوان' },
    'theme.old': { en: 'Light', ar: 'فاتح' },
    'theme.mid': { en: 'Mid', ar: 'متوسط' },
    'theme.new': { en: 'Dark', ar: 'داكن' },

    /* ---------- footer ---------- */
    'footer.quick': { en: 'Quick Links', ar: 'روابط سريعة' },
    'footer.support': { en: 'Support', ar: 'الدعم' },
    'footer.follow': { en: 'Follow Us', ar: 'تابعنا' },
    'footer.soon': { en: 'Soon', ar: 'قريبًا' },
    'footer.line': { en: 'Together for a brighter scientific future.', ar: 'معًا من أجل مستقبل علمي أكثر إشراقًا.' },
    'footer.motto': { en: 'Science Creates Possibilities — AZU Science', ar: 'العلم يصنع الإمكانيات — AZU Science' },

    /* ---------- home ---------- */
    'home.eyebrow': { en: 'AL-AZHAR UNIVERSITY', ar: 'جامعة الأزهر' },
    'home.sub': { en: 'The Student Platform for the Faculties of Science', ar: 'منصة طلاب كليات العلوم' },
    'home.text': { en: 'Everything you need for your studies, research, opportunities and student life, in one place.', ar: 'كل ما تحتاجه في الدراسة والبحث العلمي والفرص والحياة الجامعية، في مكان واحد.' },
    'home.explore': { en: 'Explore Platform', ar: 'استكشف المنصة' },
    'home.login': { en: 'Student Login', ar: 'دخول الطالب' },
    'home.scroll': { en: 'Scroll Down', ar: 'انزل للأسفل' },
    'home.explore_title': { en: 'What are you looking for?', ar: 'ما الذي تبحث عنه؟' },
    'home.explore_lead': { en: 'Access everything you need with just one click.', ar: 'كل ما تحتاجه بضغطة واحدة.' },
    'home.words': { en: 'STUDY · RESEARCH · GROW · BELONG', ar: 'ادرس · ابحث · تعلَّم · انتمِ' },
    'home.stat.faculties': { en: 'Faculties', ar: 'كليات' },
    'home.stat.departments': { en: 'Departments', ar: 'أقسام' },
    'home.stat.scholarships': { en: 'Verified Scholarships', ar: 'منحة موثقة' },
    'home.stat.programs': { en: 'Special programmes', ar: 'برامج مميزة' },
    'home.stat.students': { en: 'Students', ar: 'طلاب' },
    'home.stat.alumni': { en: 'Alumni', ar: 'الخريجون' },
    'home.news_kicker': { en: 'LATEST UPDATES', ar: 'آخر التحديثات' },
    'home.news_title': { en: 'News & Announcements', ar: 'الأخبار والإعلانات' },
    'home.news_lead': { en: 'Stay informed with the latest news from the faculty and our team.', ar: 'تابع آخر أخبار الكلية والفريق.' },
    'home.read_more': { en: 'Read More', ar: 'اقرأ المزيد' },
    'home.news_photo': { en: 'News image, coming soon', ar: 'صورة الخبر، قريبًا' },
    'home.about_kicker': { en: 'ABOUT US', ar: 'عن المنصة' },
    'home.about_title': { en: 'Built by Students. For Students.', ar: 'بناها الطلاب… للطلاب.' },
    'home.about_text': { en: 'AZU Science is a student-driven platform created to make academic life at the Faculties of Science easier, more connected, and more accessible.', ar: 'AZU Science منصة بناها الطلاب لتجعل الحياة الدراسية في كليات العلوم أسهل وأكثر ترابطًا وأقرب للجميع.' },
    'home.about_cta': { en: 'Meet the Team', ar: 'تعرَّف على الفريق' },

    /* ---------- welcome and the academic-details gate ---------- */
    'gate.welcome_kicker': { en: 'AZU SCIENCE', ar: 'AZU SCIENCE' },
    'gate.welcome_title': { en: 'Welcome to AZU Science', ar: 'أهلًا بك في AZU Science' },
    'gate.welcome_text': { en: 'A student platform for the Faculties of Science at Al-Azhar University. Sign in or create an account with your email to open the content for your faculty, department and year.', ar: 'منصة لطلاب كليات العلوم بجامعة الأزهر. سجّل الدخول أو أنشئ حسابًا بإيميلك لتفتح محتوى كليتك وقسمك وسنتك.' },
    'gate.complete_kicker': { en: 'COMPLETE YOUR DATA', ar: 'أكمل بياناتك' },
    'gate.complete_title': { en: 'Complete your academic details', ar: 'أكمل بياناتك الدراسية' },
    'gate.complete_note': { en: 'Platform content is shown according to your faculty, department and year. Choose your details to continue.', ar: 'يُعرض محتوى المنصة حسب كليتك وقسمك وسنتك. اختر بياناتك للمتابعة.' },
    'gate.save_continue': { en: 'Save and continue', ar: 'حفظ ومتابعة' },
    'gate.one_moment': { en: 'One moment…', ar: 'لحظة…' },
    'gate.signout': { en: 'Sign out', ar: 'تسجيل الخروج' },
    'gate.field.faculty': { en: 'Faculty', ar: 'الكلية' },
    'gate.field.type': { en: 'Type', ar: 'النوع' },
    'gate.field.department': { en: 'Department', ar: 'القسم' },
    'gate.field.programme': { en: 'Programme', ar: 'البرنامج' },
    'gate.field.year': { en: 'Academic year', ar: 'السنة الدراسية' },
    'gate.field.track': { en: 'Track', ar: 'الشعبة' },
    'gate.field.grad_year': { en: 'Graduation year', ar: 'سنة التخرج' },
    'gate.field.grad_track': { en: 'The track you graduated from', ar: 'الشعبة اللي اتخرجت منها' },
    'gate.choose': { en: 'Choose…', ar: 'اختر…' },
    'gate.choose_faculty_first': { en: 'Choose the faculty first', ar: 'اختر الكلية أولًا' },
    'gate.core_department': { en: 'Core department', ar: 'قسم أساسي' },
    'gate.special_programme': { en: 'Special programme', ar: 'برنامج مميز' },
    'gate.err.faculty': { en: 'Choose the faculty.', ar: 'اختر الكلية.' },
    'gate.err.year': { en: 'Choose the academic year.', ar: 'اختر السنة الدراسية.' },
    'gate.err.dept': { en: 'Choose the department or programme.', ar: 'اختر القسم أو البرنامج.' },
    'gate.err.track': { en: 'Choose your track.', ar: 'اختر شعبتك.' },

    /* ---------- sign in and sign up ---------- */

    /* ---------- common ---------- */
};

/* ---------- academic tree ---------- */
Object.assign(STRINGS, {
    'crumb.home': { en: 'Home', ar: 'الرئيسية' },
    'acad.kicker': { en: 'ACADEMIC', ar: 'الدراسة' },
    'acad.title': { en: 'Choose your faculty', ar: 'اختر كليتك' },
    'acad.lead': { en: 'The platform covers the four Faculties of Science at Al-Azhar University. Pick yours and start.', ar: 'المنصة تغطي كليات العلوم الأربع بجامعة الأزهر. اختر كليتك وابدأ.' },
    'acad.choose_type': { en: 'Choose the type of study you are looking for.', ar: 'اختر نوع الدراسة التي تريدها.' },
    'acad.core_depts': { en: 'Core departments', ar: 'الأقسام الأساسية' },
    'acad.core_depts_text': { en: 'The main scientific departments of the faculty.', ar: 'الأقسام العلمية الأساسية في الكلية.' },
    'acad.special_depts': { en: 'Special programmes', ar: 'البرامج المميزة' },
});
Object.assign(STRINGS, {
    'acad.special_count': { en: '{n} credit-hour programs taught in English.', ar: '{n} برامج بالساعات المعتمدة تُدرَّس بالإنجليزية.' },
    'acad.coming_soon': { en: 'Coming soon.', ar: 'قريبًا.' },
    'acad.basic_kicker': { en: 'BASIC DEPARTMENTS', ar: 'الأقسام الأساسية' },
    'acad.choose_dept': { en: 'Choose your department to reach the years and specializations.', ar: 'اختر قسمك للوصول إلى السنوات والشعب.' },
    'acad.provisional': { en: 'Provisional structure', ar: 'هيكل مبدئي' },
    'acad.closed_kicker': { en: 'TEMPORARILY CLOSED', ar: 'مغلق مؤقتًا' },
    'acad.closed_title': { en: 'Department temporarily unavailable', ar: 'القسم غير متاح مؤقتًا' },
});
Object.assign(STRINGS, {
    'acad.special_kicker': { en: 'SPECIAL PROGRAMMES', ar: 'البرامج المميزة' },
    'acad.special_program': { en: 'SPECIAL PROGRAMME', ar: 'برنامج مميز' },
    'acad.choose_year': { en: 'Choose the academic year.', ar: 'اختر السنة الدراسية.' },
    'acad.available': { en: 'Available', ar: 'متاح' },
    'acad.soon_tag': { en: 'Soon', ar: 'قريبًا' },
    'acad.items_one': { en: '1 item', ar: 'عنصر واحد' },
    'acad.items_n': { en: '{n} items', ar: '{n} عناصر' },
    'acad.back_categories': { en: 'Back to categories', ar: 'رجوع للفئات' },
    'files.size_bytes': { en: '{n} bytes', ar: '{n} بايت' },
    'files.size_kb': { en: '{n} KB', ar: '{n} ك.ب' },
    'files.size_mb': { en: '{n} MB', ar: '{n} م.ب' },
    'acad.study_language': { en: 'Study language', ar: 'لغة الدراسة' },
    'acad.credit_hours': { en: 'Credit hours', ar: 'الساعات المعتمدة' },
    'acad.degree': { en: 'Degree', ar: 'الدرجة' },
    'acad.duration': { en: 'Duration', ar: 'المدة' },
});
Object.assign(STRINGS, {
    'acad.why': { en: 'Why choose this program?', ar: 'لماذا هذا البرنامج؟' },
    'acad.gains': { en: 'What you gain', ar: 'ما ستكسبه' },
    'acad.all_special': { en: 'All special programmes', ar: 'كل البرامج المميزة' },
    'acad.compare_kicker': { en: 'COMPARE', ar: 'قارن' },
    'acad.official': { en: 'Faculty', ar: 'الكلية' },
});
Object.assign(STRINGS, {
    'acad.program_label': { en: 'Program: ', ar: 'برنامج: ' },
    'acad.dept_label': { en: 'Department: ', ar: 'قسم: ' },
    'acad.year_term': { en: 'YEAR {n}', ar: 'السنة {n}' },
    'acad.term': { en: 'TERM {n}', ar: 'الترم {n}' },
    'acad.track_label': { en: 'Track: ', ar: 'الشعبة: ' },
});
Object.assign(STRINGS, { 'nav.main': { en: 'Main', ar: 'التنقل الرئيسي' } });
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
    'home.explore_kicker': { en: 'EXPLORE', ar: 'استكشف' },
    'home.explore_title': { en: 'What are you looking for?', ar: 'بتدوّر على إيه؟' },
    'home.explore_lead': { en: 'Access everything you need with just one click.', ar: 'كل اللي تحتاجه بضغطة واحدة.' },
    'home.words': { en: 'STUDY · RESEARCH · GROW · BELONG', ar: 'ادرس · ابحث · انمُ · انتمِ' },
    'home.news_kicker': { en: 'LATEST UPDATES', ar: 'آخر المستجدات' },
    'home.news_title': { en: 'News & Announcements', ar: 'الأخبار والإعلانات' },
    'home.news_lead': { en: 'Stay informed with the latest news from the faculty and our team.', ar: 'تابع آخر أخبار الكلية والفريق أولًا بأول.' },
    'home.view_all': { en: 'View All News', ar: 'كل الأخبار' },
    'home.read_more': { en: 'Read More', ar: 'اقرأ المزيد' },
    'home.about_kicker': { en: 'ABOUT US', ar: 'من إحنا' },
    'home.about_title': { en: 'Built by Students. For Students.', ar: 'عمل طلاب… لطلاب.' },
    'home.about_text': { en: 'AZU Science is a student-driven platform created to make academic life at the Faculties of Science easier and more connected.', ar: 'AZU Science منصة من الطلاب، هدفها تخلي الحياة الدراسية في كليات العلوم أسهل وأكثر ترابطًا.' },
    'home.about_cta': { en: 'Meet the Team', ar: 'تعرّف على الفريق' },
    'home.quote_hero': { en: 'Science today, a brighter tomorrow.', ar: 'العلم النهارده… وغدًا أفضل.' },
    'home.quote_about': { en: 'Knowledge builds nations.', ar: 'بالعلم تُبنى الأمم.' },
    'footer.tag': { en: 'The Student Platform for the Faculties of Science, Al-Azhar University', ar: 'منصة طلاب كليات العلوم، جامعة الأزهر' },
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
    'year.1': { en: 'First year', ar: 'السنة الأولى' },
    'year.2': { en: 'Second year', ar: 'السنة الثانية' },
    'year.3': { en: 'Third year', ar: 'السنة الثالثة' },
    'year.4': { en: 'Fourth year', ar: 'السنة الرابعة' },
    'term.1': { en: 'First term', ar: 'الترم الأول' },
    'term.2': { en: 'Second term', ar: 'الترم الثاني' },
    'city.cairo': { en: 'Cairo', ar: 'القاهرة' },
    'city.assiut': { en: 'Assiut', ar: 'أسيوط' },
});
Object.assign(STRINGS, {
    'acad.special_lead': { en: 'Credit-hour programs taught in English. Program details are coming soon.', ar: 'برامج بالساعات المعتمدة تُدرَّس بالإنجليزية. تفاصيل البرامج قريبًا.' },
    'acad.study_lang': { en: 'Study language: {v}', ar: 'لغة الدراسة: {v}' },
});
Object.assign(STRINGS, {
    'nav.tools': { en: 'Tools', ar: 'الأدوات' },
    'nav.about': { en: 'About', ar: 'عن المنصة' },
    'nav.faq': { en: 'FAQ', ar: 'الأسئلة الشائعة' },
    'nav.calc': { en: 'Academic Calculator', ar: 'الحاسبة الأكاديمية' },
    'nav.software': { en: 'Scientific Software Hub', ar: 'مركز البرامج العلمية' },
    'nav.software_hub': { en: 'Software Hub', ar: 'مركز البرامج' },
    'nav.telegram': { en: 'Telegram bot', ar: 'بوت تيليجرام' },
    'nav.batch': { en: 'Batch community', ar: 'جروب الدفعة' },
});
Object.assign(STRINGS, { 'acad.choose_track': { en: 'Choose your track.', ar: 'اختر شعبتك.' } });
Object.assign(STRINGS, {
    "acad.cairo_note": { en: "Tracks and departments here follow this faculty's bylaws. The courses inside each track currently come from the Faculty of Science (Boys, Cairo).", ar: 'الشعب والأقسام هنا تتبع لائحة هذه الكلية. المقررات داخل كل شعبة مأخوذة حاليًا من كلية العلوم بنين القاهرة.' },
});
Object.assign(STRINGS, {
    'tools.kicker': { en: 'STUDENT TOOLS', ar: 'أدوات الطالب' },
    'tools.title': { en: 'Student tools', ar: 'أدوات الطالب' },
    'tools.lead': { en: 'Smart services that support your studies.', ar: 'خدمات ذكية بتدعم دراستك.' },
    'tools.soon1': { en: 'Unified university calendar', ar: 'التقويم الجامعي الموحد' },
    'tools.soon2': { en: 'Science problem bank', ar: 'بنك مسائل العلوم' },
});
Object.assign(STRINGS, {
    /* ---------- presentation builder (Tools) ---------- */
});
Object.assign(STRINGS, {
    'about.kicker': { en: 'ABOUT US', ar: 'عن المنصة' },
    'about.title': { en: 'Built by Students. For Students.', ar: 'عمل طلاب… لطلاب.' },
    'about.intro': { en: 'AZU Science is a student platform built to make academic life easier in the Faculties of Science at Al-Azhar University.', ar: 'AZU Science منصة طلابية هدفها تخلي الحياة الدراسية أسهل في كليات العلوم بجامعة الأزهر.' },
    'about.founder': { en: 'Founder of the platform', ar: 'مؤسس المنصة' },
    /* اسم المؤسس ونبذته: كانوا عربي ثابت في الصفحة، فكانوا بيظهروا عربي في الواجهة الإنجليزية. */
    'about.founder_name': { en: 'Mostafa Mahmoud', ar: 'مصطفى محمود' },
    'about.blurb': { en: 'From the heart of the Faculty of Science at Al-Azhar University, the idea for this platform came from one of its own students, who believed his classmates deserve content closer to them and easier to reach. He took on building it and gathering what a student needs in one place, so it stays a purely student initiative: from the students, and for them.', ar: 'من قلب كليات العلوم بجامعة الأزهر خرجت فكرة هذه المنصة على يد طالب من طلابها آمن بأن زملاءه يستحقون محتوى أقرب إليهم وأسهل وصولًا، فحمل على عاتقه بناءها وجمع ما يحتاجه الطالب في مكان واحد، لتبقى مبادرة طلابية خالصة: من الطلاب، وإليهم.' },
    'about.fb': { en: 'Facebook', ar: 'فيسبوك' },
    'about.wa': { en: 'WhatsApp', ar: 'واتساب' },
    'about.photo_alt': { en: 'Mustafa Mahmoud, founder of AZU Science', ar: 'مصطفى محمود، مؤسس AZU Science' },
    'p404.title': { en: 'Page Not Found', ar: 'الصفحة غير موجودة' },
    'p404.text': { en: 'Page not found.', ar: 'الصفحة غير موجودة.' },
    'p404.back': { en: 'Back to home', ar: 'رجوع للرئيسية' },
    'community.title': { en: 'Community', ar: 'المجتمع' },
});
Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'msg.email': { en: 'Email:', ar: 'البريد:' },
    'msg.wa': { en: 'WhatsApp:', ar: 'واتساب:' },
    'msg.fb': { en: 'Facebook:', ar: 'فيسبوك:' },
    'msg.name': { en: 'Name', ar: 'الاسم' },
    'msg.from': { en: 'Your email (optional)', ar: 'بريدك (اختياري)' },
    'msg.problem': { en: 'Describe the problem', ar: 'اوصف المشكلة' },
    'msg.body': { en: 'Your message', ar: 'رسالتك' },
    'msg.sent': { en: 'Your message was sent. Thank you.', ar: 'رسالتك اتبعتت. شكرا لك.' },
    'msg.failed': { en: 'We could not send your message just now. Your text is still here, so you can try again in a moment.', ar: 'مقدرناش نبعت رسالتك دلوقتي. نصك لسه موجود، جرب تاني بعد لحظة.' },
    'msg.signin': { en: 'Sign in to send a message from this page.', ar: 'سجل الدخول عشان تبعت رسالة من الصفحة دي.' },
    'msg.alt': { en: ' You can also use the contact details above.', ar: ' وتقدر كمان تستخدم بيانات التواصل اللي فوق.' },
});

Object.assign(STRINGS, {
    'msg.k_contact': { en: 'CONTACT US', ar: 'تواصل معنا' },
    'msg.k_report': { en: 'REPORT AN ISSUE', ar: 'أبلغ عن مشكلة' },
    'msg.t_contact': { en: 'Contact us', ar: 'تواصل معنا' },
    'msg.t_report': { en: 'Report a problem', ar: 'أبلغ عن مشكلة' },
    'msg.send_short': { en: 'Send', ar: 'ابعت' },
});

Object.assign(STRINGS, {


});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'sr.h': { en: 'Study race', ar: 'سباق المذاكرة' },
    'sr.guest': { en: 'The race is for registered platform members only.', ar: 'السباق لأعضاء المنصة المسجلين بس.' },
    'sr.guest_b': { en: 'to take part. The timer above works for you without an account.', ar: 'عشان تشارك. المؤقت اللي فوق بيشتغل معاك من غير حساب.' },
    'sr.signin': { en: 'Sign in', ar: 'سجل الدخول' },
    'sr.terms': { en: 'The minutes the timer counts in completed study rounds are added to your account and ranked against other members. Taking part is optional, and nothing is sent to the server before you join. You can leave at any time with the leave button, which deletes your name and minutes from the board. The board is shown to registered members only, not to visitors or search engines.', ar: 'الدقايق اللي المؤقت بيعدها في جولات المذاكرة اللي خلصت بتتضاف على حسابك وبتترتب مع باقي الأعضاء. المشاركة اختيارية، ومفيش أي حاجة بتتبعت للسيرفر قبل ما تنضم. وتقدر تخرج في أي وقت بزرار الخروج، وبيمسح اسمك ودقايقك من اللوحة. اللوحة بتتعرض للأعضاء المسجلين بس، مش للزوار ولا لمحركات البحث.' },
    'sr.name_note_a': { en: 'You will appear on the board under your account name:', ar: 'هتظهر على اللوحة باسم حسابك:' },
    'sr.name_note_b': { en: 'If the name is wrong, edit it from your account page first.', ar: 'لو الاسم غلط عدّله من صفحة حسابك الأول.' },
    'sr.not_set': { en: 'not set', ar: 'مش محدد' },
    'sr.agree': { en: 'I agree that my real name (my account name) and my study minutes are shown to the other registered members of the platform, and I can leave at any time with the leave button.', ar: 'موافق إن اسمي الحقيقي (اسم حسابي) ودقايق مذاكرتي يظهروا لباقي أعضاء المنصة المسجلين، وإني أقدر أخرج في أي وقت بزرار الخروج.' },
    'sr.join': { en: 'Join the race', ar: 'انضم للسباق' },
    'sr.in_as': { en: 'You are in the race as:', ar: 'انت في السباق باسم:' },
    'sr.this_week': { en: 'This week:', ar: 'الأسبوع ده:' },
    'sr.total': { en: 'Total:', ar: 'الإجمالي:' },
    'sr.week': { en: 'This week', ar: 'الأسبوع ده' },
    'sr.all_time': { en: 'All time', ar: 'كل الوقت' },
    'sr.you': { en: ' (you)', ar: ' (انت)' },
    'sr.none': { en: 'Nobody has logged minutes yet. Start a study round above.', ar: 'محدش سجل دقايق لسه. ابدأ جولة مذاكرة فوق.' },
    'sr.rules': { en: 'Minutes are the timer time recorded on the server for study rounds (not proof that you actually studied). The week starts on Saturday, Cairo time. A round you stop is counted for the time that actually passed, and a round where you close the page before it ends is not counted. The maximum is 16 hours per day.', ar: 'الدقايق هي وقت المؤقت المسجل على السيرفر في جولات المذاكرة (مش دليل إنك ذاكرت فعلا). الأسبوع بيبدأ السبت بتوقيت القاهرة. الجولة اللي توقفها بتتحسب بالوقت اللي عدّ فعلا، والجولة اللي تقفل فيها الصفحة قبل ما تخلص مش بتتحسب. الحد الأقصى 16 ساعة في اليوم.' },
    'sr.leave': { en: 'Leave the race', ar: 'اخرج من السباق' },
    'sr.sure': { en: 'Your name and minutes will be deleted from the board permanently. Are you sure?', ar: 'اسمك ودقايقك هيتمسحوا من اللوحة نهائيا. متأكد؟' },
    'sr.yes_leave': { en: 'Yes, leave', ar: 'أيوه، اخرج' },
    'sr.cancel': { en: 'Cancel', ar: 'إلغاء' },
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'calc.kicker': { en: 'ACADEMIC CALCULATOR', ar: 'الحاسبة الأكاديمية' },
    'calc.title': { en: 'Academic Calculator', ar: 'الحاسبة الأكاديمية' },
    'calc.lead': { en: 'A GPA and grade calculator for credit-hour programs. No sign-in needed and your data is not saved.', ar: 'حاسبة GPA والتقديرات للبرامج بنظام الساعات المعتمدة. من غير تسجيل دخول، وبياناتك مش بتتحفظ.' },
    'calc.tab_gpa': { en: 'Calculate GPA', ar: 'احسب GPA' },
    'calc.tab_target': { en: 'Target calculator', ar: 'حاسبة الهدف' },
    'calc.sem_courses': { en: 'Semester courses', ar: 'مقررات الترم' },
    'calc.course_ph': { en: 'Course {n}', ar: 'مقرر {n}' },
    'calc.hours': { en: 'Hours', ar: 'الساعات' },
    'calc.grade': { en: 'Grade', ar: 'التقدير' },
    'calc.delete': { en: 'Delete', ar: 'احذف' },
    'calc.add_course': { en: '+ Add course', ar: '+ ضيف مقرر' },
    'calc.prior': { en: 'If you have a previous GPA', ar: 'لو عندك GPA سابق' },
    'calc.optional': { en: '(optional)', ar: '(اختياري)' },
    'calc.done_hours': { en: 'Completed hours', ar: 'الساعات المكتملة' },
    'calc.ph_60': { en: 'e.g. 60', ar: 'مثال: 60' },
    'calc.cur_cgpa': { en: 'Current cumulative GPA', ar: 'الـGPA التراكمي الحالي' },
    'calc.ph_285': { en: 'e.g. 2.85', ar: 'مثال: 2.85' },
    'calc.sem_gpa': { en: 'Semester GPA', ar: 'GPA الترم' },
    'calc.sem_hours': { en: 'Semester hours', ar: 'ساعات الترم' },
    'calc.credit_hours': { en: 'credit hours', ar: 'ساعة معتمدة' },
    'calc.cgpa': { en: 'Cumulative GPA', ar: 'الـGPA التراكمي' },
    'calc.target_h': { en: 'Want to reach a specific grade?', ar: 'عايز توصل لتقدير معين؟' },
    'calc.ph_250': { en: 'e.g. 2.50', ar: 'مثال: 2.50' },
    'calc.upcoming_hours': { en: 'Upcoming hours', ar: 'الساعات الجاية' },
    'calc.ph_18': { en: 'e.g. 18', ar: 'مثال: 18' },
    'calc.target_grade': { en: 'Target grade', ar: 'التقدير المستهدف' },
    'calc.opt_aplus': { en: 'Excellent+ (4.00)', ar: 'ممتاز+ (4.00)' },
    'calc.opt_a': { en: 'Excellent (3.70)', ar: 'ممتاز (3.70)' },
    'calc.opt_b': { en: 'Very good (2.70)', ar: 'جيد جدا (2.70)' },
    'calc.opt_c': { en: 'Good (2.00)', ar: 'جيد (2.00)' },
    'calc.required': { en: 'Required GPA in upcoming hours', ar: 'الـGPA المطلوب في الساعات الجاية' },
    'calc.msg_enter': { en: 'Enter your data so we can calculate.', ar: 'ادخل بياناتك عشان نحسب.' },
    'calc.msg_impossible': { en: 'This target is mathematically impossible with these hours, even with an A in every course. Try adding more hours or lowering the target.', ar: 'الهدف ده مستحيل رياضيا بالساعات دي، حتى لو جبت A في كل مقرر. جرب تضيف ساعات أكتر أو تنزل الهدف.' },
    'calc.msg_done': { en: 'Congratulations, you have already reached the target. Keep your GPA up.', ar: 'مبروك، انت وصلت الهدف خلاص. حافظ على الـGPA بتاعك.' },
    'calc.msg_hard': { en: 'An ambitious target. You need grades close to A in most upcoming courses. Plan your study well.', ar: 'هدف طموح. محتاج تقديرات قريبة من A في أغلب المقررات الجاية. نظّم مذاكرتك كويس.' },
    'calc.msg_ok': { en: 'A realistic, achievable target. Focus on the courses with the most hours, since they affect your GPA the most.', ar: 'هدف واقعي وممكن. ركّز على المقررات اللي ساعاتها أكتر، لأنها بتأثر في الـGPA أكتر.' },
    'calc.scale': { en: 'Official grading scale', ar: 'مقياس التقديرات الرسمي' },
    'calc.save': { en: 'Save this result to my account', ar: 'احفظ النتيجة في حسابي' },
    'calc.saved': { en: 'The result was saved to your account.', ar: 'النتيجة اتحفظت في حسابك.' },
    'calc.save_err': { en: 'Could not save the result. Try again.', ar: 'مش قادرين نحفظ النتيجة. جرّب تاني.' },
    'calc.save_signin': { en: 'Sign in to save results to your account.', ar: 'سجّل دخول عشان تحفظ النتائج في حسابك.' },
    'calc.export_pdf': { en: 'Export as PDF', ar: 'تصدير PDF' },
    'calc.saved_h': { en: 'Saved results', ar: 'النتائج المحفوظة' },
    'calc.saved_empty': { en: 'Nothing saved yet.', ar: 'مفيش نتائج محفوظة لسه.' },
    'calc.saved_del': { en: 'Delete', ar: 'حذف' },
    'calc.saved_note': { en: 'Saved results are private to your account.', ar: 'النتائج المحفوظة خاصة بحسابك بس.' },
    'calc.pdf_hint': { en: 'The print window opens: choose "Save as PDF" to keep a copy.', ar: 'هتفتح نافذة الطباعة: اختار «حفظ كـ PDF» عشان تحتفظ بنسخة.' },
    'calc.th_letter': { en: 'Letter', ar: 'الرمز' },
    'calc.th_points': { en: 'Points', ar: 'النقاط' },
    'calc.th_pct': { en: 'Percentage', ar: 'النسبة' },
    'calc.th_grade': { en: 'Grade', ar: 'التقدير' },
    'calc.below50': { en: 'Below 50%', ar: 'أقل من 50%' },
    'calc.note_tag': { en: 'Note', ar: 'ملاحظة' },
    'calc.note': { en: 'Results are for guidance only and are not a substitute for the official record. The calculator follows the credit-hours model used by Egyptian science faculties; the bylaw of your own faculty or programme may differ, so check with the students affairs office.', ar: 'النتائج للاسترشاد بس وليست بديل عن النتائج الرسمية. الحاسبة ماشية على النموذج المستخدم في لائحة الساعات المعتمدة بكليات العلوم المصرية، وتفاصيل لائحة كليتك أو برنامجك ممكن تختلف. اتأكد من شؤون الطلاب بالكلية.' },
    'calc.g_excellent': { en: 'Excellent', ar: 'ممتاز' },
    'calc.g_verygood': { en: 'Very good', ar: 'جيد جدا' },
    'calc.g_good': { en: 'Good', ar: 'جيد' },
    'calc.g_pass': { en: 'Pass', ar: 'مقبول' },
    'calc.g_fail': { en: 'Fail', ar: 'راسب' },
    'sw.kicker': { en: 'SCIENTIFIC SOFTWARE HUB', ar: 'مركز البرامج العلمية' },
    'sw.title': { en: 'Scientific Software Hub', ar: 'مركز البرامج العلمية' },
    'sw.lead': { en: 'The software you need for your field: what it is, what it is used for, its requirements, official links and learning resources.', ar: 'البرامج اللي تحتاجها في مجالك: إيه هو، وبيتستخدم في إيه، ومتطلباته، وروابط رسمية ومصادر تعلّم.' },
    'sw.all_fields': { en: 'All fields', ar: 'كل المجالات' },
    'sw.kicker_one': { en: 'SOFTWARE — {d}', ar: 'برنامج — {d}' },
    'sw.field': { en: 'Field', ar: 'المجال' },
    'sw.official': { en: 'Official website', ar: 'الموقع الرسمي' },
    'sw.uses': { en: 'Main uses', ar: 'أهم الاستخدامات' },
    'sw.needs': { en: 'Fields that need it', ar: 'المجالات اللي بتحتاجه' },
    'sw.reqs': { en: 'System requirements', ar: 'متطلبات التشغيل' },
    'sw.learn': { en: 'Learning resources', ar: 'مصادر التعلّم' },
    'sw.all_software': { en: 'All software', ar: 'كل البرامج' },
    'sw.d_physics': { en: 'Physics', ar: 'الفيزياء' },
    'sw.d_astronomy': { en: 'Astronomy and meteorology', ar: 'الفلك والأرصاد' },
    'sw.d_mathcs': { en: 'Mathematics and computer science', ar: 'الرياضيات وعلوم الحاسب' },
    'sw.d_chemistry': { en: 'Chemistry', ar: 'الكيمياء' },
    'sw.d_geology': { en: 'Geology', ar: 'الجيولوجيا' },
    'sw.d_biology': { en: 'Biology', ar: 'البيولوجي' },
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'sch.title': { en: 'My Schedule', ar: 'جدولي' },
    'sch.lead': { en: 'Choose your faculty, department, year and track, and see your batch schedule. Save it to your account or download it to Google Calendar.', ar: 'اختار كليتك وقسمك وسنتك وشعبتك، وشوف جدول دفعتك. احفظه على حسابك أو نزّله لجوجل كالندر.' },
    'sch.faculty': { en: 'Faculty', ar: 'الكلية' },
    'sch.choose_faculty': { en: 'Choose faculty…', ar: 'اختار الكلية…' },
    'sch.type': { en: 'Type', ar: 'النوع' },
    'sch.core': { en: 'Core department', ar: 'قسم أساسي' },
    'sch.special': { en: 'Special programme', ar: 'برنامج مميز' },
    'sch.program': { en: 'Program', ar: 'البرنامج' },
    'sch.dept': { en: 'Department', ar: 'القسم' },
    'sch.choose': { en: 'Choose…', ar: 'اختار…' },
    'sch.year': { en: 'Year', ar: 'السنة' },
    'sch.choose_year': { en: 'Choose year…', ar: 'اختار السنة…' },
    'sch.track': { en: 'Track', ar: 'الشعبة' },
    'sch.choose_track': { en: 'Choose track…', ar: 'اختار الشعبة…' },
    'sch.open_file': { en: 'Open file: {t}', ar: 'افتح الملف: {t}' },
    'sch.empty': { en: 'The schedule has not been added yet', ar: 'الجدول لسه مااتضافش' },
    'sch.save': { en: 'Save to my account', ar: 'احفظ على حسابي' },
    'sch.save_signin': { en: 'Sign in to save your schedule', ar: 'سجل الدخول عشان تحفظ جدولك' },
    'sch.download': { en: 'Download for Google Calendar (.ics)', ar: 'نزّل لجوجل كالندر (.ics)' },
    'sch.saved': { en: 'Your schedule was saved to your account. It will be ready every time you open the page.', ar: 'جدولك اتحفظ على حسابك. هيكون جاهز كل مرة تفتح الصفحة.' },
    'sch.downloaded': { en: 'The file was downloaded. Open it on your phone and it will be added to Google Calendar as weekly repeating lectures.', ar: 'الملف اتنزل. افتحه على موبايلك وهيتضاف لجوجل كالندر كمحاضرات أسبوعية متكررة.' },
    'sch.err_load': { en: 'Could not load the schedule. Try again.', ar: 'مقدرناش نحمّل الجدول. جرب تاني.' },
    'sch.err_open_signin': { en: 'Sign in to open the schedule file.', ar: 'سجل الدخول عشان تفتح ملف الجدول.' },
    'sch.err_open': { en: 'Could not open the file.', ar: 'مقدرناش نفتح الملف.' },
    'sch.err_save': { en: 'Could not save.', ar: 'مقدرناش نحفظ.' },
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'sw.all_fields': { en: 'All fields', ar: 'كل التخصصات' },
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
    'sch.covers': { en: 'What it covers', ar: 'إيه اللي بيغطيه' },
    'sch.cond': { en: 'Application conditions', ar: 'شروط التقديم' },
    'sch.notes': { en: 'Notes', ar: 'ملاحظات' },
    'sch.not_documented': { en: 'Not documented here. Check the official page.', ar: 'مش موثق هنا. راجع الصفحة الرسمية.' },
    'sch.page_note': { en: "Every statement on this page is taken from the scholarship's official page as of {date}. Dates and conditions change, so check the official link before applying. Anything not stated in the official source is left out rather than guessed.", ar: 'كل معلومة في الصفحة دي مأخوذة من الصفحة الرسمية للمنحة بتاريخ {date}. المواعيد والشروط بتتغير، فراجع اللينك الرسمي قبل ما تقدم. وأي حاجة مش مذكورة في المصدر الرسمي بتتساب من غير تخمين.' },
    'sch.fallback_note': { en: 'The database could not be reached, so this list is the read-only copy saved on {date}. Nothing is missing from the published list as it stood that day.', ar: 'مقدرناش نوصل لقاعدة البيانات، فالقائمة المعروضة هي نسخة محفوظة بتاريخ {date}. مفيش حاجة ناقصة من اللي كان منشور في اليوم ده.' },
    'sch.checked': { en: '29 November 2026', ar: '29 نوفمبر 2026' },
    'sch.total': { en: '{n} scholarships in the list, from official sources.', ar: '{n} منحة في القايمة، من مصادر رسمية.' },
});

Object.assign(STRINGS, {
    'sch.degree': { en: 'Degree', ar: 'الدرجة' },
    'sch.country': { en: 'Country', ar: 'البلد' },
    'sch.crumb': { en: 'Scholarships', ar: 'المنح' },
    'sch.count': { en: '{n} scholarships', ar: '{n} منحة' },
    'sch.for_section': { en: 'Scholarships for {name} ({n})', ar: 'منح {name} ({n})' },

    /* ---------- admin panel (adm.*) ---------- */
    'adm.kicker': { en: 'ADMIN PORTAL', ar: 'بوابة الإدارة' },
    'adm.title': { en: 'Supervisor panel', ar: 'لوحة الإشراف' },
    'adm.need_signin': { en: 'This page is for supervisors only. Sign in first.', ar: 'الصفحة دي للمشرفين بس. سجّل دخول الأول.' },
    'adm.signin': { en: 'Sign in', ar: 'تسجيل الدخول' },
    'adm.loading': { en: 'One moment…', ar: 'لحظة…' },
    'adm.no_perm': { en: 'You do not have supervisor permission. If you think this is a mistake, contact the platform team.', ar: 'مفيش عندك صلاحية إشراف. لو ده حصل بالغلط، كلّم فريق المنصة.' },
    'adm.nav_label': { en: 'Panel sections', ar: 'أقسام اللوحة' },
    'adm.group.content': { en: 'Content', ar: 'المحتوى' },
    'adm.group.team': { en: 'Team', ar: 'الفريق' },
    'adm.group.requests': { en: 'Requests', ar: 'الطلبات' },
    'adm.group.system': { en: 'The system', ar: 'النظام' },
    'adm.tab.overview': { en: 'Overview', ar: 'نظرة عامة' },
    'adm.tab.upload': { en: 'File upload', ar: 'رفع ملف' },
    'adm.tab.files': { en: 'Files', ar: 'الملفات' },
    'adm.tab.schedule': { en: 'Schedule upload', ar: 'رفع الجدول' },
    'adm.tab.batch': { en: 'Cohort community links', ar: 'روابط مجتمع الدفعة' },
    'adm.tab.admins': { en: 'Add an admin', ar: 'إضافة مشرف' },
    'adm.tab.team': { en: 'Current supervisors', ar: 'المشرفون الحاليون' },
    'adm.tab.approvals': { en: 'Approvals', ar: 'الموافقات' },
    'adm.tab.my_requests': { en: 'My requests', ar: 'طلباتي' },
    'adm.tab.content': { en: 'Site content', ar: 'محتوى الموقع' },
    'adm.tab.news': { en: 'News', ar: 'الأخبار' },
    'adm.tab.opps': { en: 'Opportunities', ar: 'الفرص' },
    'adm.tab.sch': { en: 'Scholarships', ar: 'المنح الدراسية' },
    'adm.tab.exp': { en: 'Experiences', ar: 'التجارب' },
    'adm.tab.sugg': { en: 'Suggestions', ar: 'المقترحات' },
    'adm.tab.msgs': { en: 'Messages', ar: 'الرسائل' },
    'adm.tab.notifs': { en: 'Notifications', ar: 'الإشعارات' },
    'adm.tab.acad': { en: 'Courses and sections', ar: 'المقررات والشعب' },
    'adm.tab.rescats': { en: 'File categories', ar: 'فئات الملفات' },
    'adm.tab.com': { en: 'Community', ar: 'المجتمع' },
    'adm.tab.accounts': { en: 'Accounts', ar: 'الحسابات' },
    'adm.tab.feedback': { en: 'Assistant ratings', ar: 'تقييمات المساعد' },
    'adm.tab.adocs': { en: 'Assistant documents', ar: 'مستندات المساعد' },
    'adm.tab.audit': { en: 'Activity log', ar: 'سجل النشاط' },
    'adm.tab.logins': { en: 'Sign-in log', ar: 'سجل الدخول' },
    'adm.role.super': { en: 'super admin', ar: 'سوبر أدمن' },
    'adm.role.faculty': { en: 'a faculty admin', ar: 'مشرف كلية' },
    'adm.role.dept': { en: 'a department admin', ar: 'مشرف قسم' },
    'adm.role.cohort': { en: 'Cohort supervisor', ar: 'مشرف دفعة' },
    'adm.role.supervisor': { en: 'Supervisor', ar: 'مشرف' },
    'adm.t.programme': { en: 'Programme', ar: 'برنامج' },
    'adm.t.department': { en: 'Department', ar: 'قسم' },
    'adm.t.faculty_of': { en: 'Faculty of ', ar: 'كلية ' },
    'adm.t.welcome': { en: 'Welcome,', ar: 'أهلاً،' },
    'adm.t.updating': { en: 'Updating…', ar: 'بيتحدّث…' },
    'adm.t.update_data': { en: 'Update data', ar: 'حدّث البيانات' },
    'adm.t.twofa_on': { en: 'is on for your account. Thank you.', ar: 'مفعّل على حسابك. شكرًا.' },
    'adm.t.admin_level': { en: 'Admin level', ar: 'مستوى الإشراف' },
    'adm.t.upload_a_course_file': { en: 'Upload a course file', ar: 'رفع ملف مقرر' },
    'adm.t.choose_the_faculty': { en: 'Choose the faculty…', ar: 'اختار الكلية…' },
    'adm.t.core_department': { en: 'Core department', ar: 'قسم أساسي' },
    'adm.t.special_programme': { en: 'Special programme', ar: 'برنامج مميز' },
    'adm.t.choose_the_year': { en: 'Choose the year…', ar: 'اختار السنة…' },
    'adm.t.this_choice_is_outside_your_permissions': { en: 'This choice is outside your permissions.', ar: 'الاختيار ده خارج صلاحياتك.' },
    'adm.t.choose_the_course': { en: 'Choose the course…', ar: 'اختار المقرر…' },
    'adm.t.example_mid_year_exam_2025': { en: 'Example: mid-year exam 2025', ar: 'مثال: امتحان منتصف العام 2025' },
    'adm.t.example_1_for_the_first_lecture': { en: 'Example: 1 for the first lecture', ar: 'مثال: 1 لأول محاضرة' },
    'adm.t.compress_the_pdf_before_upload_recommend': { en: 'Compress the PDF before upload (recommended)', ar: 'اضغط الـPDF قبل الرفع (مستحسن)' },
    'adm.t.faculty': { en: 'Faculty', ar: 'الكلية' },
    'adm.t.type': { en: 'Type', ar: 'النوع' },
    'adm.t.year': { en: 'Year', ar: 'السنة الدراسية' },
    'adm.t.course': { en: 'Course', ar: 'المقرر' },
    'adm.t.choose_the_department': { en: 'Choose the department…', ar: 'اختار القسم…' },
    'adm.t.choose_the_programme': { en: 'Choose the programme…', ar: 'اختار البرنامج…' },
    'adm.t.course_name_special_programme': { en: 'Course name (special programme)', ar: 'اسم المقرر (برنامج مميز)' },
    'adm.t.type_the_course_name': { en: 'Type the course name', ar: 'اكتب اسم المقرر' },
    'adm.t.choose_the_department_and_year_first': { en: 'Choose the department and year first', ar: 'اختار القسم والسنة الأول' },
    'adm.t.which_button_inside_the_course': { en: 'Which button inside the course does it go under?', ar: 'تحت أي زر جوه المقرر؟' },
    'adm.t.file_title_optional': { en: 'File title (required — this is the name students see)', ar: 'عنوان الملف (إجباري — ده الاسم اللي الطلبة هيشوفوه)' },
    'adm.t.need_file_title': { en: 'Give the file a name first — this is the name students will see.', ar: 'سمّي الملف الأول — ده الاسم اللي الطلبة هيشوفوه.' },
    'adm.t.order_within_the_category': { en: 'Order within the category (optional; leave empty to place it last)', ar: 'الترتيب جوه الفئة (اختياري؛ سيبه فاضي يتحط في الآخر)' },
    'adm.t.choose_file': { en: 'Choose file', ar: 'اختار ملف' },
    'adm.t.change_file': { en: 'Change file', ar: 'غيّر الملف' },
    'adm.t.upload_file': { en: 'Upload file', ar: 'رفع الملف' },
    'adm.t.uploading': { en: 'Uploading…', ar: 'بنرفع…' },
    'adm.t.files_note': { en: 'PDF, Office files or images. The file is visible to students as soon as it is uploaded.', ar: 'PDF أو ملفات أوفيس أو صور. الملف بيظهر للطلاب أول ما يترفع.' },
    'adm.t.compress_note': { en: 'It shrinks large images inside the file only (max 1600 px, JPEG quality 72%), and text and fonts stay as they are. If compression does not save 5% or fails, the original file is uploaded. A compressed file is not kept on the site, so keep your own copy.', ar: 'بيصغّر الصور الكبيرة جوه الملف بس (أقصى 1600 بكسل، جودة JPEG 72%)، والنص والخطوط بتفضل زي ما هي. لو الضغط مش هيوفّر 5% أو فشل، الملف الأصلي هو اللي بيترفع. الملف المضغوط مش بيتحفظ على الموقع، فاحتفظ بنسختك.' },
    'adm.t.compressing_the_pdf': { en: 'Compressing the PDF…', ar: 'بنضغط الـPDF…' },
    'adm.t.compressed_from': { en: 'compressed from', ar: 'مضغوط من' },
    'adm.t.uploaded_ok': { en: 'was uploaded and is now available to students.', ar: 'اترفع وبقى متاح للطلاب.' },
    'adm.t.could_not_upload': { en: 'Could not upload the file. Try again.', ar: 'مش قادرين نرفع الملف. جرّب تاني.' },
    'adm.t.last_activity_moments': { en: 'Last activity: moments ago…', ar: 'آخر نشاط: قبل لحظات…' },
    'adm.t.last_activity_none': { en: 'Last activity: none recorded yet', ar: 'آخر نشاط: لسه مفيش حاجة متسجلة' },
    'adm.t.perm_upload_only_label': { en: 'Upload files only', ar: 'رفع ملفات بس' },
    'adm.t.the_system': { en: 'The system', ar: 'النظام' },
    'adm.t.log_note': { en: 'The last {n} supervisor actions (upload, edit, delete, adding and removing supervisors, request decisions). Each row names the item it touched. Logging started when the feature was enabled and does not include earlier activity.', ar: 'آخر {n} إجراء للمشرفين (رفع، تعديل، حذف، إضافة وإزالة مشرفين، قرارات الطلبات). كل صف بيقول اسم العنصر اللي اتغيّر. التسجيل بدأ أول ما الخاصية اتشغّلت، ومش شامل النشاط الأقدم.' },
    'adm.t.filter_all': { en: 'All', ar: 'الكل' },
    'adm.t.filter_files': { en: 'Files', ar: 'الملفات' },
    'adm.t.filter_team': { en: 'Team and requests', ar: 'الفريق والطلبات' },
    'adm.t.filter_sched': { en: 'Timetables', ar: 'الجداول' },
    'adm.t.actions_shown': { en: '{n} actions shown', ar: '{n} إجراء ظاهر' },
    'adm.t.search_by_file_name_or_course_code': { en: 'Search by file name or course code…', ar: 'ابحث باسم الملف أو كود المقرر…' },
    'adm.t.search_files': { en: 'Search files', ar: 'بحث في الملفات' },
    'adm.t.all': { en: 'All', ar: 'الكل' },
    'adm.t.newest_first': { en: 'Newest first', ar: 'الأحدث الأول' },
    'adm.t.oldest_first': { en: 'Oldest first', ar: 'الأقدم الأول' },
    'adm.t.by_name': { en: 'By name', ar: 'بالاسم' },
    'adm.t.clear_filters': { en: 'Clear filters', ar: 'شيل الفلاتر' },
    'adm.t.no_files_yet': { en: 'No files yet.', ar: 'مفيش ملفات لسه.' },
    'adm.t.no_files_match_the_search': { en: 'No files match the search.', ar: 'مفيش ملفات مطابقة للبحث.' },
    'adm.t.new_name': { en: 'New name', ar: 'الاسم الجديد' },
    'adm.t.save': { en: 'Save', ar: 'حفظ' },
    'adm.t.cancel': { en: 'Cancel', ar: 'إلغاء' },
    'adm.t.open': { en: 'Open', ar: 'فتح' },
    'adm.t.rename': { en: 'Rename', ar: 'تغيير الاسم' },
    'adm.t.delete': { en: 'Delete', ar: 'حذف' },
    'adm.t.load_older_files': { en: 'Load older files', ar: 'حمّل ملفات أقدم' },
    'adm.t.delete_the_file': { en: 'Delete the file', ar: 'احذف الملف' },
    'adm.t.delete_several_files': { en: 'Delete several files', ar: 'احذف كذا ملف' },
    'adm.t.manage_supervisors': { en: 'Manage supervisors', ar: 'إدارة المشرفين' },
    'adm.t.remove': { en: 'Remove', ar: 'إزالة' },
    'adm.t.perm_full': { en: 'Full supervisor rights', ar: 'صلاحيات كاملة' },
    'adm.t.perm_upload_only': { en: 'Upload files only', ar: 'رفع ملفات بس' },
    'adm.t.no_supervisors_appointed_yet': { en: 'No supervisors appointed yet.', ar: 'مفيش مشرفين متعينين لسه.' },
    'adm.t.remove_an_admin': { en: 'Remove an admin', ar: 'إزالة مشرف' },
    'adm.t.choose': { en: 'Choose…', ar: 'اختار…' },
    'adm.t.waiting_for_approval': { en: 'Waiting for approval', ar: 'مستني موافقة' },
    'adm.t.request_removal': { en: 'Request removal', ar: 'اطلب الإزالة' },
    'adm.t.no_other_supervisors_in_your_faculty': { en: 'No other supervisors in your faculty.', ar: 'مفيش مشرفين تانيين في كليتك.' },
    'adm.t.supervisor_removal_request': { en: 'Supervisor removal request', ar: 'طلب إزالة مشرف' },
    'adm.t.none': { en: 'None.', ar: 'مفيش.' },
    'adm.t.no_admins_in_this_list': { en: 'No admins in this list.', ar: 'مفيش مشرفين في القايمة دي.' },
    'adm.t.request_status': { en: 'Request status', ar: 'حالة الطلب' },
    'adm.t.request_type': { en: 'Request type', ar: 'نوع الطلب' },
    'adm.t.approve': { en: 'Approve', ar: 'موافقة' },
    'adm.t.reject': { en: 'Reject', ar: 'رفض' },
    'adm.t.team': { en: 'Team', ar: 'الفريق' },
    'adm.t.search_by_email': { en: 'Search by email…', ar: 'ابحث بالإيميل…' },
    'adm.t.admin_sign_in_log': { en: 'Admin sign-in log', ar: 'سجل دخول المشرفين' },
    'adm.t.loading': { en: 'Loading…', ar: 'بيتحمّل…' },
    'adm.t.sign_in_logging_isn_t_switched_on_yet': { en: 'Sign-in logging isn\'t switched on yet.', ar: 'تسجيل الدخول لسه مش متشغّل.' },
    'adm.t.no_admin_sign_ins_recorded_yet': { en: 'No admin sign-ins recorded yet.', ar: 'مفيش دخولات مشرفين مسجّلة لسه.' },
    'adm.t.activity_log': { en: 'Activity log', ar: 'سجل النشاط' },
    'adm.t.search_by_email_file_name_or_operation': { en: 'Search by email, file name or operation…', ar: 'ابحث بالإيميل أو اسم الملف أو العملية…' },
    'adm.t.search_the_log': { en: 'Search the log', ar: 'بحث في السجل' },
    'adm.t.export_csv': { en: 'Export CSV', ar: 'تصدير CSV' },
    'adm.t.one_moment': { en: 'One moment…', ar: 'لحظة…' },
    'adm.t.news': { en: 'News', ar: 'الأخبار' },
    'adm.t.new_news_item': { en: 'New news item', ar: 'خبر جديد' },
    'adm.t.published': { en: 'Published', ar: 'منشور' },
    'adm.t.hidden_draft': { en: 'Hidden (draft)', ar: 'مخفي (مسودة)' },
    'adm.t.image_preview': { en: 'Image preview', ar: 'معاينة الصورة' },
    'adm.t.choose_the_news_image': { en: 'Choose the news image', ar: 'اختار صورة الخبر' },
    'adm.t.remove_the_image': { en: 'Remove the image', ar: 'شيل الصورة' },
    'adm.t.image_description_for_screen_readers': { en: 'Image description (for screen readers)', ar: 'وصف الصورة (لقارئ الشاشة)' },
    'adm.t.image_description': { en: 'Image description', ar: 'وصف الصورة' },
    'adm.t.current_news': { en: 'Current news', ar: 'الأخبار الحالية' },
    'adm.t.no_news_published_from_the_panel_yet': { en: 'No news published from the panel yet.', ar: 'مفيش أخبار منشورة من اللوحة لسه.' },
    'adm.t.edit': { en: 'Edit', ar: 'تعديل' },
    'adm.t.confirm_deletion': { en: 'Confirm deletion', ar: 'تأكيد الحذف' },
    'adm.t.opportunities': { en: 'Opportunities', ar: 'الفرص' },
    'adm.t.new_opportunity': { en: 'New opportunity', ar: 'فرصة جديدة' },
    'adm.t.title': { en: 'Title', ar: 'العنوان' },
    'adm.t.organisation': { en: 'Organisation', ar: 'الجهة' },
    'adm.t.type_optional': { en: 'Type (optional)', ar: 'النوع (اختياري)' },
    'adm.t.scholarship_training_competition': { en: 'Scholarship, training, competition…', ar: 'منحة، تدريب، مسابقة…' },
    'adm.t.description': { en: 'Description', ar: 'الوصف' },
    'adm.t.target_specialisations_comma_separated': { en: 'Target specialisations (comma separated)', ar: 'التخصصات المستهدفة (بينهم فاصلة)' },
    'adm.t.target_group': { en: 'Target group', ar: 'الفئة المستهدفة' },
    'adm.t.conditions': { en: 'Conditions', ar: 'الشروط' },
    'adm.t.applications_open_optional': { en: 'Applications open (optional)', ar: 'فتح التقديم (اختياري)' },
    'adm.t.deadline_leave_empty_if_not_documented': { en: 'Deadline (leave empty if not documented)', ar: 'آخر ميعاد (سيبه فاضي لو مش موثّق)' },
    'adm.t.last_verification_of_the_source': { en: 'Last verification of the source', ar: 'آخر تحقق من المصدر' },
    'adm.t.application_link_https_optional': { en: 'Application link (https, optional)', ar: 'لينك التقديم (https، اختياري)' },
    'adm.t.official_source_link_https_required': { en: 'Official source link (https, required)', ar: 'لينك المصدر الرسمي (https، مطلوب)' },
    'adm.t.status_computed_now': { en: 'Status computed now:', ar: 'الحالة المحسوبة دلوقتي:' },
    'adm.t.current_opportunities': { en: 'Current opportunities', ar: 'الفرص الحالية' },
    'adm.t.no_opportunities_yet': { en: 'No opportunities yet.', ar: 'مفيش فرص لسه.' },
    'adm.t.a_file_within_your_scope': { en: 'A file within your scope', ar: 'ملف جوه نطاقك' },
    'adm.t.uploaded_in_the_last_7_days': { en: 'Uploaded in the last 7 days', ar: 'مرفوع في آخر 7 أيام' },
    'adm.t.supervisor': { en: 'Supervisor', ar: 'مشرف' },
    'adm.t.a_request_waiting_for_your_approval': { en: 'A request waiting for your approval', ar: 'طلب مستني موافقتك' },
    'adm.t.review_the_requests': { en: 'Review the requests', ar: 'راجع الطلبات' },
    'adm.t.shortcuts': { en: 'Shortcuts', ar: 'اختصارات' },
    'adm.t.file_upload': { en: 'File upload', ar: 'رفع ملف' },
    'adm.t.files': { en: 'Files', ar: 'الملفات' },
    'adm.t.schedule_upload': { en: 'Schedule upload', ar: 'رفع الجدول' },
    'adm.t.your_permission_scope': { en: 'Your permission scope', ar: 'نطاق صلاحيتك' },
    'adm.t.file_breakdown': { en: 'File breakdown', ar: 'تفصيل الملفات' },
    'adm.t.by_type': { en: 'By type', ar: 'بالنوع' },
    'adm.t.by_faculty': { en: 'By faculty', ar: 'بالكلية' },
    'adm.t.latest_uploaded_files': { en: 'Latest uploaded files', ar: 'آخر الملفات المرفوعة' },
    'adm.t.last_activity': { en: 'Last activity', ar: 'آخر نشاط' },
    'adm.t.the_whole_log': { en: 'The whole log', ar: 'السجل كله' },
    'adm.t.search_by_name_or_email': { en: 'Search by name or email…', ar: 'ابحث بالاسم أو الإيميل…' },
    'adm.t.account_type': { en: 'Account type', ar: 'نوع الحساب' },
    'adm.t.no_accounts_in_this_group': { en: 'No accounts in this group.', ar: 'مفيش حسابات في المجموعة دي.' },
    'adm.t.no_matching_results': { en: 'No matching results.', ar: 'مفيش نتايج مطابقة.' },
    'adm.t.assistant_ratings': { en: 'Assistant ratings', ar: 'تقييمات المساعد' },
    'adm.t.helpful': { en: 'Helpful', ar: 'مفيد' },
    'adm.t.not_helpful_or_a_report': { en: 'Not helpful or a report', ar: 'مش مفيد أو إبلاغ' },
    'adm.t.not_useful': { en: 'Not useful', ar: 'مش مفيد' },
    'adm.t.useful': { en: 'Useful', ar: 'مفيد' },
    'adm.t.no_ratings_here_yet': { en: 'No ratings here yet.', ar: 'مفيش تقييمات هنا لسه.' },
    'adm.t.question': { en: 'Question:', ar: 'السؤال:' },
    'adm.t.reply': { en: 'Reply:', ar: 'الرد:' },
    'adm.t.two_step_verification': { en: 'Two-step verification', ar: 'التحقق بخطوتين' },
    'adm.t.qr_code_for_the_authenticator_app': { en: 'QR code for the authenticator app', ar: 'كود QR لتطبيق الـauthenticator' },
    'adm.t.verify_and_turn_on': { en: 'Verify and turn on', ar: 'تحقق وشغّل' },

    /* ---------- sign-in and account errors (auth.err.*) ---------- */
    'auth.err.credentials': { en: 'The email or password is incorrect. Check them and try again.', ar: 'الإيميل أو كلمة السر غلط. راجعهم وجرّب تاني.' },
    'auth.err.exists': { en: 'This email is already registered. Try signing in, or use another email.', ar: 'الإيميل ده مسجّل بالفعل. جرّب تسجّل دخول، أو استخدم إيميل تاني.' },
    'auth.err.email_invalid': { en: 'The email address is not valid. Check that it is typed correctly.', ar: 'الإيميل مش صحيح. اتأكد إنه مكتوب صح.' },
    'auth.err.pwned': { en: 'This password has appeared in known data breaches. Choose a different one that you have not used on any other site.', ar: 'كلمة السر دي ظهرت في تسريبات معروفة. اختار كلمة سر تانية مش مستخدمة في أي موقع تاني.' },
    'auth.err.session_ended': { en: 'Your session has ended. Sign in again.', ar: 'جلستك انتهت، سجّل دخول تاني.' },
    'auth.err.pw_common': { en: 'The password is too easy or common. Choose a stronger one: at least 8 characters with letters and numbers.', ar: 'كلمة السر سهلة أو شائعة أوي. اختار واحدة أقوى: 8 حروف على الأقل وفيها حروف وأرقام.' },
    'auth.err.pw_weak': { en: 'The password is weak. Use at least 8 characters.', ar: 'كلمة السر ضعيفة. استخدم 8 حروف على الأقل.' },
    'auth.err.pw_same': { en: 'The new password must be different from the old one.', ar: 'كلمة السر الجديدة لازم تكون مختلفة عن القديمة.' },
    'auth.err.busy_login': { en: 'Too many attempts right now. Try again in a little while.', ar: 'محاولات كتير دلوقتي. جرّب تاني بعد شوية.' },
    'auth.err.locked': { en: 'Too many wrong password attempts. Try again in {n} minutes.', ar: 'محاولات كلمة السر الغلط كتير. جرّب تاني بعد {n} دقيقة.' },
    'auth.err.pw_current': { en: 'The current password is not correct.', ar: 'كلمة السر الحالية مش صح.' },
    'auth.err.reauth_needed': { en: 'For your security, sign out and sign in again, then change your password.', ar: 'عشان أمانك: اعمل خروج وادخل تاني، وبعد كده غيّر كلمة السر.' },
    'auth.err.unconfirmed': { en: 'Your account is not confirmed yet. Enter the confirmation code sent to your email.', ar: 'حسابك لسه مش متأكد. اكتب كود التأكيد اللي اتبعت على إيميلك.' },
    'auth.err.code_expired': { en: 'The code is wrong or has expired. Check the digits, or ask for a new code.', ar: 'الكود غلط أو انتهت صلاحيته. راجع الأرقام، أو اطلب كود جديد.' },
    'auth.err.code_wrong': { en: 'The code is wrong. Check the digits and try again.', ar: 'الكود غلط. راجع الأرقام وجرّب تاني.' },
    'auth.err.rate': { en: 'Too many attempts in a short time. Wait a minute and try again.', ar: 'محاولات كتير في وقت قصير. استنى دقيقة وجرّب تاني.' },
    /* Supabase refuses the request before it even looks at the password when the
       hCaptcha token is missing, expired or already used. Saying so plainly beats
       the generic line, which reads like the student's own details are wrong. */
    'auth.err.captcha': { en: 'The "I am human" check did not go through. Tick the box again and press sign in once more. If it keeps failing, reload the page.', ar: 'التحقق «أنا مش روبوت» مكملش. علّم على الصندوق تاني واضغط دخول مرة كمان. ولو فضل يفشل، اعمل تحديث للصفحة.' },
    'auth.err.code_sent_wait': { en: 'The code was already sent. Wait a minute, then try again.', ar: 'الكود اتبعت بالفعل. استنى دقيقة وجرّب تاني.' },
    'auth.err.mail_cap': { en: 'Too many emails were sent just now. Try again a little later.', ar: 'الإيميلات اتبعتت كتير دلوقتي. جرّب تاني بعد شوية.' },
    'auth.err.signup_closed': { en: 'Sign-up is temporarily closed. Try again later.', ar: 'التسجيل مقفول مؤقتًا. جرّب تاني بعدين.' },
    'auth.err.banned': { en: 'This account is suspended. Contact the platform team.', ar: 'الحساب ده موقوف. كلّم فريق المنصة.' },
    'auth.err.no_user': { en: 'There is no account with this email. Check it or create a new account.', ar: 'مفيش حساب بالإيميل ده. راجعه أو اعمل حساب جديد.' },
    'auth.err.mail_failed': { en: 'Could not send the confirmation email right now. Try again shortly, or contact us from the Contact us page.', ar: 'مش قادرين نبعت إيميل التأكيد دلوقتي. جرّب بعد شوية، أو كلّمنا من صفحة تواصل معنا.' },
    'auth.err.server_busy': { en: 'The service is briefly busy. Try again in a moment. You will not lose your data.', ar: 'الخدمة مشغولة لحظة. جرّب تاني بعد شوية. بياناتك مش هتضيع.' },
    'auth.err.session_expired': { en: 'Your session expired. Sign in again.', ar: 'الجلسة انتهت. سجّل دخول تاني.' },
    'auth.err.generic': { en: 'Could not complete the request. Check your details and try again, and if it keeps happening, contact us from the Contact us page.', ar: 'مش قادرين نكمل الطلب. راجع بياناتك وجرّب تاني، ولو الموضوع اتكرر كلّمنا من صفحة تواصل معنا.' },
    'auth.err.timeout': { en: 'The connection is slow and the server did not respond. Try again in a moment.', ar: 'الاتصال بطيء والسيرفر مردّش. جرّب تاني بعد لحظة.' },
    'auth.err.offline': { en: 'Could not reach the server. Check your internet connection and try again.', ar: 'مش قادر أوصل للسيرفر. اتأكد من اتصال الإنترنت وجرّب تاني.' },
    'auth.err.profile_load': { en: 'We could not load your account details. Check your connection and try again.', ar: 'مش قادرين نحمّل بيانات حسابك. اتأكد من الاتصال وجرّب تاني.' },
    'acad.cairo_note': { en: 'The bylaws and course data on this page are the Science Boys Cairo structure; the other faculties are still being added.', ar: 'اللوائح وبيانات المقررات في الصفحة دي على لائحة علوم بنين القاهرة؛ باقي الكليات لسه بتضاف.' },
    'acad.soon_details': { en: 'Full details for this programme are still being added.', ar: 'تفاصيل البرنامج ده لسه بتضاف.' },
    /* البرامج المميزة: الخطة الدراسية المعتمدة لسه مش منشورة. بنقولها صريحة بدل صفحة فاضية،
       ومن غير ما نوعد بميعاد. */
    'acad.plan_head': { en: 'The course plan', ar: 'الخطة الدراسية' },
    'acad.plan_missing': { en: 'The approved course plan for this programme is not published on the platform yet, so no course list is shown here yet. The rest of the platform works normally: your tools, the research academy and your scientific profile all use your account data.', ar: 'الخطة الدراسية المعتمدة للبرنامج لسه مش منشورة على المنصة، فمفيش قايمة مقررات هنا لسه. وباقي المنصة شغالة عادي: الأدوات، وأكاديمية البحث، وملفك العلمي، كلهم شغالين ببيانات حسابك.' },
    'auth.err.mfa': { en: 'Could not verify the code. Try again.', ar: 'مش قادرين نتأكد من الكود. جرّب تاني.' },
    'mfa.title': { en: 'Extra verification step', ar: 'خطوة تحقق إضافية' },
    'mfa.enroll_note': { en: 'First time: open the authenticator app (Google Authenticator, Microsoft Authenticator or Aegis) and scan the code, or type the key manually. Then enter the code shown in the app.', ar: 'أول مرة: افتح تطبيق المصادقة (Google Authenticator أو Microsoft Authenticator أو Aegis) وامسح الكود، أو اكتب المفتاح بإيدك. بعدها اكتب الكود اللي هيظهر في التطبيق.' },
    'mfa.qr_alt': { en: 'QR code for the authenticator app', ar: 'كود QR لتطبيق المصادقة' },
    'mfa.code_note': { en: 'Enter the current code from the authenticator app to sign in.', ar: 'اكتب الكود الحالي من تطبيق المصادقة عشان تسجّل الدخول.' },
    'mfa.preparing': { en: 'Preparing…', ar: 'بنجهّز…' },
    'mfa.verify': { en: 'Verify', ar: 'تأكيد' },
    'mfa.err_six': { en: 'Enter the six-digit code.', ar: 'اكتب الكود المكوّن من 6 أرقام.' },
    'mfa.retry': { en: 'Try again', ar: 'حاول تاني' },
    'files.heading': { en: 'Files', ar: 'ملفات' },
    'files.loading': { en: 'Loading files…', ar: 'بنجهّز قائمة الملفات…' },
    'files.empty': { en: 'No files have been uploaded here yet. Department moderators add them as soon as they are uploaded.', ar: 'لسه مفيش ملفات مرفوعة هنا. مشرفو الأقسام بيضيفوها أول ما تترفع.' },
    'files.need_account': { en: 'Downloading files requires an account.', ar: 'تحميل الملفات محتاج حساب.' },
    'files.open_need': { en: 'Opening files requires an account.', ar: 'فتح الملفات محتاج حساب.' },
    'files.signin_link': { en: 'Sign in', ar: 'سجّل دخولك' },
    'files.try_again': { en: 'and try again.', ar: 'وجرّب تاني.' },
    'files.load_err': { en: 'Could not load the file list right now. Reload the page in a moment.', ar: 'مش قادرين نجيب قائمة الملفات دلوقت. حدّث الصفحة بعد لحظة.' },
    'files.open': { en: 'Open', ar: 'افتح' },
    'files.open_err': { en: 'Could not open the file.', ar: 'مش قادر أفتح الملف.' },
    'files.opens_in_site': { en: 'Opens in the site', ar: 'بيفتح جوه الموقع' },
    'files.download': { en: 'Download', ar: 'تحميل' },
    'agent.ask_ph': { en: 'Ask the assistant...', ar: 'اسأل المساعد...' },
    'agent.ask_aria': { en: 'Your message', ar: 'رسالتك' },
    'home.cat.academic.title': { en: 'Academic', ar: 'الدراسة' },
    'home.cat.academic.text': { en: 'Lectures, sections, study materials, schedules and more.', ar: 'المحاضرات والسكاشن والملفات والجداول وغيرها.' },
    'home.cat.research.title': { en: 'Research', ar: 'البحث العلمي' },
    'home.cat.research.text': { en: 'Discover research opportunities, projects and scientific resources.', ar: 'فرص بحثية ومشاريع ومصادر علمية.' },
    'home.cat.scholarships.title': { en: 'Scholarships', ar: 'المنح' },
    'home.cat.scholarships.text': { en: 'Fully and partly funded bachelor\'s, master\'s and PhD scholarships abroad, from official sources.', ar: 'منح بكالوريوس وماجستير ودكتوراه بالخارج، كاملة أو جزئية، من مصادر رسمية.' },
    'home.cat.opportunities.title': { en: 'Opportunities', ar: 'الفرص' },
    'home.cat.opportunities.text': { en: 'Internships, scholarships, competitions and scientific events.', ar: 'تدريب ومنح ومسابقات وفعاليات علمية.' },
    'home.cat.news.title': { en: 'News', ar: 'الأخبار' },
    'home.cat.news.text': { en: 'Latest announcements, faculty news and upcoming events.', ar: 'آخر الإعلانات وأخبار الكلية والفعاليات القادمة.' },
    'home.cat.tools.title': { en: 'Tools', ar: 'الأدوات' },
    'home.cat.tools.text': { en: 'Academic calculator, scientific software hub and smart student services.', ar: 'حاسبة التقدير ومكتبة البرامج العلمية وخدمات ذكية للطلاب.' },
    'sch.day_1': { en: 'Monday', ar: 'الاثنين' },
    'sch.day_2': { en: 'Tuesday', ar: 'الثلاثاء' },
    'sch.day_3': { en: 'Wednesday', ar: 'الأربعاء' },
    'sch.day_4': { en: 'Thursday', ar: 'الخميس' },
    'sch.day_5': { en: 'Friday', ar: 'الجمعة' },
    'sch.day_6': { en: 'Saturday', ar: 'السبت' },
    'sch.day_7': { en: 'Sunday', ar: 'الأحد' },
    'sch.k_lecture': { en: 'Lecture', ar: 'محاضرة' },
    'sch.k_section': { en: 'Section', ar: 'سكشن' },
    'sch.k_lab': { en: 'Lab', ar: 'معمل' },
    'sch.t_lecture': { en: 'Lecture schedule', ar: 'جدول المحاضرات' },
    'sch.t_exam': { en: 'Exam schedule', ar: 'جدول الامتحانات' },
    'sch.blurb_physics': { en: 'Scholarships in physics, nuclear physics and theoretical physics.', ar: 'منح في الفيزياء والفيزياء النووية والفيزياء النظرية.' },
    'sch.blurb_math': { en: 'Scholarships in pure and applied mathematics and modelling.', ar: 'منح في الرياضيات البحتة والتطبيقية والنمذجة.' },
    'sch.blurb_chemistry': { en: 'Scholarships in chemistry, theoretical chemistry and computational chemistry.', ar: 'منح في الكيمياء والكيمياء النظرية والكيمياء الحسابية.' },
    'sch.blurb_astromet': { en: 'Scholarships in astronomy, astrophysics, and atmospheric and Earth sciences.', ar: 'منح في الفلك والفيزياء الفلكية وعلوم الغلاف الجوي وعلوم الأرض.' },
    'sch.blurb_geology': { en: 'Scholarships in geology and Earth resources.', ar: 'منح في الجيولوجيا وموارد الأرض.' },
    'sch.blurb_zoology': { en: 'Scholarships in animal science, biodiversity and genomics.', ar: 'منح في علوم الحيوان والتنوع البيولوجي والجينوميات.' },
    'sch.blurb_botmicro': { en: 'Scholarships in plant science, crops and microbiology.', ar: 'منح في علوم النبات والمحاصيل والأحياء الدقيقة.' },
    'sch.lvl_bachelor': { en: 'Bachelor', ar: 'بكالوريوس' },
    'sch.lvl_master': { en: 'Master', ar: 'ماجستير' },
    'sch.lvl_phd': { en: 'PhD', ar: 'دكتوراه' },
    'sch.lvl_diploma': { en: 'Postgraduate diploma', ar: 'دبلومة دراسات عليا' },
    'sch.lvl_research': { en: 'Research', ar: 'بحثي' },
});

/* دخول «الدراسة» الأوتوماتيكي: رسالة أول خطوة ناقصة في بيانات الطالب. */
Object.assign(STRINGS, {
    'study.notice.faculty': { en: 'Your academic data is incomplete. Choose your faculty first, and we will take you straight to your own track from then on.', ar: 'بياناتك الأكاديمية ناقصة. اختار كليتك الأول، ومن بعدها هنجيبك على شعبتك على طول.' },
    'study.notice.dept': { en: 'Your academic data is incomplete. Choose your department (or programme) first, and we will take you straight to your own track from then on.', ar: 'بياناتك الأكاديمية ناقصة. اختار قسمك (أو برنامجك) الأول، ومن بعدها هنجيبك على شعبتك على طول.' },
    'study.notice.year': { en: 'Your academic data is incomplete. Choose your academic year first, and we will take you straight to your own track from then on.', ar: 'بياناتك الأكاديمية ناقصة. اختار سنتك الدراسية الأول، ومن بعدها هنجيبك على شعبتك على طول.' },
    'study.notice.track': { en: 'Choose your track so we can open it for you automatically next time.', ar: 'اختار شعبتك عشان نفتحهالك أوتوماتيك المرة الجاية.' },
    'study.notice.update': { en: 'Update my data', ar: 'حدّث بياناتي' },
});

Object.assign(STRINGS, {
    'study.browse_faculties': { en: 'Browse other faculties', ar: 'تصفح كليات تانية' },
});

/* تدريب المصطلحات ولوحة الصدارة. */
Object.assign(STRINGS, {
    'tq.kicker': { en: 'TERM PRACTICE', ar: 'تدريب المصطلحات' },
    'tq.title': { en: 'A term a day', ar: 'مصطلح النهاردة' },
    'tq.lead': { en: 'Questions come from the platform dictionary, the terms your subjects already use. Correct answer: 10 points. A wrong answer still gives you 2, and the term comes back later until it sticks.', ar: 'الأسئلة من معجم المنصة نفسه، من مصطلحات موادك. الإجابة الصح بـ١٠ نقط، والغلط بياخد ٢ برضه، والمصطلح بيرجعلك بعدين لحد ما يثبت.' },
    /* نسخة قصيرة من شرح صفحة السؤال، جاهزة للنشر لما صاحب المنصة يقرر:
       بتستبدل t('tq.lead') بـ t('tq.lead_short') في TermReview.tsx. */
    'tq.lead_short': { en: 'Correct answer: 10 points. A wrong answer gives 2, and the term comes back later.', ar: 'الإجابة الصح بـ١٠ نقط، والغلط بياخد ٢، والمصطلح بيرجعلك بعدين.' },
    'tq.guest': { en: 'Sign in to answer and keep your points on your account.', ar: 'سجل دخولك تجاوب وتخلي نقطك محفوظة على حسابك.' },
    'tq.signin': { en: 'Sign in', ar: 'سجل الدخول' },
    'tq.loading': { en: 'Loading…', ar: 'بيحمّل…' },
    'tq.load_fail': { en: 'The question did not load. Check your connection and try again.', ar: 'السؤال مفتحش. اتأكد من النت وجرّب تاني.' },
    'tq.save_fail': { en: 'Your answer was not saved. Check your connection and try again.', ar: 'إجابتك ماتحفظتش. اتأكد من النت وجرّب تاني.' },
    'tq.empty': { en: 'Nothing is due for you right now. Come back later and a new term will be waiting.', ar: 'مفيش مصطلح مستحق عليك دلوقتي. ارجع بعدين وهتلاقي مصطلح جديد مستنيك.' },
    'tq.total': { en: 'Points:', ar: 'النقط:' },
    'tq.week': { en: 'This week:', ar: 'الأسبوع ده:' },
    'tq.answered': { en: 'Answered:', ar: 'جاوبت:' },
    'tq.correct': { en: 'Correct:', ar: 'صح:' },
    'tq.pick_ar': { en: 'Choose the Arabic term', ar: 'اختار المصطلح العربي' },
    'tq.pick_en': { en: 'Choose the English term', ar: 'اختار المصطلح الإنجليزي' },
    'tq.right': { en: 'Correct', ar: 'صح' },
    'tq.wrong': { en: 'Not this time', ar: 'مش المرة دي' },
    'tq.plus': { en: '+{n} points', ar: '+{n} نقط' },
    'tq.partial': { en: '+{n} points for trying', ar: '+{n} نقط على المحاولة' },
    'tq.total_now': { en: 'Your total is now {n}', ar: 'مجموعك بقى {n}' },
    'tq.the_term': { en: 'The term:', ar: 'المصطلح:' },
    'tq.next': { en: 'Next question', ar: 'سؤال تاني' },
    'tq.hint': { en: 'Pick one answer.', ar: 'اختار إجابة واحدة.' },
    'tq.you': { en: ' (you)', ar: ' (انت)' },
    'tq.none': { en: 'Nobody has points here yet.', ar: 'محدش جمع نقط هنا لسه.' },
    'tq.card_h': { en: 'Term practice', ar: 'تدريب المصطلحات' },
    'tq.card_line': { en: '{total} points in total, {week} of them this week. You answered {answered} questions and got {correct} right.', ar: '{total} نقطة إجمالًا، منهم {week} الأسبوع ده. جاوبت {answered} سؤال وصح منهم {correct}.' },
    'tq.card_start': { en: 'Answer a term', ar: 'جاوب مصطلح' },
    'tq.card_board': { en: 'Leaderboard', ar: 'لوحة الصدارة' },
    'tq.entry': { en: 'Practise these terms', ar: 'اتدرّب على المصطلحات دي' },
    'tq.board_title': { en: 'Term practice leaderboard', ar: 'لوحة صدارة المصطلحات' },
    'tq.board_lead': { en: 'Two rankings for the whole platform, not for one department: this week and all time. Names are real account names.', ar: 'ترتيبين على مستوى المنصة كلها، مش قسم واحد: الأسبوع ده وكل الوقت. الأسماء أسماء حسابات حقيقية.' },
    'tq.board_week': { en: 'This week', ar: 'الأسبوع ده' },
    'tq.board_week_note': { en: 'Starts from zero every Saturday at midnight, Cairo time.', ar: 'بيبدأ من الصفر كل سبت ١٢ بالليل بتوقيت القاهرة.' },
    'tq.board_all': { en: 'All time', ar: 'كل الوقت' },
    'tq.board_all_note': { en: 'Every point since the practice started.', ar: 'كل نقطة من أول ما التدريب بدأ.' },
    'tq.board_rules': { en: 'A correct answer gives 10 points and a wrong one gives 2. Points are never taken away. The board shows the top 20.', ar: 'الإجابة الصح بـ١٠ نقط والغلط بـ٢. النقط مابتتشالش أبدًا. اللوحة بتعرض أعلى ٢٠.' },
});
