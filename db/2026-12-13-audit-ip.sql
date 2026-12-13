-- 2026-12-13: record the client IP on every admin_audit row, not only on sign-ins.
-- Approach: one read-only helper + one BEFORE INSERT trigger on admin_audit, so every
-- existing and future audit writer picks it up without touching any audit function.
-- Rollback: 2026-12-13-audit-ip-ROLLBACK.sql

begin;

-- Client IP from the request headers the API layer forwards. Returns null outside a
-- request (cron jobs, migrations, direct SQL) and for anything that is not an IP.
create or replace function public.audit_ip() returns text
language plpgsql
stable
set search_path to 'public'
as $$
declare
  v text;
begin
  begin
    v := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
  exception when others then
    v := '';
  end;
  v := btrim(split_part(v, ',', 1));
  if v !~ '^[0-9a-fA-F:.]{3,45}$' then
    return null;
  end if;
  return v;
end $$;

create or replace function public.admin_audit_ip() returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v text := public.audit_ip();
begin
  if v is not null then
    new.detail := coalesce(new.detail, '{}'::jsonb) || jsonb_build_object('ip', v);
  end if;
  return new;
end $$;

drop trigger if exists admin_audit_ip_t on public.admin_audit;
create trigger admin_audit_ip_t
  before insert on public.admin_audit
  for each row execute function public.admin_audit_ip();

revoke all on function public.audit_ip() from public, anon;
grant execute on function public.audit_ip() to authenticated, service_role;

commit;
