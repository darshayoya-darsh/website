-- Per-section community links (WhatsApp community, Telegram bot). One row per section of a batch.
-- Read: public. Write: same scope rules as schedules (can_manage_cat). No seed data on purpose.
begin;
create table if not exists public.batch_links (
  id           bigint generated always as identity primary key,
  faculty      text not null,
  category     text not null default 'basic' check (category in ('basic','special')),
  department   text not null,
  year         smallint not null check (year between 1 and 4),
  track        text not null default '' check (char_length(track) <= 60),   -- '' = department has a single section
  whatsapp_url text check (whatsapp_url is null or (char_length(whatsapp_url) <= 300 and whatsapp_url ~ '^https://(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)/[A-Za-z0-9_/?=&.%-]+$')),
  telegram_url text check (telegram_url is null or (char_length(telegram_url) <= 300 and telegram_url ~ '^https://(t\.me|telegram\.me)/[A-Za-z0-9_/?=&.%+-]+$')),
  updated_by   uuid default auth.uid(),
  updated_at   timestamptz not null default now(),
  unique (faculty, category, department, year, track)
);
alter table public.batch_links enable row level security;
drop policy if exists batch_links_read on public.batch_links;
drop policy if exists batch_links_insert on public.batch_links;
drop policy if exists batch_links_update on public.batch_links;
drop policy if exists batch_links_delete on public.batch_links;
create policy batch_links_read   on public.batch_links for select using (true);
create policy batch_links_insert on public.batch_links for insert with check (public.can_manage_cat(faculty, category, department, year));
create policy batch_links_update on public.batch_links for update using (public.can_manage_cat(faculty, category, department, year)) with check (public.can_manage_cat(faculty, category, department, year));
create policy batch_links_delete on public.batch_links for delete using (public.can_manage_full_cat(faculty, category, department, year));
revoke all on public.batch_links from anon, authenticated, public;
grant select on public.batch_links to anon, authenticated;
grant insert, update, delete on public.batch_links to authenticated;

create or replace function public.batch_links_touch() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
revoke all on function public.batch_links_touch() from anon, authenticated, public;
drop trigger if exists batch_links_touch on public.batch_links;
create trigger batch_links_touch before insert or update on public.batch_links for each row execute function public.batch_links_touch();

-- audit: reuse audit_trg with a branch for this table
CREATE OR REPLACE FUNCTION public.audit_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  elsif tg_table_name = 'batch_links' then
    d := jsonb_build_object('faculty', r->'faculty','dept', r->'department','year', r->'year','section', r->'track','has_whatsapp', (r->>'whatsapp_url') is not null,'has_telegram', (r->>'telegram_url') is not null); tgt := 'batch_links ' || coalesce(r->>'id','');
  elsif tg_table_name = 'schedules' then
    d := jsonb_build_object('id', r->'id'); tgt := 'schedule ' || coalesce(r->>'id','');
  end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), act, tgt, coalesce(d,'{}'::jsonb));
  return coalesce(new, old);
end $function$;
revoke all on function public.audit_trg() from anon, authenticated, public;
drop trigger if exists audit_batch_links on public.batch_links;
create trigger audit_batch_links after insert or update or delete on public.batch_links for each row execute function public.audit_trg();
commit;
