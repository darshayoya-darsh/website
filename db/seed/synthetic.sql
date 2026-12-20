-- بيانات صناعية — بيئة الاختبار فقط. كل صف بادئته SYN-. آمن يتشغّل أكتر من مرة.
-- ⛔ ممنوع تشغيله على الحي.
-- ملاحظة: مفيش طلبة صناعيين — profiles.id عليه مفتاح خارجي على auth.users،
-- فمستخدمين الاختبار بيتعملوا من التطبيق أو من لوحة Supabase. الملفات والأنشطة
-- بتستخدم حساب موجود في البيئة (uploaded_by).
begin;

insert into public.files (faculty, category, department, year, course_code, title, kind, b2_key, size_bytes, ext, uploaded_by, status, sort_order)
values
  ('boys-cairo',  'basic', 'physics-math', 1, 'SYN101', 'SYN-امتحان-١',  'exam',    'syn/syn101/exam/seed.pdf',    1024, 'pdf', '0c54d304-faba-4d01-af35-20e273a0f8f2', 'published', 0),
  ('boys-cairo',  'basic', 'physics-math', 1, 'SYN101', 'SYN-محاضرة-١',  'lecture', 'syn/syn101/lecture/seed.pdf', 2048, 'pdf', '0c54d304-faba-4d01-af35-20e273a0f8f2', 'published', 0),
  ('girls-cairo','basic', 'chemistry',    1, 'SYN102', 'SYN-سلايدات-١', 'slides',  'syn/syn102/slides/seed.pdf',  4096, 'pdf', '0c54d304-faba-4d01-af35-20e273a0f8f2', 'published', 0)
on conflict do nothing;

insert into public.activities (faculty, title_ar, title_en, status)
values
  ('boys-cairo', 'SYN-نشاط-١', 'SYN-activity-1', 'published'),
  ('boys-cairo', 'SYN-نشاط-٢', 'SYN-activity-2', 'draft')
on conflict do nothing;

commit;
