-- رجوع: إزالة قلب صفحة About بالكامل.
begin;
drop function if exists public.about_heart_toggle();
drop function if exists public.about_heart_counts();
drop table if exists public.about_hearts;
commit;
