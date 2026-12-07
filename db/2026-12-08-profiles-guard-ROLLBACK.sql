-- Rollback for db/2026-12-08-profiles-guard.sql
begin;
drop trigger if exists profiles_guard_status_role_t on public.profiles;
drop function if exists public.profiles_guard_status_role();
commit;
