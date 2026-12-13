-- 2026-12-13 (follow-up): the system marker shown for database-level writes is the Arabic word
-- the admin panel already uses for such rows, so the panel shows no English at all.
-- Rollback: 2026-12-13-audit-service-arabic-ROLLBACK.sql

begin;

create or replace function public.admin_audit_service() returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.actor is null and new.actor_email is null then
    new.actor_email := 'النظام';
  end if;
  return new;
end $$;

drop trigger if exists admin_audit_service_t on public.admin_audit;
create trigger admin_audit_service_t
  before insert on public.admin_audit
  for each row execute function public.admin_audit_service();

-- any row written in the few minutes the English marker was live
update public.admin_audit set actor_email = 'النظام' where actor_email = 'service';

select 'system rows now = ' || count(*)::text as after
  from public.admin_audit where actor_email = 'النظام';

commit;
