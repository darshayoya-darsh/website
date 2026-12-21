-- رجوع: مسح دوال الكتابة الجديدة (الواجهة بترجع للكتابة المباشرة بـREST).
begin;
drop function if exists public.admin_exp(text, jsonb);
drop function if exists public.admin_sugg(text, jsonb);
drop function if exists public.admin_sch(text, jsonb);
drop function if exists public.admin_file(text, jsonb);
commit;
