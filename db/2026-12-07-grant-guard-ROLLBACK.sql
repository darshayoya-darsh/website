-- Rollback for db/2026-12-07-grant-guard.sql
-- Removes the guard only. No data changes, no permission changes.
begin;
drop trigger if exists admin_grants_guard_t on public.admin_grants;
drop function if exists public.admin_grants_guard();
commit;
