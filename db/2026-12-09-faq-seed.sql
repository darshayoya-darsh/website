-- AZU Science - move the built-in FAQ into site_faq, one row per language (13 x 2).
-- Prepared for review; NOT executed. Needs Mustafa's approval before it runs.
-- The last statement writes seed.faq.ar / seed.faq.en. Once those keys exist the FAQ page reads
-- the table only, so questions deleted or hidden there never come back from the built-in code.
-- Rollback: db/2026-12-09-faq-seed-ROLLBACK.sql

begin;

-- Guard: refuse to run twice. If any of the 26 questions is already there, nothing is inserted.
do $$
declare dup int;
begin
    select count(*) into dup from public.site_faq
     where lang in ('ar','en') and q in (
    'إيه هي AZU Science؟',
    'المنصة تابعة للجامعة أو الكلية؟',
    'نتايج الحاسبة الأكاديمية رسمية؟',
    'ليه ملفات المقررات مكتوب عليها «قريبًا»؟',
    'ليه مقررات قسمي ممكن تكون مختلفة عن اللي على المنصة؟',
    'أقدر أساعد في تطوير المنصة إزاي؟',
    'الموقع مجاني؟ وفيه حد أقصى لكل طالب؟',
    'أعمل حساب إزاي؟ والكود مجاش.',
    'بياناتي محفوظة فين؟ ومين يقدر يشوفها؟',
    'إيه حكاية سباق المذاكرة؟ لازم أشارك؟',
    'أستخدم القاموس العلمي إزاي؟',
    'أبلغ عن خطأ أو أقترح حاجة إزاي؟',
    'مين اللي بيدير المنصة؟',
    'What is AZU Science?',
    'Is the platform affiliated with the university or the faculty?',
    'Are the Academic Calculator results official?',
    'Why do course files say Coming soon?',
    'Why might my department''s courses differ from what is on the platform?',
    'How can I help improve the platform?',
    'Is the site free? Are there limits per student?',
    'How do I create an account? The code did not arrive.',
    'Where is my data stored? Who can see it?',
    'What is the study race? Do I have to join?',
    'How do I use the Scientific Dictionary?',
    'How do I report a mistake or suggest something?',
    'Who runs the platform?'
     );
    if dup > 0 then
        raise exception 'FAQ already seeded: % of the 26 questions already exist in site_faq. Nothing was inserted.', dup;
    end if;
end $$;

insert into site_faq (pos, q, a, status, lang) values
(0,'إيه هي AZU Science؟','منصة طلابية مستقلة بتجمع لطالب العلوم في الأزهر كل اللي محتاجه في مكان واحد: المقررات وملفات الدراسة، وأدوات زي الحاسبة الأكاديمية ومكتبة البرامج العلمية، وكمان الفرص والأخبار.','live','ar'),
(1,'المنصة تابعة للجامعة أو الكلية؟','لأ. AZU Science مبادرة طلابية مستقلة أسسها طالب من الكلية، ومش الموقع الرسمي لجامعة الأزهر ولا لكلية العلوم.','live','ar'),
(2,'نتايج الحاسبة الأكاديمية رسمية؟','لأ، النتايج استرشادية بس. الحاسبة ماشية على النموذج المعتمد في لائحة الساعات المعتمدة، وتفاصيل لائحة كليتك أو برنامجك ممكن تكون مختلفة. الدرجة الرسمية بتيجي من شؤون الطلاب في الكلية بس.','live','ar'),
(3,'ليه ملفات المقررات مكتوب عليها «قريبًا»؟','المنصة لسه في أولها. بنجمع امتحانات السنين اللي فاتت والمحاضرات وسلايدات الدكاترة وكتب الكلية لكل مقرر، وهنضيفهم خطوة خطوة.','live','ar'),
(4,'ليه مقررات قسمي ممكن تكون مختلفة عن اللي على المنصة؟','بيانات المقررات الحالية مأخوذة من لائحة كلية العلوم (بنين، القاهرة)، وده اللي بتشترك فيه معظم الأقسام مع باقي الكليات. لو لقيت اختلاف في قسمك، ابعته من صفحة «أبلغ عن مشكلة» وهنراجعه.','live','ar'),
(5,'أقدر أساعد في تطوير المنصة إزاي؟','أي ملفات أو امتحانات أو نوتس عندك لأي مقرر بتفرق معانا جدًا. ابعتها من صفحة «تواصل معنا».','live','ar'),
(6,'الموقع مجاني؟ وفيه حد أقصى لكل طالب؟','الموقع مجاني بالكامل، مفيش اشتراكات ولا خطط، ومفيش حد أقصى لاستخدام أي طالب. بس لو المساعد الذكي وصل لحد الخدمة المجانية المشترك، هيظهر إنه غير متاح مؤقتًا، فجرّب تاني بعد شوية.','live','ar'),
(7,'أعمل حساب إزاي؟ والكود مجاش.','من صفحة تسجيل الدخول اعمل حساب بإيميلك. هيوصلك كود من 8 أرقام على الإيميل، وتكتبه في الصفحة. لو مجاش في خلال دقيقة، بص في مجلد الرسائل غير المرغوب فيها (Spam). ولو سجلت وما أكدتش الإيميل وبعدين حاولت تسجل دخول، الموقع هيفتح خانة الكود تاني.','live','ar'),
(8,'بياناتي محفوظة فين؟ ومين يقدر يشوفها؟','مخطط الدراسة محفوظ على جهازك انت بس. جداول المحاضرات والامتحانات بينزلها المشرفون وبتظهر للكل. بيانات الحساب محفوظة في قاعدة بيانات المنصة بحماية صلاحيات، ومفيش طالب يقدر يشوف بيانات طالب تاني.','live','ar'),
(9,'إيه حكاية سباق المذاكرة؟ لازم أشارك؟','اختياري تمامًا. مخطط الدراسة بيشتغل كامل من غير مشاركة. لو شاركت بتختار اسم مستعار، وبيتسجل بس وقت المؤقت اللي شغلته. الأرقام دي دقايق مؤقت، مش دليل إنك ذاكرت فعلًا. ولو عايز تسيب وتتحذف بياناتك، كلمنا من صفحة «تواصل معنا».','live','ar'),
(10,'أستخدم القاموس العلمي إزاي؟','افتح القاموس من الأدوات، اختار التخصص وابحث بالعربي أو الإنجليزي. كتبنا التعريفات كمسودة طالب ولسه محتاجة مراجعة من متخصصين، فلو لقيت خطأ ابعته من صفحة «أبلغ عن مشكلة».','live','ar'),
(11,'أبلغ عن خطأ أو أقترح حاجة إزاي؟','من صفحة «أبلغ عن مشكلة» أو «تواصل معنا»، أو على الإيميل darsh.nassar.cr7@gmail.com أو واتساب https://wa.me/201225728551','live','ar'),
(12,'مين اللي بيدير المنصة؟','طالب في علوم الأزهر، وتقدر تعرف أكتر من صفحة «عن المنصة».','live','ar'),
(0,'What is AZU Science?','An independent student platform that gives Al-Azhar science students what they need in one place: courses and study files, tools such as the Academic Calculator, the Scientific Software Hub, plus opportunities and news.','live','en'),
(1,'Is the platform affiliated with the university or the faculty?','No. AZU Science is an independent student initiative founded by a student of the faculty. It is not an official website of Al-Azhar University or of the Faculty of Science.','live','en'),
(2,'Are the Academic Calculator results official?','No, results are indicative only. The calculator follows the model approved in the credit-hour bylaws, and the details of your faculty or program bylaws may differ. The official grade comes only from the faculty''s student affairs office.','live','en'),
(3,'Why do course files say Coming soon?','The platform is still at its start. We are collecting past exams, lectures, instructors'' slides and faculty books for each course, and they will be added step by step.','live','en'),
(4,'Why might my department''s courses differ from what is on the platform?','The current course data comes from the Faculty of Science (Boys, Cairo) bylaws, which most departments share with the other faculties. If you find a difference in your department, send it from the Report a problem page and we will review it.','live','en'),
(5,'How can I help improve the platform?','Any files, exams or notes you have for any course matter a lot to us. Send them through the Contact us page.','live','en'),
(6,'Is the site free? Are there limits per student?','The site is completely free with no subscriptions or plans, and there is no limit on any student''s usage. But if the smart assistant reaches the shared limit of the free service, it will show as temporarily unavailable, so try again a little later.','live','en'),
(7,'How do I create an account? The code did not arrive.','From the sign-in page, create an account with your email. An 8-digit code will be sent to your email, and you type it on the page. If it does not arrive within a minute, check your Spam or Junk folder. If you registered but did not confirm your email and later try to sign in, the site will open the code box again.','live','en'),
(8,'Where is my data stored? Who can see it?','The study planner is stored on your device only. Lecture and exam schedules are posted by moderators and shown to everyone. Account data is saved in the platform database with permission protection, and no student can see another student''s data.','live','en'),
(9,'What is the study race? Do I have to join?','It is completely optional. The study planner works fully without joining. If you join, you pick a nickname, and only the timer time you ran is recorded. These numbers are timer minutes, not proof that you actually studied. If you want to leave and have your data deleted, contact us from the Contact us page.','live','en'),
(10,'How do I use the Scientific Dictionary?','Open the dictionary from the tools, choose the field and search in Arabic or English. We wrote the definitions as a student draft and they still need review by specialists, so if you find a mistake, send it from the Report a problem page.','live','en'),
(11,'How do I report a mistake or suggest something?','From the Report a problem or Contact us page, or by email at darsh.nassar.cr7@gmail.com or WhatsApp https://wa.me/201225728551','live','en'),
(12,'Who runs the platform?','A student of Al-Azhar science, and you can learn more on the About page.','live','en');

insert into site_content (key, value) values
('seed.faq.ar', '2026-12-09'),
('seed.faq.en', '2026-12-09')
on conflict (key) do update set value = excluded.value, updated_at = now();

commit;
