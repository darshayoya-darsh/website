-- Rollback of 2026-12-13-audit-service-actor.sql: stop marking service writes.
begin;
drop trigger if exists admin_audit_service_t on public.admin_audit;
drop function if exists public.admin_audit_service();
commit;
