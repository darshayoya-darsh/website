-- ROLLBACK for db/2026-12-09-news-faq-seed.sql
-- Deletes exactly the rows that file adds.

begin;

delete from news where title in ('فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)','Applications open for the fifth call of the STDF Basic Science Research Support programme') and lang in ('ar','en');

delete from site_faq where lang in ('ar','en') and q in (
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

commit;
