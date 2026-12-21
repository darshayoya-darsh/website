-- 2026-12-13: revoke DELETE on public.profiles from the authenticated role.
-- Checked before the change: no client code deletes from profiles (no .delete() on profiles,
-- no "delete from profiles" in any SQL file or in the Worker), and there is no DELETE policy
-- on the table, so the privilege could not be used anyway. Removing it is defence in depth.
-- Rollback: 2026-12-13-profiles-revoke-delete-ROLLBACK.sql

begin;

select 'BEFORE authenticated DELETE on profiles = ' || has_table_privilege('authenticated','public.profiles','DELETE')::text as before;
select 'BEFORE anon DELETE on profiles = ' || has_table_privilege('anon','public.profiles','DELETE')::text as before_anon;

revoke delete on public.profiles from authenticated;

select 'AFTER authenticated DELETE on profiles = ' || has_table_privilege('authenticated','public.profiles','DELETE')::text as after;
select 'AFTER authenticated SELECT on profiles = ' || has_table_privilege('authenticated','public.profiles','SELECT')::text as after_select;

commit;
