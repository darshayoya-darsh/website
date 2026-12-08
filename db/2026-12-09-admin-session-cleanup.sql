-- AZU Science - hourly cleanup of idle admin sessions.
-- Deletes auth.sessions rows for admin accounts only (root_admins or admin_grants)
-- whose last use is older than 12 hours. Student sessions are never touched.
-- Does not change any project setting (no access-token lifetime, no inactivity timeout).
-- Rollback: db/2026-12-09-admin-session-cleanup-ROLLBACK.sql

begin;

create or replace function public.admin_sessions_cleanup(p_hours int default 12)
returns int
language plpgsql
security definer
set search_path to 'public', 'auth'
as $$
declare n int;
begin
    with admins as (
        select r.user_id from public.root_admins r
        union
        select p.id from public.profiles p
          join public.admin_grants g on lower(g.email) = lower(p.email)
    ), gone as (
        delete from auth.sessions s
         using admins a
         where s.user_id = a.user_id
           and coalesce(s.refreshed_at, s.updated_at, s.created_at) < now() - make_interval(hours => p_hours)
        returning 1
    )
    select count(*) into n from gone;
    return n;
end $$;

revoke all on function public.admin_sessions_cleanup(int) from public;
grant execute on function public.admin_sessions_cleanup(int) to service_role;

-- One job, replaced in place if it already exists.
select cron.unschedule('azu-admin-session-cleanup')
 where exists (select 1 from cron.job where jobname = 'azu-admin-session-cleanup');

select cron.schedule('azu-admin-session-cleanup', '7 * * * *', $job$select public.admin_sessions_cleanup(12)$job$);

commit;
