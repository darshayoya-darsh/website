-- Rollback for db/2026-12-07-login-log.sql
begin;
drop index if exists public.admin_audit_signin_idx;
drop function if exists public.log_login();
commit;
