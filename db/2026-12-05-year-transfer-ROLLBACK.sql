-- رجوع: إزالة دوال نقل السنة (لا تلمس بيانات الطلبة).
begin;
drop function if exists public.year_transfer_run(text, text);
drop function if exists public.year_transfer_preview();
commit;
