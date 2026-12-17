/* دليل المنصة — نص واحد لكل صفحة وأداة، عربي وإنجليزي.
   المساعد بياخد منه الصفحة اللي الطالب واقف عليها عشان يجاوب عن الصفحة دي بالتحديد،
   ولو السؤال مش موجود في الدليل بيقولها صريحة بدل ما يخترع. */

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

const e = (route: string, keys: string[], ar: HelpText, en: HelpText): HelpEntry => ({ route, keys, ar, en });

export const HELP: HelpEntry[] = [
    e('/', ['الرئيسية', 'home', 'تسجيل الدخول', 'sign in'], {
        title: 'الصفحة الرئيسية',
        what: 'نقطة البداية: تسجيل الدخول أو إنشاء حساب، وبعدها الوصول لكل حاجة في المنصة.',
        steps: ['اكتب إيميلك وكلمة السر واضغط «تسجيل الدخول»', 'لو حسابك جديد اختار تبويب «حساب جديد» واملأ كليتك وقسمك وسنتك', 'لو نسيت كلمة السر اضغط «نسيت كلمة السر؟» وهيوصلك كود على إيميلك'],
        mistakes: ['تسجيل الدخول بإيميل مش متأكد منه', 'كتابة كلمة السر بمسافة في الآخر', 'محاولة الدخول قبل تأكيد الإيميل لو التأكيد مطلوب'],
        fix: 'لو ظهرت رسالة «محاولات كتير» استنى دقيقة وجرّب تاني، ولو الحساب مش راضي يدخل استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'Home page',
        what: 'The starting point: sign in or create an account, then reach everything on the platform.',
        steps: ['Type your email and password and press "Sign in"', 'If the account is new, open "New account" and fill in your faculty, department and year', 'If you forgot the password, press "Forgot password?" and a code is sent to your email'],
        mistakes: ['Signing in with an unconfirmed email', 'A trailing space in the password', 'Trying to sign in before confirming the email when confirmation is required'],
        fix: 'If you see "too many attempts", wait a minute and try again; if the account still will not sign in, use "Report a problem".',
    }),

    e('/signin', ['دخول', 'تسجيل', 'signin', 'login'], {
        title: 'تسجيل الدخول',
        what: 'صفحة الدخول وإنشاء الحساب واستعادة كلمة السر.',
        steps: ['اختار التبويب الصح: تسجيل الدخول أو حساب جديد', 'اكتب الإيميل وكلمة السر', 'لو الموقع طلب صندوق «أنا مش روبوت» علّم عليه الأول'],
        mistakes: ['الإيميل مكتوب بمسافة في آخره', 'كلمة سر فيها حروف كبيرة/صغيرة مختلفة عن اللي اتسجلت', 'صندوق التحقق مش متعلّم'],
        fix: 'لو التنزيل أو الدخول مش مكمل، جرّب تحديث الصفحة أو افتحها في كروم بدل متصفح التطبيقات.',
    }, {
        title: 'Sign in',
        what: 'Sign in, create an account, or recover a password.',
        steps: ['Pick the right tab: sign in or new account', 'Enter the email and password', 'If the "I am human" box appears, complete it first'],
        mistakes: ['A trailing space in the email', 'A password typed with different capitals than registered', 'The verification box not completed'],
        fix: 'If nothing completes, refresh the page or open it in Chrome rather than an in-app browser.',
    }),

    e('/account', ['حسابي', 'بياناتي', 'account', 'profile'], {
        title: 'حسابي',
        what: 'بيانات حسابك: الاسم، الكلية، القسم، السنة، والشعبة، وكلمة السر.',
        steps: ['افتح «حسابي» من القائمة', 'عدّل البيانات واضغط حفظ', 'لتغيير كلمة السر اكتب كلمة السر الحالية والجديدة'],
        mistakes: ['تغيير السنة أو القسم من غير ما تعرف إن ده بيغيّر المقررات اللي بتظهرلك', 'نسيان كلمة السر الحالية قبل التغيير'],
        fix: 'لو التغيير مش بيتحفظ، سجّل خروج ودخول تاني وجرّب، ولو المشكلة مستمرة استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'My account',
        what: 'Your account details: name, faculty, department, year, track and password.',
        steps: ['Open "My account" from the menu', 'Edit the details and save', 'To change the password, enter the current one and the new one'],
        mistakes: ['Changing year or department without knowing it changes which courses appear', 'Forgetting the current password before changing it'],
        fix: 'If the change does not save, sign out and in again; if it persists, use "Report a problem".',
    }),

    e('/academic', ['الدراسة', 'المقررات', 'اللائحة', 'academic', 'courses'], {
        title: 'الدراسة واللائحة',
        what: 'شجرة الكليات والأقسام والسنين والترمات، وكل مقرر بصفحته وملفاته.',
        steps: ['اختار الكلية ثم القسم', 'اختار السنة ثم الترم', 'اختار المقرر عشان تشوف ملفاته: محاضرات، سكاشن، امتحانات'],
        mistakes: ['الدخول من غير تسجيل، فالصفحة بترجّعك للرئيسية', 'اختيار شعبة غلط فتظهر مقررات مش بتاعتك'],
        fix: 'لو صفحة المقرر فاضية يبقى الملفات لسه متنزلتش، ولو ظهرت صفحة «غير موجود» ارجع خطوة واختار المقرر من الشبكة.',
    }, {
        title: 'Study and the bylaws',
        what: 'The tree of faculties, departments, years and terms, with a page and files for every course.',
        steps: ['Choose the faculty, then the department', 'Choose the year, then the term', 'Choose the course to see its files: lectures, sections, exams'],
        mistakes: ['Browsing while signed out, which sends you back to the home page', 'Choosing the wrong track, so courses that are not yours appear'],
        fix: 'An empty course page means its files are not uploaded yet; a "not found" page means going back a step and picking the course from the grid.',
    }),

    e('/tools', ['الأدوات', 'tools'], {
        title: 'الأدوات',
        what: 'كل الأدوات في مكان واحد: حاسبة، راسم الدوال، الميكروسكوب، التلسكوب، المعجم، الجدول، المخطط، ملفات العرض وغيرها.',
        steps: ['افتح «الأدوات» من القائمة', 'اختار الأداة من الشبكة', 'كل أداة ليها صفحتها وشروحها'],
        mistakes: ['الخروج من الأداة من غير حفظ الشغل'],
        fix: 'لو أداة مش بتفتح، جرّب تحديث الصفحة، ولو المشكلة مستمرة استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'Tools',
        what: 'Every tool in one place: calculator, grapher, microscope, telescope, dictionary, schedule, planner, presentation maker and more.',
        steps: ['Open "Tools" from the menu', 'Pick a tool from the grid', 'Each tool has its own page and explanation'],
        mistakes: ['Leaving a tool without saving the work'],
        fix: 'If a tool does not open, refresh the page; if it persists, use "Report a problem".',
    }),

    e('/tools/microscope', ['ميكروسكوب', 'شرائح', 'عدسة', 'microscope', 'slides', 'lens'], {
        title: 'الميكروسكوب الافتراضي',
        what: 'شرائح حقيقية بترخيص حر تتفرج عليها بعدسات مختلفة، وتضغط على أي جزء يطلع اسمه.',
        steps: ['اختار الكورس أو ابحث باسم الشريحة', 'غيّر العدسة (٤×، ١٠×، ٤٠×، ١٠٠× زيت)', 'اضبط البؤرة بإيدك، ودوس على أي جزء يطلع اسمه', 'استخدم «اقفز للشريحة» للتنقل السريع، و«املأ العارض» لعرض الشريحة كاملة'],
        mistakes: ['الضغط على عدسة ما بتوافقش دقة الصورة فبتطلع مش واضحة', 'الخلط بين اسم الشريحة الحالي والاسم القديم', 'نسيان إن التكبير بيعتمد على دقة الصورة نفسها'],
        fix: 'لو صورة مش بتحمّل، جرّب تحديث الصفحة؛ ولو عدسة مش متاحة للشريحة يبقى الصورة أصغر من إنها تستحملها.',
    }, {
        title: 'Virtual microscope',
        what: 'Real freely licensed slides viewed through different objectives, with tap-to-name parts.',
        steps: ['Pick a course or search for the slide', 'Change the objective (4x, 10x, 40x, 100x oil)', 'Focus by hand, and tap any part to read its name', 'Use "jump to slide" to move quickly, and "fill the viewer" to see the whole slide'],
        mistakes: ['Choosing an objective the photo cannot support, which looks blurry', 'Confusing the current name with the former name', 'Forgetting that magnification depends on the photo resolution itself'],
        fix: 'If an image does not load, refresh the page; an unavailable objective means the photo is smaller than that magnification needs.',
    }),

    e('/tools/blood-count', ['عد خلايا الدم', 'شريحة عد', 'نيو باور', 'blood count', 'haemocytometer', 'neubauer'], {
        title: 'عدّ خلايا الدم (شريحة نيو باور)',
        what: 'عدّ خلايا الدم على صورة شريحة عد حقيقية، وحساب التركيز من العدّ والتخفيف.',
        steps: ['اختار بتعدّ إيه: كرات حمراء أو بيضاء أو صفائح', 'عُدّ الخلايا في المربعات المعلّمة بالضغط عليها', 'اكتب معامل التخفيف اللي استخدمته', 'اقرأ النتيجة والخطوات'],
        mistakes: ['عدّ خلية مرتين، أو نسيان خلية على الخط', 'استخدام معامل تخفيف مختلف عن اللي في المعمل', 'الخلط بين وضع كرات الدم الحمراء ووضع الصفائح'],
        fix: 'اضغط على الخلية تاني عشان تشيلها لو عدّيتها بالغلط، وامسح العدّ كله من الزرار لو محتاج تبدأ من الأول.',
    }, {
        title: 'Blood cell counting (Neubauer chamber)',
        what: 'Count blood cells on a real counting-chamber photograph and work out the concentration from the count and the dilution.',
        steps: ['Choose what you are counting: red cells, white cells or platelets', 'Count the cells inside the marked squares by tapping them', 'Enter the dilution factor you used', 'Read the result and the working'],
        mistakes: ['Counting a cell twice, or missing one that sits on a line', 'Using a different dilution from the one used in the lab', 'Confusing red-cell mode with platelet mode'],
        fix: 'Tap a counted cell again to remove it, and clear the whole count with the clear button when you need to start over.',
    }),

    e('/tools/sky', ['تلسكوب', 'السماء', 'النجوم', 'telescope', 'sky', 'stars'], {
        title: 'التلسكوب والسماء',
        what: 'سماء الليلة من مكانك، أجرام السماء وأسماؤها، قياس المسافات الزاوية، وجولات إرشادية.',
        steps: ['اختار مدينتك أو استخدم موقعك', 'اضغط على أي جرم يطلع اسمه وبياناته', 'استخدم «قياس» وتنقر على جسمين تقرأ الزاوية بينهم', 'جرّب وضع الرؤية الليلية في الضلمة'],
        mistakes: ['اختيار مدينة بعيدة فتطلع السماء مختلفة', 'توقّع رؤية الأجرام اللي تحت الأفق', 'قياس زاوية بين جسم ونجم قريب جدًا منه'],
        fix: 'لو قياس مش راضي يشتغل، اتأكد إنك اخترت جسمين مختلفين، ولو الصفحة تقلت في وضع الرؤية الليلية جرّب تقفله.',
    }, {
        title: 'Telescope and the sky',
        what: "Tonight's sky from your place, the objects and their names, angular measurement and guided tours.",
        steps: ['Pick your city or use your location', 'Tap any object to read its name and data', 'Use "measure" and tap two objects to read the angle between them', 'Try night vision in the dark'],
        mistakes: ['Picking a far-away city, which changes the sky', 'Expecting to see objects below the horizon', 'Measuring the angle between two objects that are almost the same point'],
        fix: 'If measuring will not start, make sure you picked two different objects; if the page feels heavy in night vision, switch it off.',
    }),

    e('/tools/deck', ['عرض تقديمي', 'بوربوينت', 'presentation', 'powerpoint', 'deck'], {
        title: 'صانع العروض التقديمية',
        what: 'تكتب العرض في المتصفح ويطلع ملف PowerPoint جاهز، من غير ما ترفع حاجة على السيرفر.',
        steps: ['اكتب عنوان العرض وبياناتك', 'ضيف الشرائح والنقط', 'اضغط «توليد ملف PowerPoint»', 'نزّل الملف من زرار «نزّل الملف»'],
        mistakes: ['الضغط على التوليد قبل كتابة العنوان', 'فتح الصفحة من جوه واتساب أو فيسبوك فالتنزيل مش بيبدأ', 'توقّع إن الملف بينزل لوحده على الموبايل'],
        fix: 'لو ظهرت «الملف جاهز» ومفيش تنزيل، اضغط «نزّل الملف» بنفسك؛ ولو الصفحة مفتوحة من جوه تطبيق، اضغط «افتح في المتصفح» وكمّل من كروم.',
    }, {
        title: 'Presentation maker',
        what: 'Write the deck in the browser and get a PowerPoint file, with nothing uploaded to a server.',
        steps: ['Enter the deck title and your details', 'Add slides and points', 'Press "Generate the PowerPoint file"', 'Download it with the "Download the file" button'],
        mistakes: ['Generating before typing a title', 'Opening the page inside WhatsApp or Facebook, where the download does not start', 'Expecting the file to download by itself on a phone'],
        fix: 'If it says the file is ready and nothing downloaded, press "Download the file" yourself; if the page is inside another app, press "Open in the browser" and finish in Chrome.',
    }),

    e('/tools/study', ['مساعد الدراسة', 'ملخص', 'study helper', 'summary', 'pack'], {
        title: 'مساعد الدراسة',
        what: 'ترفع مادة علمية فيطلع منها ملخص ونقط وأسئلة وكروت مراجعة، بنفس لغة المادة.',
        steps: ['ارفع ملف المادة أو الصق النص', 'اختار نوع المخرجات', 'استنى الحزمة واقرأها'],
        mistakes: ['رفع ملف كبير جدًا', 'ملف صور مش مقروء نصه', 'توقّع أسئلة بلغة مختلفة عن لغة المادة'],
        fix: 'لو الحزمة ما طلعتش، جرّب ملف أصغر أو نص أقل، ولو المشكلة مستمرة استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'Study helper',
        what: 'Upload material and get a summary, points, questions and revision cards, in the language of the material.',
        steps: ['Upload the material or paste the text', 'Choose the output you want', 'Wait for the pack and read it'],
        mistakes: ['Uploading a very large file', 'Uploading an image-only file with no readable text', 'Expecting questions in a different language from the material'],
        fix: 'If the pack does not build, try a smaller file or less text; if it persists, use "Report a problem".',
    }),

    e('/tools/schedule', ['جدول', 'المحاضرات', 'الامتحانات', 'schedule', 'timetable'], {
        title: 'الجدول',
        what: 'جدول المحاضرات والامتحانات لشعبتك، مع إمكانية تصديره.',
        steps: ['اختار كليتك وقسمك وسنتك', 'اختار محاضرات أو امتحانات', 'نزّل ملف الجدول أو صدّره'],
        mistakes: ['اختيار شعبة غلط', 'توقّع جدول لسنة لسه ما اتنزلش'],
        fix: 'لو الجدول فاضي، يبقى لسه ما اتنزلش لشعبتك؛ جرّب تاني بعدين أو استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'Schedule',
        what: 'The lecture and exam timetable for your cohort, with export.',
        steps: ['Pick your faculty, department and year', 'Choose lectures or exams', 'Download or export the timetable'],
        mistakes: ['Picking the wrong track', 'Expecting a timetable for a year that has not been published'],
        fix: 'An empty timetable means it has not been published for your cohort yet; check again later or use "Report a problem".',
    }),

    e('/tools/calculator', ['حاسبة', 'GPA', 'تقديرات', 'calculator'], {
        title: 'الحاسبة',
        what: 'حساب المعدل التراكمي والتقديرات من درجاتك.',
        steps: ['اكتب الدرجات والساعات المعتمدة', 'اضغط احسب', 'اقرأ المعدل والتقدير'],
        mistakes: ['كتابة الساعات بالعكس', 'نسيان مقرر'],
        fix: 'لو النتيجة مش منطقية راجع الساعات والدرجات؛ الحاسبة بتحسب اللي انت كتبته بالظبط.',
    }, {
        title: 'Calculator',
        what: 'Work out your GPA and grade from your marks.',
        steps: ['Enter marks and credit hours', 'Press calculate', 'Read the GPA and grade'],
        mistakes: ['Swapping the credit hours', 'Leaving a course out'],
        fix: 'If the result looks wrong, recheck the hours and marks; the calculator works out exactly what you entered.',
    }),

    e('/tools/grapher', ['راسم', 'الدوال', 'graph', 'plot'], {
        title: 'راسم الدوال',
        what: 'ترسم الدوال والعلاقات وتشوف شكلها.',
        steps: ['اكتب الدالة', 'اضغط ارسم', 'غيّر المدى لو محتاج'],
        mistakes: ['تعبير ناقص (قوس مش مقفول)', 'استخدام علامة غلط للضرب'],
        fix: 'لو ظهرت رسالة إن التعبير ناقص، اقفل الأقواس وكمّل التعبير وجرّب تاني.',
    }, {
        title: 'Grapher',
        what: 'Plot functions and relations and see their shape.',
        steps: ['Type the function', 'Press plot', 'Change the range if needed'],
        mistakes: ['An incomplete expression such as an unclosed bracket', 'Using the wrong symbol for multiplication'],
        fix: 'If it says the expression is incomplete, close the brackets and try again.',
    }),

    e('/tools/lab', ['معمل', 'تجارب', 'lab'], {
        title: 'المعمل الافتراضي',
        what: 'تجارب ومحاكاة للخطوات العملية.',
        steps: ['اختار التجربة', 'امشي على الخطوات بالترتيب', 'اقرأ الملاحظة في كل خطوة'],
        mistakes: ['تخطي خطوة فالناتج يطلع غلط'],
        fix: 'لو خطوة مش بتفتح، ارجع للخطوة اللي قبلها وكمّل بالترتيب.',
    }, {
        title: 'Virtual lab',
        what: 'Experiments and simulations of the practical steps.',
        steps: ['Pick the experiment', 'Go through the steps in order', 'Read the note at each step'],
        mistakes: ['Skipping a step, which makes the result wrong'],
        fix: 'If a step does not open, go back one step and continue in order.',
    }),

    e('/tools/dictionary', ['معجم', 'مصطلحات', 'dictionary', 'terms'], {
        title: 'المعجم',
        what: 'مصطلحات المواد العلمية بشرحها، مقسمة بالمواد.',
        steps: ['اختار المادة', 'ابحث عن المصطلح', 'اقرأ التعريف'],
        mistakes: ['البحث بالعربي عن مصطلح متسجل بالإنجليزي'],
        fix: 'جرّب البحث بأول حروف المصطلح، ولو مش موجود استخدم «أبلغ عن مشكلة» ونضيفه.',
    }, {
        title: 'Dictionary',
        what: 'Scientific terms with their definitions, split by subject.',
        steps: ['Pick the subject', 'Search for the term', 'Read the definition'],
        mistakes: ['Searching in Arabic for a term stored in English'],
        fix: 'Try the first letters of the term; if it is missing, use "Report a problem" and we will add it.',
    }),

    e('/tools/planner', ['مخطط', 'خطة', 'planner'], {
        title: 'المخطط',
        what: 'خطة مذاكرة بالمهام والوقت.',
        steps: ['ضيف مهامك', 'حدد وقت كل مهمة', 'تابع الإنجاز'],
        mistakes: ['نسيان تحديث الخطة'],
        fix: 'لو الخطة مش محفوظة، اتأكد إنك مسجل دخول.',
    }, {
        title: 'Planner',
        what: 'A study plan with tasks and time.',
        steps: ['Add your tasks', 'Set the time for each', 'Track progress'],
        mistakes: ['Forgetting to update the plan'],
        fix: 'If the plan is not saved, make sure you are signed in.',
    }),

    e('/tools/journey', ['مساري', 'تقدمي', 'journey', 'progress'], {
        title: 'مساري',
        what: 'خريطة سنتك، تقدّمك، توصياتك، وملفك العلمي.',
        steps: ['افتح «مساري»', 'علّم على المقررات اللي خلصتها', 'كمّل ملفك العلمي'],
        mistakes: ['عدم تعليم المقررات الخالصة فالتقدّم يفضل صفر'],
        fix: 'التقدّم بيتحفظ على حسابك؛ لو مش ظاهر، حدّث الصفحة.',
    }, {
        title: 'My path',
        what: 'Your year map, progress, recommendations and portfolio.',
        steps: ['Open "My path"', 'Mark the courses you finished', 'Complete your portfolio'],
        mistakes: ['Not marking finished courses, so progress stays at zero'],
        fix: 'Progress is saved to your account; if it does not show, refresh the page.',
    }),

    e('/tools/portfolio', ['ملفي', 'السيرة', 'portfolio', 'cv'], {
        title: 'الملف العلمي والسيرة الذاتية',
        what: 'تسجل إنجازاتك ومشاريعك، ومنها تطلع سيرة ذاتية PDF.',
        steps: ['ضيف العناصر (مقرر، شهادة، مشروع)', 'املأ بياناتك واهتماماتك', 'نزّل السيرة من صفحة CV'],
        mistakes: ['ترك الحقول فاضية فتطلع السيرة ناقصة'],
        fix: 'لو الـPDF ما نزلش، جرّب من كروم وليس من متصفح تطبيق.',
    }, {
        title: 'Portfolio and CV',
        what: 'Record your achievements and projects, and export a PDF CV from them.',
        steps: ['Add items (course, certificate, project)', 'Fill your details and interests', 'Download the CV from the CV page'],
        mistakes: ['Leaving fields empty, which makes the CV incomplete'],
        fix: 'If the PDF does not download, try Chrome rather than an in-app browser.',
    }),

    e('/tools/periodic', ['الجدول الدوري', 'عناصر', 'periodic'], {
        title: 'الجدول الدوري',
        what: 'العناصر الكيميائية وبياناتها.',
        steps: ['اضغط على العنصر', 'اقرأ بياناته'],
        mistakes: ['الخلط بين الرمز والاسم'],
        fix: 'لو عنصر مش ظاهر، جرّب البحث بالرمز.',
    }, {
        title: 'Periodic table',
        what: 'The chemical elements and their data.',
        steps: ['Tap an element', 'Read its data'],
        mistakes: ['Confusing the symbol with the name'],
        fix: 'If an element is not visible, search by its symbol.',
    }),

    e('/tools/models', ['مجسمات', 'ثلاثي الأبعاد', '3d', 'models'], {
        title: 'المجسمات ثلاثية الأبعاد',
        what: 'مجسمات علمية تلفها وتشوفها من كل ناحية.',
        steps: ['اختار المجسم', 'اسحب للف والتدوير'],
        mistakes: ['توقّع تحميل سريع على شبكة ضعيفة'],
        fix: 'لو المجسم مش بيحمّل، جرّب شبكة أقوى أو افتحه تاني.',
    }, {
        title: '3D models',
        what: 'Scientific models you can rotate and inspect.',
        steps: ['Pick the model', 'Drag to rotate'],
        mistakes: ['Expecting a fast load on a weak connection'],
        fix: 'If a model will not load, try a stronger connection or reopen it.',
    }),

    e('/research', ['البحث العلمي', 'أبحاث', 'research'], {
        title: 'البحث العلمي',
        what: 'أكاديمية البحث، مصادر، أدوات، ودوريات.',
        steps: ['اختار القسم اللي محتاجه', 'اقرأ المصدر أو استخدم الأداة'],
        mistakes: ['الاعتماد على مصدر من غير رابط'],
        fix: 'لو مصدر مش بيفتح، جرّب تاني أو ابحث باسمه.',
    }, {
        title: 'Research',
        what: 'The research academy, sources, tools and journals.',
        steps: ['Pick the section you need', 'Read the source or use the tool'],
        mistakes: ['Relying on a source without a link'],
        fix: 'If a source does not open, try again or search for it by name.',
    }),

    e('/scholarships', ['منح', 'scholarships'], {
        title: 'المنح',
        what: 'المنح المتاحة وشروطها ومواعيدها.',
        steps: ['اختار المنحة', 'اقرأ الشروط والمواعيد', 'قدّم من الرابط الرسمي'],
        mistakes: ['تفويت ميعاد التقديم'],
        fix: 'لو ميعاد مش واضح، راجع الموقع الرسمي للمنحة.',
    }, {
        title: 'Scholarships',
        what: 'Available scholarships with their conditions and deadlines.',
        steps: ['Pick a scholarship', 'Read the conditions and dates', 'Apply from the official link'],
        mistakes: ['Missing the deadline'],
        fix: 'If a date is unclear, check the scholarship official site.',
    }),

    e('/news', ['أخبار', 'news'], {
        title: 'الأخبار',
        what: 'أخبار المنصة والكلية والإعلانات.',
        steps: ['افتح «الأخبار»', 'اضغط على الخبر لقراءته كامل'],
        mistakes: ['توقّع أخبار من غير تسجيل دخول'],
        fix: 'لو خبر مش ظاهر، حدّث الصفحة.',
    }, {
        title: 'News',
        what: 'Platform, faculty and announcement news.',
        steps: ['Open "News"', 'Tap a story to read it in full'],
        mistakes: ['Expecting news without signing in'],
        fix: 'If a story does not appear, refresh the page.',
    }),

    e('/notifications', ['إشعارات', 'notifications'], {
        title: 'الإشعارات',
        what: 'كل التنبيهات: ملفات جديدة، جداول، امتحانات، ورسائل الإدارة.',
        steps: ['افتح الإشعارات', 'اضغط على الإشعار للانتقال لصفحته'],
        mistakes: ['توقّع إشعار بملف لسه ما اتنزلش'],
        fix: 'لو الإشعارات مش بتوصل على الموبايل، اتأكد إنك سمحت بالإشعارات من المتصفح.',
    }, {
        title: 'Notifications',
        what: 'All alerts: new files, timetables, exams and admin messages.',
        steps: ['Open notifications', 'Tap one to go to its page'],
        mistakes: ['Expecting an alert for a file that is not published yet'],
        fix: 'If phone notifications do not arrive, make sure you allowed them in the browser.',
    }),

    e('/contact', ['تواصل', 'contact'], {
        title: 'تواصل معنا',
        what: 'ترسل رسالة لفريق المنصة.',
        steps: ['اكتب رسالتك', 'اكتب إيميلك', 'اضغط إرسال'],
        mistakes: ['إيميل غلط فمش بنقدر نرد'],
        fix: 'لو الرسالة مش اتبعتت، جرّب تاني بعد شوية.',
    }, {
        title: 'Contact us',
        what: 'Send a message to the platform team.',
        steps: ['Write your message', 'Enter your email', 'Press send'],
        mistakes: ['A wrong email, so we cannot reply'],
        fix: 'If the message does not send, try again shortly.',
    }),

    e('/report', ['أبلغ عن مشكلة', 'مشكلة', 'report', 'problem'], {
        title: 'أبلغ عن مشكلة',
        what: 'تبلّغ عن مشكلة أو ملف غلط، وبيوصل للفريق مع تفاصيل الصفحة.',
        steps: ['اكتب المشكلة', 'حدد الصفحة أو الملف', 'اضغط إرسال'],
        mistakes: ['وصف عام من غير تفاصيل'],
        fix: 'لو الفورم مش بيتبعت، جرّب من كروم.',
    }, {
        title: 'Report a problem',
        what: 'Report a problem or a wrong file, and it reaches the team with the page details.',
        steps: ['Describe the problem', 'Point at the page or file', 'Press send'],
        mistakes: ['A vague description with no details'],
        fix: 'If the form does not send, try Chrome.',
    }),

    e('/faq', ['أسئلة', 'faq'], {
        title: 'الأسئلة الشائعة',
        what: 'أكثر الأسئلة تكرارًا وإجاباتها.',
        steps: ['افتح الصفحة', 'ابحث عن سؤالك'],
        mistakes: ['توقّع إجابة لكل حالة خاصة'],
        fix: 'لو سؤالك مش موجود، استخدم «أبلغ عن مشكلة».',
    }, {
        title: 'FAQ',
        what: 'The most common questions and their answers.',
        steps: ['Open the page', 'Find your question'],
        mistakes: ['Expecting an answer for every special case'],
        fix: 'If your question is not there, use "Report a problem".',
    }),
];

/** المسار من غير كويري أو هاش. */
export function routeOf(hash: string): string {
    const h = (hash || '').replace(/^#/, '').split('?')[0];
    return h || '/';
}

/** أقرب مدخل للصفحة: مطابقة كاملة، وإلا أطول بداية مطابقة. */
export function helpForRoute(hash: string): HelpEntry | null {
    const r = routeOf(hash);
    const exact = HELP.find((x) => x.route === r);
    if (exact) return exact;
    const pref = HELP.filter((x) => x.route !== '/' && r.startsWith(x.route)).sort((a, b) => b.route.length - a.route.length);
    return pref[0] || null;
}

/** مدخلات إضافية من نص السؤال، عشان سؤال عن صفحة تانية يلاقي إجابته. */
export function helpForQuestion(question: string, exclude?: string): HelpEntry[] {
    const q = (question || '').toLowerCase();
    if (!q.trim()) return [];
    const scored = HELP.filter((x) => x.route !== exclude).map((x) => {
        let s = 0;
        for (const k of x.keys) if (q.includes(k.toLowerCase())) s += k.length;
        return { x, s };
    }).filter((v) => v.s > 0).sort((a, b) => b.s - a.s);
    return scored.slice(0, 2).map((v) => v.x);
}

/** السياق اللي بيتبعت مع سؤال الطالب للمساعد. مش بيتعرض في الشات. */
export function helpContext(hash: string, question: string): string {
    const main = helpForRoute(hash);
    const extra = helpForQuestion(question, main?.route);
    const blocks: string[] = [];
    const line = (t: HelpText) => [
        `الصفحة: ${t.title}`,
        `الغرض: ${t.what}`,
        `الخطوات: ${t.steps.join(' | ')}`,
        `أخطاء شائعة: ${t.mistakes.join(' | ')}`,
        `لو حصلت مشكلة: ${t.fix}`,
        `Page: ${t.title} — ${t.what}`,
        `Steps: ${t.steps.join(' | ')}`,
        `Common mistakes: ${t.mistakes.join(' | ')}`,
        `If something fails: ${t.fix}`,
    ].join('\n');
    if (main) blocks.push(`[الصفحة الحالية للطالب: ${routeOf(hash)}]\n${line(main.ar)}`);
    for (const x of extra) blocks.push(`[صفحة أخرى قد يكون السؤال عنها: ${x.route}]\n${line(x.ar)}`);
    const rule = [
        'قاعدة إلزامية: جاوب من دليل المنصة اللي فوق ده وبس. لو السؤال مش موجود في الدليل، قول صريح: «المعلومة دي مش موجودة في دليل المنصة» ووجّه الطالب لصفحة «أبلغ عن مشكلة» عشان يبلّغ الفريق. متخترعش خطوات أو أرقام أو أسماء صفحات.',
        'Mandatory rule: answer only from the platform help above. If the question is not covered, say plainly that it is not in the platform help and point the student to "Report a problem". Never invent steps, numbers or page names.',
    ].join('\n');
    return `${blocks.join('\n\n')}\n\n${rule}`;
}
