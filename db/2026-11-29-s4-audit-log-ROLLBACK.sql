drop trigger if exists audit_files on public.files; drop trigger if exists audit_grants on public.admin_grants;
drop trigger if exists audit_requests on public.admin_requests; drop trigger if exists audit_profiles on public.profiles;
drop trigger if exists audit_schedules on public.schedules; drop function if exists public.audit_trg();
-- table kept (data); drop table public.admin_audit; to remove fully
