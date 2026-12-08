-- Rollback for db/2026-12-08-pending-profiles.sql (removes everything that migration added).
begin;

drop function if exists public.clear_pending_profile();
drop function if exists public.get_pending_profile();
drop function if exists public.save_pending_profile(text, text, text, int, text);
drop table if exists public.pending_profile_writes;
drop table if exists public.pending_profiles;
drop table if exists public.profile_scopes;

commit;
