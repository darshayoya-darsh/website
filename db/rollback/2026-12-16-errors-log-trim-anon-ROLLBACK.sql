-- رجوع: إعادة منح error_logs_trim للزائر (الحالة قبل 2026-12-16).
begin;
grant execute on function public.error_logs_trim(integer) to anon;
commit;
