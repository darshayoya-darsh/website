-- Read-only role for the weekly encrypted backup (GitHub Actions). SELECT only, no write, no rate_secret.
-- auth.users / auth.identities are reachable only through two SECURITY DEFINER read functions,
-- executable by backup_ro only (not anon / authenticated).
create or replace function public.bk_auth_users() returns setof auth.users
  language sql security definer set search_path = '' as $$ select * from auth.users $$;
create or replace function public.bk_auth_identities() returns setof auth.identities
  language sql security definer set search_path = '' as $$ select * from auth.identities $$;
revoke all on function public.bk_auth_users(), public.bk_auth_identities() from public, anon, authenticated;
grant execute on function public.bk_auth_users(), public.bk_auth_identities() to backup_ro;
-- sequences (read-only for pg_dump)
do $$ declare s text; begin for s in select sequencename from pg_sequences where schemaname='public' loop execute format('grant select on sequence public.%I to backup_ro', s); end loop; end $$;
-- Role itself (created once, password set separately, never stored in the repo):
--   create role backup_ro login nosuperuser nocreatedb nocreaterole noinherit bypassrls connection limit 3;
--   alter role backup_ro set default_transaction_read_only = on;
--   grant usage on schema public to backup_ro; grant select on every public table except rate_secret.
-- Rollback: drop owned by backup_ro; drop role backup_ro; drop function public.bk_auth_users(), public.bk_auth_identities();
