-- Rollback for db/2026-12-07-signin-trigger.sql
-- One command: removes both triggers and the trigger function.
-- The rows already written to admin_audit (action='sign_in') are kept on purpose.
begin;

drop trigger if exists log_sign_in_session on auth.sessions;
drop trigger if exists log_sign_in_aal2 on auth.sessions;
drop function if exists public.log_sign_in_session();

commit;
