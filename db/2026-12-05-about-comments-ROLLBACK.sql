-- رجوع: إزالة تعليقات صفحة About بالكامل (الجداول والدوال ومفتاح التشغيل).
begin;
drop function if exists public.about_comments_switch(boolean);
drop function if exists public.about_comment_delete(bigint);
drop function if exists public.about_comment_hide(bigint, boolean);
drop function if exists public.about_comments_admin();
drop function if exists public.about_comment_report(bigint);
drop function if exists public.about_comment_add(text);
drop function if exists public.about_comments_list();
drop function if exists public.about_comments_on();
drop table if exists public.about_comment_reports;
drop table if exists public.about_comments;
delete from public.site_switches where key = 'aboutcomments';
commit;
