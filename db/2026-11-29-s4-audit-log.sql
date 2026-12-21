-- S4: append-only audit log for admin actions. Read: super admin only. No client write path.
begin;
create table if not exists public.admin_audit (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  actor uuid,
  actor_email text,
  action text not null,
  target text not null,
  detail jsonb not null default '{}'::jsonb
);
alter table public.admin_audit enable row level security;
revoke all on public.admin_audit from anon, authenticated, public;
grant select on public.admin_audit to authenticated;
drop policy if exists audit_read_super on public.admin_audit;
create policy audit_read_super on public.admin_audit for select to authenticated using (public.is_super());
create index if not exists admin_audit_ts_idx on public.admin_audit(ts desc);

create or replace function public.audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; o jsonb; a uuid; d jsonb; act text; tgt text;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  a := coalesce(auth.uid(), nullif(r->>'uploaded_by','')::uuid, nullif(r->>'requested_by','')::uuid);
  act := lower(tg_table_name || '.' || tg_op);
  if tg_table_name = 'files' then
    d := jsonb_build_object('id', r->'id','faculty', r->'faculty','dept', r->'department','year', r->'year','course', r->'course_code','title', r->'title','kind', r->'kind','status', r->'status');
    tgt := 'file ' || (r->>'id');
  elsif tg_table_name = 'admin_grants' then
    d := jsonb_build_object('email', r->'email','scope', r->'scope','faculty', r->'faculty','category', r->'category','track', r->'track','year', r->'year','perms', r->'perms');
    tgt := 'grant ' || (r->>'id');
  elsif tg_table_name = 'admin_requests' then
    d := jsonb_build_object('action', r->'action','target', r->'target_email','scope', r->'scope','faculty', r->'faculty','track', r->'track','year', r->'year','perms', r->'perms','status', r->'status');
    tgt := 'request ' || (r->>'id');
  elsif tg_table_name = 'profiles' then
    if tg_op <> 'UPDATE' or (o->>'role') is not distinct from (r->>'role') then return coalesce(new, old); end if;
    d := jsonb_build_object('email', r->'email','from', o->'role','to', r->'role');
    tgt := 'profile ' || (r->>'id'); act := 'profiles.role_change';
  elsif tg_table_name = 'schedules' then
    d := jsonb_build_object('id', r->'id'); tgt := 'schedule ' || coalesce(r->>'id','');
  end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), act, tgt, coalesce(d,'{}'::jsonb));
  return coalesce(new, old);
end $$;
revoke all on function public.audit_trg() from anon, authenticated, public;

drop trigger if exists audit_files on public.files;
create trigger audit_files after insert or update or delete on public.files for each row execute function public.audit_trg();
drop trigger if exists audit_grants on public.admin_grants;
create trigger audit_grants after insert or update or delete on public.admin_grants for each row execute function public.audit_trg();
drop trigger if exists audit_requests on public.admin_requests;
create trigger audit_requests after insert or update on public.admin_requests for each row execute function public.audit_trg();
drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after update on public.profiles for each row execute function public.audit_trg();
drop trigger if exists audit_schedules on public.schedules;
create trigger audit_schedules after insert or update or delete on public.schedules for each row execute function public.audit_trg();
commit;
