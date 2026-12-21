-- Rollback of 2026-12-13-audit-ip.sql: stop recording the IP on audit rows.
begin;
drop trigger if exists admin_audit_ip_t on public.admin_audit;
drop function if exists public.admin_audit_ip();
drop function if exists public.audit_ip();
commit;
