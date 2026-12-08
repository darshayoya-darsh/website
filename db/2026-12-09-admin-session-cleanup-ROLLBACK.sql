-- Rollback for db/2026-12-09-admin-session-cleanup.sql
-- Removes the hourly job and the function. Sessions already deleted stay deleted.

begin;

select cron.unschedule('azu-admin-session-cleanup')
 where exists (select 1 from cron.job where jobname = 'azu-admin-session-cleanup');

drop function if exists public.admin_sessions_cleanup(int);

commit;
