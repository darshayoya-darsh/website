-- رجوع: إزالة الملف العلمي وبيانات التوصيات بالكامل (الدوال والجداول).
begin;
drop function if exists public.pf_item_delete(bigint);
drop function if exists public.pf_item_save(bigint, text, text, text, text, date, date, text, text);
drop function if exists public.pf_profile_save(text, text, text[], text[], text);
drop function if exists public.pf_load();
drop function if exists public.pf_clean_list(text[], int, int);
drop table if exists public.portfolio_items;
drop table if exists public.portfolio_profile;
commit;
