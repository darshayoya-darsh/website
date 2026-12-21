-- 2026-12-13: database-level writes are recorded as 'service' instead of an empty actor.
-- actor is a uuid column, so 'service' cannot go there; the marker goes in actor_email, which is
-- what the admin panel and the security watch read. A BEFORE INSERT trigger does it for every
-- audit writer at once. Rows that already name a person are untouched.
-- Rollback: 2026-12-13-audit-service-actor-ROLLBACK.sql

begin;

select 'BEFORE: rows with no actor in the last 7 days = ' || count(*)::text as before
  from public.admin_audit where actor is null and ts > now() - interval '7 days';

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

drop trigger if exists admin_audit_service_t on public.admin_audit;
create trigger admin_audit_service_t
  before insert on public.admin_audit
  for each row execute function public.admin_audit_service();

commit;

-- proof in a separate transaction, rolled back so no test row is kept
begin;
insert into public.admin_audit(actor, actor_email, action, target, detail)
values (null, null, 'test.service_actor', 'test 1', '{}'::jsonb)
returning 'AFTER: inserted service row actor_email = ' || coalesce(actor_email,'NULL') as proof;
insert into public.admin_audit(actor, actor_email, action, target, detail)
values ('48eea8eb-97a9-4a22-be5a-76f3307049ee', 'mustafatitios.u@gmail.com', 'test.human_actor', 'test 2', '{}'::jsonb)
returning 'AFTER: inserted human row actor_email = ' || coalesce(actor_email,'NULL') as proof2;
rollback;
