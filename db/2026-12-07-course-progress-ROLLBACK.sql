-- رجوع: إزالة متابعة تقدم المقررات بالكامل.
begin;
drop function if exists public.cp_toggle(text, boolean);
drop function if exists public.cp_list();
drop table if exists public.course_progress;
commit;
