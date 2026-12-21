-- 2026-12-10: add 18 undergraduate (bachelor) scholarships to the trial project.
-- Approved by the owner. Idempotent: re-running changes nothing.
BEGIN;

INSERT INTO scholarships (id, sort, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, pub) VALUES
('nyuad-aid', 300, 'NYU Abu Dhabi Financial Aid (need-based)', 'مساعدات جامعة نيويورك أبوظبي المالية', 'الإمارات', ARRAY['الإمارات'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['مساعدات مالية حسب الاحتياج المحسوب من ملف CSS Profile','بتتحدد حسب دخل الأسرة مش حسب الجنسية'],
 ARRAY['قبول جامعي في NYUAD','تقديم ملف CSS Profile قبل الموعد'],
 ARRAY['المساعدات للطلاب غير الإماراتيين حسب الاحتياج'],
 'القرار العادي: 5 يناير، والقرار المبكر: 1 نوفمبر و1 يناير (حسب صفحة المواعيد الرسمية)',
 'التقديم مفتوح', 'https://nyuad.nyu.edu/en/apply/undergraduate/scholarships-and-financial-aid.html', 'published'),

('ugrad', 310, 'Global UGRAD Exchange Program', 'برنامج Global UGRAD للتبادل الطلابي', 'الولايات المتحدة', ARRAY['الولايات المتحدة'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['فصل دراسي كامل في جامعة أمريكية','سكن ومصروف شهري وتذاكر (حسب الصفحة الرسمية)'],
 ARRAY['طالب بكالوريوس حالي','مصر من الدول المشاركة في البرنامج'],
 ARRAY['تقديم أونلاين عبر موقع البرنامج'],
 'يغلق 11 يناير 2027 الساعة 11:59 مساءً بتوقيت الساحل الشرقي',
 'التقديم مفتوح', 'https://www.globalugrad.org/apply/', 'published'),

('onsi-sawiris-ug', 320, 'Onsi Sawiris Scholarship - Undergraduate', 'منحة عوني ساويرس للبكالوريوس', 'الولايات المتحدة', ARRAY['الولايات المتحدة'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['بكالوريوس كامل في جامعات أمريكية معتمدة'],
 ARRAY['مصري مقيم في مصر','90% أو GPA 3.5','توفل 100 أو آيلتس 7.5'],
 ARRAY['التزام بالعودة لمصر سنتين بعد التخرج'],
 '31 يوليو 2027',
 'التقديم مفتوح', 'https://sawirisfoundation.org/scholarships/the-onsi-sawiris-scholarship-program-undergraduate/', 'published'),

('auc-excellence', 330, 'AUC Excellence Scholarship', 'منحة التفوق بالجامعة الأمريكية بالقاهرة', 'مصر', ARRAY['مصر'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['تغطية رسوم من 20% لحد 100% حسب فئة المنحة'],
 ARRAY['تفوق دراسي حسب نوع الشهادة','بتتقيّم مع طلب الالتحاق'],
 ARRAY['تنافسية ومرتبطة بدرجات الشهادة والاحتياج'],
 'مرتبط بموعد التقديم لربيع/خريف 2027 (التاريخ الدقيق غير منشور في الصفحة)',
 'التقديم مفتوح', 'https://www.aucegypt.edu/admissions/scholarships/excellence-program', 'published'),

('csc-ug', 340, 'Chinese Government Scholarship (CSC) 2027/2028', 'منحة الحكومة الصينية', 'الصين', ARRAY['الصين'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية وسكن ومصروف شهري (حسب البرنامج)'],
 ARRAY['خريج ثانوية والسن أقل من 25 سنة للبكالوريوس'],
 ARRAY['التقديم عبر سفارة الصين بالقاهرة أو بوابة CSC'],
 'الدورة 2027/2028 مفتوحة من 1 ديسمبر 2026، والموعد النهائي يُعلن عبر الجهة المستلمة',
 'التقديم مفتوح', 'https://www.campuschina.org/', 'published'),

('padova-excellence', 350, 'Padua International Excellence Scholarship', 'منحة بادوفا الدولية للتميز', 'إيطاليا', ARRAY['إيطاليا'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['حتى 73 منحة، تغطية رسوم ومصروف سنوي (حسب الصفحة)'],
 ARRAY['شهادة ثانوية غير إيطالية','تقديم لبرنامج بكالوريوس بالإنجليزية'],
 ARRAY['مفيش طلب منفصل: التقديم للبرنامج يدخلك المنافسة'],
 'يُحدد مع نداء القبول للبرنامج (لا يوجد تاريخ محدد منشور)',
 'التقديم مفتوح', 'https://www.unipd.it/en/padua-international-excellence-scholarship-programme', 'published'),

('topolito', 360, 'TOPoliTO Scholarships', 'منحة TOPoliTO من بوليتكنيك تورينو', 'إيطاليا', ARRAY['إيطاليا'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['8000 يورو في السنة'],
 ARRAY['تفوق دراسي للطلاب الدوليين'],
 ARRAY['المنحة للبكالوريوس والماجستير'],
 'الدورة الجديدة لم تُعلن بعد على الصفحة الرسمية',
 'الدورة الجديدة غير معلنة', 'https://www.polito.it/en/education/international-students/financial-aid', 'published'),

('khalifa-ug', 370, 'Khalifa University Undergraduate Scholarships', 'منح جامعة خليفة للبكالوريوس', 'الإمارات', ARRAY['الإمارات'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['تغطية رسوم وسكن ومواصلات حسب فئة المنحة'],
 ARRAY['قبول في بكالوريوس جامعة خليفة','التقييم بيحصل مع القبول'],
 ARRAY['مفيش طلب منفصل للمنحة، وعدد المقاعد محدود'],
 'مرتبط بموعد القبول الجامعي (لا يوجد تاريخ منشور للدورة الجديدة)',
 'التقديم مفتوح', 'https://www.ku.ac.ae/scholarships-undergraduate', 'published'),

('qu-intl', 380, 'Qatar University International Students Scholarship', 'منحة جامعة قطر للطلاب الدوليين', 'قطر', ARRAY['قطر'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['إعفاء رسوم ورسوم كتب','500 ريال شهريًا','سكن جامعي وتذاكر سفر سنوية'],
 ARRAY['طالب دولي متقدم لبكالوريوس'],
 ARRAY['تنافسية وبتتقيّم بعد إغلاق التقديم'],
 'تُعلن في فترة التقديم، والدورة الجديدة لم تُعلن بعد',
 'الدورة الجديدة غير معلنة', 'https://www.qu.edu.qa/en-us/students/admission/scholarships/Pages/types.aspx', 'published'),

('ksu-external', 390, 'King Saud University External Scholarship', 'المنحة الخارجية بجامعة الملك سعود', 'السعودية', ARRAY['السعودية'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['مزايا المنحة حسب الجامعة (حسب الصفحة الرسمية)'],
 ARRAY['قبول خارجي للبكالوريوس عبر عمادة الطلاب الدوليين'],
 ARRAY['فيه مسار تحضير لغة عربية لغير الناطقين'],
 'الدورة الجديدة لم تُعلن بعد',
 'الدورة الجديدة غير معلنة', 'https://isd.ksu.edu.sa/en/node/3091', 'published'),

('mext-ug', 400, 'MEXT Undergraduate Scholarship', 'منحة MEXT للبكالوريوس', 'اليابان', ARRAY['اليابان'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية ومصروف شهري وتذاكر (حسب الدليل الرسمي)'],
 ARRAY['مصري','90% في ثالثة ثانوي (85% لمدارس STEM)'],
 ARRAY['اختبارات تحريرية ومقابلة في القاهرة'],
 'آخر دورة أغلقت 21 مايو 2026، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.eg.emb-japan.go.jp/itpr_en/11_000001_00152.html', 'published'),

('mext-kosen', 410, 'MEXT College of Technology (KOSEN) Scholarship', 'منحة MEXT لكليات التكنولوجيا', 'اليابان', ARRAY['اليابان'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية ومصروف وتذاكر (حسب الدليل الرسمي)'],
 ARRAY['خريج ثانوية','مسار دبلوم هندسي'],
 ARRAY['اختبارات في القاهرة'],
 'آخر دورة أغلقت 21 مايو 2026، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.eg.emb-japan.go.jp/itpr_en/11_000001_00153.html', 'published'),

('gks-u', 420, 'GKS-U (Global Korea Scholarship - Undergraduate)', 'منحة كوريا للبكالوريوس', 'كوريا الجنوبية', ARRAY['كوريا الجنوبية'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية ومصروف شهري','دورة لغة كورية وتذاكر سفر'],
 ARRAY['طالب بكالوريوس','التقديم أونلاين عبر Study in Korea'],
 ARRAY['مسار السفارة أو مسار الجامعة'],
 'آخر دورة أغلقت 30 سبتمبر 2026، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.studyinkorea.go.kr/en/plan/gksNoticeRead.do?bbsId=BBSMSTR_000000000461&nttId=4522', 'published'),

('bdgs', 430, 'Brunei Darussalam Government Scholarship (BDGS)', 'منحة حكومة بروناي', 'بروناي', ARRAY['بروناي'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية وسكن ومصروف وتذاكر'],
 ARRAY['السن 25 سنة أو أقل للبكالوريوس'],
 ARRAY['أول دراسة للطالب في بروناي'],
 'آخر دورة أغلقت 15 فبراير 2026، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.mfa.gov.bn/Pages/scholarship.aspx', 'published'),

('ro-mfa', 440, 'Romanian Government Scholarship (MFA)', 'منحة الحكومة الرومانية', 'رومانيا', ARRAY['رومانيا'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم دراسية وسكن ومصروف (حسب البرنامج)'],
 ARRAY['متوسط 7 أو تقدير جيد','البكالوريوس باللغة الرومانية'],
 ARRAY['سنة تحضير لغة رومانية'],
 'آخر دورة أغلقت 31 مارس 2026، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://studyinromania.gov.ro/mfa_2026-2027', 'published'),

('tlu', 450, 'Tomorrow''s Leaders Undergraduate (AUC)', 'منحة Tomorrow''s Leaders للبكالوريوس', 'مصر', ARRAY['مصر'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['رسوم كاملة ومصروف','سكن وتذاكر لغير المصريين'],
 ARRAY['مصري (من ضمن الدول المؤهلة)','خريج ثانوية'],
 ARRAY['قيادة وخدمة مجتمع'],
 'صفحة دورة 2026 أغلقت، والدورة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.aucegypt.edu/admissions/scholarships/tomorrows-leaders-undergraduate-program', 'published'),

('auc-pss', 460, 'AUC Egyptian Public Schools Scholarships', 'منح المدارس الحكومية بالجامعة الأمريكية', 'مصر', ARRAY['مصر'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['تغطية رسوم دراسية','سكن أو مواصلات حسب الحالة'],
 ARRAY['خريج مدارس حكومية أو تجريبية أو STEM أو النيل','احتياج مالي'],
 ARRAY['اختيار المنحة في طلب الالتحاق'],
 'آخر دورة أغلقت 1 يونيو 2026، ودورة خريف 2027 لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://www.aucegypt.edu/admissions/scholarships/egyptian-public-schools', 'published'),

('sawiris-sds', 470, 'Sawiris Distinction Scholarship', 'منحة ساويرس للتميز', 'مصر', ARRAY['مصر'], ARRAY['bachelor'], ARRAY['all'],
 ARRAY['منحة كاملة في جامعات مصرية شريكة'],
 ARRAY['ثانوية عامة حكومية 2025/2026 بمجموع 90% أو أكثر'],
 ARRAY['التزام بالعمل في مصر 3 سنوات بعد التخرج'],
 'الدفعة السادسة لدورة 2026/2027 أغلقت، والدفعة الجديدة لم تُعلن بعد',
 'الدورة الحالية مغلقة', 'https://sawirisfoundation.org/scholarships/sds/', 'published')
ON CONFLICT (id) DO NOTHING;

UPDATE scholarships SET levels = array_append(levels, 'bachelor'), updated_at = now()
 WHERE id = 'turkiye' AND NOT ('bachelor' = ANY(levels));
UPDATE scholarships SET levels = array_append(levels, 'bachelor'), updated_at = now()
 WHERE id = 'stipendium-hungaricum' AND NOT ('bachelor' = ANY(levels));

COMMIT;
