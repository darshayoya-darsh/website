/* Every user-facing string in one place, in both languages.
   Keys are grouped by area. Arabic is written as Arabic, not translated word for word:
   scientific terms use the standard Arabic term with the English in brackets where a
   student would search for it. Official names (faculties, departments, programmes,
   courses) never come from here; they stay as they are in both languages. */
import type { Lang } from './i18n';

type Row = Record<Lang, string>;
export const STRINGS: Record<string, Row> = {
    /* ---------- navigation and header ---------- */
    'nav.home': { en: 'Home', ar: 'الرئيسية' },
    'nav.academic': { en: 'Academic', ar: 'الدراسة' },
    'nav.tools': { en: 'Tools', ar: 'الأدوات' },
    'nav.research': { en: 'Research', ar: 'البحث العلمي' },
    'nav.scholarships': { en: 'Scholarships', ar: 'المنح' },
    'nav.experiences': { en: 'Experiences', ar: 'التجارب' },
    'nav.opportunities': { en: 'Opportunities', ar: 'الفرص' },
    'nav.news': { en: 'News', ar: 'الأخبار' },
    'nav.community': { en: 'Community', ar: 'المجتمع' },
    'nav.about': { en: 'About', ar: 'عن المنصة' },
    'nav.faq': { en: 'FAQ', ar: 'الأسئلة الشائعة' },
    'nav.contact': { en: 'Contact Us', ar: 'تواصل معنا' },
    'nav.report': { en: 'Report an Issue', ar: 'أبلغ عن مشكلة' },
    'nav.suggestions': { en: 'Suggestions', ar: 'المقترحات' },

    'header.brand_sub': { en: 'The Student Platform for the Faculty of Science', ar: 'منصة طلاب كلية العلوم' },
    'header.search': { en: 'Search everything', ar: 'ابحث في كل المنصة' },
    'header.assistant': { en: 'AZU Science smart assistant', ar: 'المساعد الذكي للمنصة' },
    'header.notifications': { en: 'Notifications', ar: 'الإشعارات' },
    'header.menu': { en: 'Menu', ar: 'القائمة' },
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
    'lang.group': { en: 'Language', ar: 'اللغة' },

    /* ---------- footer ---------- */
    'footer.quick': { en: 'Quick Links', ar: 'روابط سريعة' },
    'footer.support': { en: 'Support', ar: 'الدعم' },
    'footer.follow': { en: 'Follow Us', ar: 'تابعنا' },
    'footer.soon': { en: 'Soon', ar: 'قريبًا' },
    'footer.line': { en: 'Together for a brighter scientific future.', ar: 'معًا من أجل مستقبل علمي أكثر إشراقًا.' },
    'footer.motto': { en: 'Science Creates Possibilities — AZU Science', ar: 'العلم يصنع الإمكانيات — AZU Science' },

    /* ---------- home ---------- */
    'home.eyebrow': { en: 'AL-AZHAR UNIVERSITY', ar: 'جامعة الأزهر' },
    'home.sub': { en: 'The Student Platform for the Faculty of Science', ar: 'منصة طلاب كلية العلوم' },
    'home.text': { en: 'Everything you need for your studies, research, opportunities and student life, in one place.', ar: 'كل ما تحتاجه في الدراسة والبحث العلمي والفرص والحياة الجامعية، في مكان واحد.' },
    'home.explore': { en: 'Explore Platform', ar: 'استكشف المنصة' },
    'home.login': { en: 'Student Login', ar: 'دخول الطالب' },
    'home.scroll': { en: 'Scroll Down', ar: 'انزل للأسفل' },
    'home.quote': { en: '“Science today A brighter tomorrow.”', ar: '«العلم اليوم… غدًا أكثر إشراقًا.»' },
    'home.kicker_explore': { en: 'EXPLORE', ar: 'استكشف' },
    'home.explore_title': { en: 'What are you looking for?', ar: 'ما الذي تبحث عنه؟' },
    'home.explore_lead': { en: 'Access everything you need with just one click.', ar: 'كل ما تحتاجه بضغطة واحدة.' },
    'home.words': { en: 'STUDY · RESEARCH · GROW · BELONG', ar: 'ادرس · ابحث · تعلَّم · انتمِ' },
    'home.cat.academic.title': { en: 'Academic', ar: 'الدراسة' },
    'home.cat.academic.text': { en: 'Lectures, sections, study materials, schedules and more.', ar: 'المحاضرات والسكاشن والملفات والجداول وغيرها.' },
    'home.cat.research.title': { en: 'Research', ar: 'البحث العلمي' },
    'home.cat.research.text': { en: 'Discover research opportunities, projects and scientific resources.', ar: 'فرص بحثية ومشاريع ومصادر علمية.' },
    'home.cat.scholarships.title': { en: 'Scholarships', ar: 'المنح' },
    'home.cat.scholarships.text': { en: 'Fully and partly funded master\'s and PhD scholarships abroad, from official sources.', ar: 'منح ماجستير ودكتوراه بالخارج، كاملة أو جزئية، من مصادر رسمية.' },
    'home.cat.opportunities.title': { en: 'Opportunities', ar: 'الفرص' },
    'home.cat.opportunities.text': { en: 'Internships, scholarships, competitions and scientific events.', ar: 'تدريب ومنح ومسابقات وفعاليات علمية.' },
    'home.cat.news.title': { en: 'News', ar: 'الأخبار' },
    'home.cat.news.text': { en: 'Latest announcements, faculty news and upcoming events.', ar: 'آخر الإعلانات وأخبار الكلية والفعاليات القادمة.' },
    'home.cat.tools.title': { en: 'Tools', ar: 'الأدوات' },
    'home.cat.tools.text': { en: 'Academic calculator, scientific software hub and smart student services.', ar: 'حاسبة التقدير ومكتبة البرامج العلمية وخدمات ذكية للطلاب.' },
    'home.stat.faculties': { en: 'Faculties', ar: 'كليات' },
    'home.stat.departments': { en: 'Departments', ar: 'أقسام' },
    'home.stat.scholarships': { en: 'Verified Scholarships', ar: 'منحة موثقة' },
    'home.news_kicker': { en: 'LATEST UPDATES', ar: 'آخر التحديثات' },
    'home.news_title': { en: 'News & Announcements', ar: 'الأخبار والإعلانات' },
    'home.news_lead': { en: 'Stay informed with the latest news from the faculty and our team.', ar: 'تابع آخر أخبار الكلية والفريق.' },
    'home.view_all_news': { en: 'View All News', ar: 'كل الأخبار' },
    'home.no_news': { en: 'No news has been published yet. Official platform announcements will appear here as soon as they are issued.', ar: 'لم يُنشر أي خبر بعد. ستظهر إعلانات المنصة الرسمية هنا بمجرد صدورها.' },
    'home.read_more': { en: 'Read More', ar: 'اقرأ المزيد' },
    'home.news_photo': { en: 'News image, coming soon', ar: 'صورة الخبر، قريبًا' },
    'home.about_kicker': { en: 'ABOUT US', ar: 'عن المنصة' },
    'home.about_title': { en: 'Built by Students. For Students.', ar: 'بناها الطلاب… للطلاب.' },
    'home.about_text': { en: 'AZU Science is a student-driven platform created to make academic life at the Faculty of Science easier, more connected, and more accessible.', ar: 'AZU Science منصة بناها الطلاب لتجعل الحياة الدراسية في كلية العلوم أسهل وأكثر ترابطًا وأقرب للجميع.' },
    'home.about_cta': { en: 'Meet the Team', ar: 'تعرَّف على الفريق' },
    'home.about_quote': { en: '“Knowledge — builds nations.”', ar: '«بالعلم… تُبنى الأمم.»' },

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
    'gate.choose': { en: 'Choose…', ar: 'اختر…' },
    'gate.choose_faculty_first': { en: 'Choose the faculty first', ar: 'اختر الكلية أولًا' },
    'gate.core_department': { en: 'Core department', ar: 'قسم أساسي' },
    'gate.special_programme': { en: 'Special programme', ar: 'برنامج مميز' },
    'gate.err.faculty': { en: 'Choose the faculty.', ar: 'اختر الكلية.' },
    'gate.err.year': { en: 'Choose the academic year.', ar: 'اختر السنة الدراسية.' },
    'gate.err.dept': { en: 'Choose the department or programme.', ar: 'اختر القسم أو البرنامج.' },
    'gate.err.track': { en: 'Choose your track.', ar: 'اختر شعبتك.' },
    'gate.err.choose_all': { en: 'Choose the faculty, the department or program, and the year.', ar: 'اختر الكلية والقسم أو البرنامج والسنة.' },
    'gate.save_failed': { en: 'Could not save. Try again.', ar: 'تعذّر الحفظ. جرّب مرة أخرى.' },
    'gate.suspended': { en: 'This account is suspended. Contact us if you think this is a mistake.', ar: 'هذا الحساب موقوف. تواصل معنا لو كان ده خطأ.' },

    /* ---------- sign in and sign up ---------- */
    'auth.student_account': { en: 'STUDENT ACCOUNT', ar: 'حساب طالب' },
    'auth.signin_title': { en: 'Sign in', ar: 'تسجيل الدخول' },
    'auth.tab_signin': { en: 'Sign in', ar: 'دخول' },
    'auth.tab_new': { en: 'New account', ar: 'حساب جديد' },
    'auth.email': { en: 'Email', ar: 'البريد الإلكتروني' },
    'auth.password': { en: 'Password', ar: 'كلمة السر' },
    'auth.signin': { en: 'Sign in', ar: 'دخول' },
    'auth.forgot': { en: 'Forgot password?', ar: 'نسيت كلمة السر؟' },
    'auth.terms': { en: 'By signing up you agree that your email is used only to create your account on the platform.', ar: 'بالتسجيل أنت توافق على استخدام إيميلك لإنشاء حسابك على المنصة فقط.' },

    /* ---------- common ---------- */
    'common.save': { en: 'Save', ar: 'حفظ' },
    'common.cancel': { en: 'Cancel', ar: 'إلغاء' },
    'common.close': { en: 'Close', ar: 'إغلاق' },
    'common.delete': { en: 'Delete', ar: 'حذف' },
    'common.back': { en: 'Back', ar: 'رجوع' },
    'common.loading': { en: 'One moment…', ar: 'لحظة…' },
    'common.try_again': { en: 'Something went wrong. Try again.', ar: 'حدث خطأ. جرّب مرة أخرى.' },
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
    'acad.special_depts': { en: 'Distinguished programs', ar: 'البرامج المميزة' },
});
Object.assign(STRINGS, {
    'acad.special_text': { en: 'Credit-hour programs taught in English.', ar: 'برامج بالساعات المعتمدة تُدرَّس بالإنجليزية.' },
    'acad.special_count': { en: '{n} credit-hour programs taught in English.', ar: '{n} برامج بالساعات المعتمدة تُدرَّس بالإنجليزية.' },
    'acad.coming_soon': { en: 'Coming soon.', ar: 'قريبًا.' },
    'acad.basic_kicker': { en: 'BASIC DEPARTMENTS', ar: 'الأقسام الأساسية' },
    'acad.choose_dept': { en: 'Choose your department to reach the years and specializations.', ar: 'اختر قسمك للوصول إلى السنوات والشعب.' },
    'acad.provisional': { en: 'Provisional structure', ar: 'هيكل مبدئي' },
    'acad.closed_kicker': { en: 'TEMPORARILY CLOSED', ar: 'مغلق مؤقتًا' },
    'acad.closed_title': { en: 'Department temporarily unavailable', ar: 'القسم غير متاح مؤقتًا' },
    'acad.closed_text': { en: 'This department is not available right now. Go back to the home page or try again later.', ar: 'هذا القسم غير متاح حاليًا. ارجع إلى الصفحة الرئيسية أو جرّب لاحقًا.' },
});
Object.assign(STRINGS, {
    'acad.special_kicker': { en: 'SPECIAL PROGRAMS', ar: 'البرامج المميزة' },
    'acad.special_program': { en: 'SPECIAL PROGRAM', ar: 'برنامج مميز' },
    'acad.program_title': { en: 'Program: {name}', ar: 'برنامج: {name}' },
    'acad.dept_title': { en: 'Department: {name}', ar: 'قسم: {name}' },
    'acad.choose_year': { en: 'Choose the academic year.', ar: 'اختر السنة الدراسية.' },
    'acad.available': { en: 'Available', ar: 'متاح' },
    'acad.soon_tag': { en: 'Soon', ar: 'قريبًا' },
    'acad.study_language': { en: 'Study language', ar: 'لغة الدراسة' },
    'acad.credit_hours': { en: 'Credit hours', ar: 'الساعات المعتمدة' },
    'acad.degree': { en: 'Degree', ar: 'الدرجة' },
    'acad.duration': { en: 'Duration', ar: 'المدة' },
});
Object.assign(STRINGS, {
    'acad.why': { en: 'Why choose this program?', ar: 'لماذا هذا البرنامج؟' },
    'acad.gains': { en: 'What you gain', ar: 'ما ستكسبه' },
    'acad.all_special': { en: 'All distinguished programs', ar: 'كل البرامج المميزة' },
    'acad.compare_kicker': { en: 'COMPARE', ar: 'قارن' },
    'acad.official': { en: 'Faculty', ar: 'الكلية' },
    'acad.track': { en: 'Track: {name}', ar: 'الشعبة: {name}' },
    'acad.year_kicker': { en: 'YEAR {n}', ar: 'السنة {n}' },
});
Object.assign(STRINGS, {
    'acad.program_label': { en: 'Program: ', ar: 'برنامج: ' },
    'acad.dept_label': { en: 'Department: ', ar: 'قسم: ' },
    'acad.year_term': { en: 'YEAR {n}', ar: 'السنة {n}' },
    'acad.term': { en: 'TERM {n}', ar: 'الترم {n}' },
    'acad.back_year': { en: 'Back to {name}', ar: 'رجوع إلى {name}' },
    'acad.back_tracks': { en: 'Back to {name} tracks', ar: 'رجوع إلى شعب {name}' },
    'acad.track_label': { en: 'Track: ', ar: 'الشعبة: ' },
});
Object.assign(STRINGS, { 'nav.main': { en: 'Main', ar: 'التنقل الرئيسي' } });
Object.assign(STRINGS, {
    'track.notice_a': { en: 'You have not chosen your track yet. You can carry on as normal, and pick your track from the ', ar: 'لم تختر شعبتك بعد. يمكنك المتابعة كالمعتاد، واختيار شعبتك من صفحة ' },
    'track.notice_b': { en: ' page whenever you like.', ar: ' في أي وقت تشاء.' },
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
    'home.news_empty': { en: 'No news has been published yet.', ar: 'لا توجد أخبار منشورة بعد.' },
    'home.photo_label': { en: 'News image', ar: 'صورة الخبر' },
    'home.about_kicker': { en: 'ABOUT US', ar: 'من إحنا' },
    'home.about_title': { en: 'Built by Students. For Students.', ar: 'عمل طلاب… لطلاب.' },
    'home.about_text': { en: 'AZU Science is a student-driven platform created to make academic life at the Faculty of Science easier and more connected.', ar: 'AZU Science منصة من الطلاب، هدفها تخلي الحياة الدراسية في كلية العلوم أسهل وأكثر ترابطًا.' },
    'home.about_cta': { en: 'Meet the Team', ar: 'تعرّف على الفريق' },
    'home.quote_hero': { en: 'Science today, a brighter tomorrow.', ar: 'العلم النهارده… وغدًا أفضل.' },
    'home.quote_about': { en: 'Knowledge builds nations.', ar: 'بالعلم تُبنى الأمم.' },
    'footer.tag': { en: 'The Student Platform for the Faculty of Science, Al-Azhar University', ar: 'منصة طلاب كلية العلوم، جامعة الأزهر' },
});
Object.assign(STRINGS, {
    'year.1': { en: 'First year', ar: 'السنة الأولى' },
    'year.2': { en: 'Second year', ar: 'السنة الثانية' },
    'year.3': { en: 'Third year', ar: 'السنة الثالثة' },
    'year.4': { en: 'Fourth year', ar: 'السنة الرابعة' },
    'term.1': { en: 'First term', ar: 'الترم الأول' },
    'term.2': { en: 'Second term', ar: 'الترم الثاني' },
});
Object.assign(STRINGS, {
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
    'about.kicker': { en: 'ABOUT US', ar: 'عن المنصة' },
    'about.title': { en: 'Built by Students. For Students.', ar: 'عمل طلاب… لطلاب.' },
    'about.intro': { en: 'AZU Science is a student platform built to make academic life easier in the Faculties of Science at Al-Azhar University.', ar: 'AZU Science منصة طلابية هدفها تخلي الحياة الدراسية أسهل في كليات العلوم بجامعة الأزهر.' },
    'about.founder': { en: 'Founder of the platform', ar: 'مؤسس المنصة' },
    'about.photo_alt': { en: 'Mustafa Mahmoud, founder of AZU Science', ar: 'مصطفى محمود، مؤسس AZU Science' },
    'p404.title': { en: 'Page Not Found', ar: 'الصفحة غير موجودة' },
    'p404.text': { en: 'Page not found.', ar: 'الصفحة غير موجودة.' },
    'p404.back': { en: 'Back to home', ar: 'رجوع للرئيسية' },
    'community.title': { en: 'Community', ar: 'المجتمع' },
});
Object.assign(STRINGS, {
    'cmt.title': { en: 'Comments and feedback', ar: 'تعليقات وملاحظات' },
    'cmt.lead': { en: 'If you have an opinion or a note on the platform, write it here. Comments appear immediately, and only signed-in users can post.', ar: 'لو عندك رأي أو ملاحظة على المنصة، اكتبها هنا. التعليقات بتظهر فورًا، والمستخدمين المسجلين بس هما اللي يقدروا يكتبوا.' },
    'cmt.closed': { en: 'Comments are closed right now.', ar: 'التعليقات مقفولة حاليًا.' },
    'cmt.label': { en: 'Your comment', ar: 'تعليقك' },
    'cmt.ph': { en: 'Write your opinion or note...', ar: 'اكتب رأيك أو ملاحظتك...' },
    'cmt.post': { en: 'Post comment', ar: 'انشر التعليق' },
    'cmt.posting': { en: 'Posting...', ar: 'جاري النشر...' },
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
