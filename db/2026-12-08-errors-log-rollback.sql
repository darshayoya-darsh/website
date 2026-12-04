-- ROLLBACK لملف 2026-12-08-errors-log.sql
BEGIN;
drop function if exists public.error_logs_list(integer);
drop function if exists public.error_logs_trim(integer);
drop function if exists public.error_log_add(text,integer,text,uuid,text);
drop table if exists public.error_logs;
COMMIT;
