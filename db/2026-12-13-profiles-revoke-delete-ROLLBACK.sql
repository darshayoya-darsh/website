-- Rollback of 2026-12-13-profiles-revoke-delete.sql: give the privilege back exactly as it was.
begin;
grant delete on public.profiles to authenticated;
select 'restored authenticated DELETE on profiles = ' || has_table_privilege('authenticated','public.profiles','DELETE')::text as restored;
commit;
