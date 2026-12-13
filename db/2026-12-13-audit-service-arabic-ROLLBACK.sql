-- Rollback of 2026-12-13-audit-service-arabic.sql: back to the English marker.
begin;
create or replace function public.admin_audit_service() returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.actor is null and new.actor_email is null then
    new.actor_email := 'service';
  end if;
  return new;
end $$;
update public.admin_audit set actor_email = 'service' where actor_email = 'النظام';
commit;
