-- رجوع: إلغاء قراءة الزائر على مكتبة المصادر البحثية (جدول research_resources)
drop policy if exists research_resources_read_guest on public.research_resources;
revoke select on public.research_resources from anon;
