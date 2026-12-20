-- بيانات صناعية — بيئة الاختبار فقط.
-- كل صف بادئته SYN- عشان يتشال بسهولة. آمن يتشغّل أكتر من مرة (idempotent).
-- ⛔ ممنوع تشغيله على الحي. مفيش حماية تقنية بتمنعه — الحماية هي القراءة دي.

begin;

-- ١) طلبة صناعيين
insert into public.profiles (id, full_name, faculty, department, year, track, lang, status)
values
  ('00000000-5e00-4000-8000-000000000001', 'SYN-طالب-١', 'Science — Boys - Cairo', 'Physics & Mathematics', 1, null, 'ar', 'active'),
  ('00000000-5e00-4000-8000-000000000002', 'SYN-طالب-٢', 'Science — Boys - Cairo', 'Physics & Mathematics', 2, null, 'ar', 'active'),
  ('00000000-5e00-4000-8000-000000000003', 'SYN-طالبة-٣', 'Science — Girls - Cairo', 'Chemistry', 1, null, 'ar', 'active'),
  ('00000000-5e00-4000-8000-000000000004', 'SYN-student-4', 'Science — Boys - Assiut', 'Biology', 3, null, 'en', 'active')
on conflict (id) do nothing;

-- ٢) ملفات صناعية (بدون كائنات تخزين — مسار وهمي، للقراءة من القاعدة فقط)
insert into public.files (title, faculty, category, department, year, course_code, kind, b2_key, size_bytes, mime)
values
  ('SYN-امتحان-١', 'Science — Boys - Cairo', 'basic', 'Physics & Mathematics', 1, 'SYN101', 'exam', 'syn/syn101/exam/seed.pdf', 1024, 'application/pdf'),
  ('SYN-محاضرة-١', 'Science — Boys - Cairo', 'basic', 'Physics & Mathematics', 1, 'SYN101', 'lecture', 'syn/syn101/lecture/seed.pdf', 2048, 'application/pdf'),
  ('SYN-سلايدات-١', 'Science — Girls - Cairo', 'basic', 'Chemistry', 1, 'SYN102', 'slides', 'syn/syn102/slides/seed.pdf', 4096, 'application/pdf')
on conflict do nothing;

-- ٣) صلاحيات إشراف صناعية
insert into public.admin_grants (email, faculty, track, year, tabs)
values
  ('syn.supervisor.1@azu.test', 'Science — Boys - Cairo', null, 1, null),
  ('syn.supervisor.2@azu.test', 'Science — Girls - Cairo', null, null, null)
on conflict do nothing;

-- ٤) أنشطة صناعية
insert into public.activities (title, body, faculty, status)
values
  ('SYN-نشاط-١', 'نشاط صناعي للاختبار', 'Science — Boys - Cairo', 'published'),
  ('SYN-نشاط-٢', 'نشاط صناعي مسودة', 'Science — Boys - Cairo', 'draft')
on conflict do nothing;

commit;

-- التحقق بعد التشغيل:
-- select count(*) from public.profiles   where full_name like 'SYN-%';
-- select count(*) from public.files      where title     like 'SYN-%';
-- select count(*) from public.activities where title     like 'SYN-%';
