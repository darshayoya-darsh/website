-- Editor M1: site text and contacts, FAQ items, section switches, program open/close and hours.
-- Members read published values only. Drafts live in their own table, super admin only.
-- Every write is super admin only (public.is_super(): aal2 + fresh TOTP), matching the news pattern.
-- Every published change is recorded in public.content_history and can be undone from the panel.
begin;

-- ---------- 1. published site text (key -> value) ----------
create table if not exists public.site_content (
  key text primary key check (key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'),
  value text not null default '' check (char_length(value) <= 4000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.site_content enable row level security;

-- ---------- 2. drafts (super admin only) ----------
create table if not exists public.site_content_draft (
  key text primary key check (key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'),
  value text not null default '' check (char_length(value) <= 4000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.site_content_draft enable row level security;

-- ---------- 3. FAQ items ----------
create table if not exists public.site_faq (
  id bigserial primary key,
  pos int not null default 0 check (pos between 0 and 999),
  q text not null check (char_length(q) between 4 and 300),
  a text not null check (char_length(a) between 4 and 4000),
  status text not null default 'live' check (status in ('live','hidden')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index if not exists site_faq_pos_idx on public.site_faq (status, pos, id);
alter table public.site_faq enable row level security;

-- ---------- 4. section switches ----------
create table if not exists public.site_switches (
  key text primary key check (key ~ '^[a-z]{3,20}$'),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.site_switches enable row level security;

-- ---------- 5. program open/close and hours ----------
create table if not exists public.program_settings (
  program_id text primary key check (program_id ~ '^[a-z0-9_-]{2,40}$'),
  is_open boolean,
  hours text check (hours is null or char_length(hours) <= 120),
  lang text check (lang is null or char_length(lang) <= 120),
  duration text check (duration is null or char_length(duration) <= 120),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.program_settings enable row level security;

-- ---------- 6. change log ----------
create table if not exists public.content_history (
  id bigserial primary key,
  ts timestamptz not null default now(),
  tbl text not null,
  key text,
  op text not null check (op in ('insert','update','delete')),
  old_value jsonb,
  new_value jsonb,
  actor uuid,
  actor_email text,
  undone boolean not null default false
);
create index if not exists content_history_ts_idx on public.content_history (ts desc, id desc);
alter table public.content_history enable row level security;

-- ---------- touch: updated_at ----------
create or replace function public.content_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists content_touch_t on public.site_content;
create trigger content_touch_t before update on public.site_content for each row execute function public.content_touch();
drop trigger if exists content_touch_d on public.site_content_draft;
create trigger content_touch_d before update on public.site_content_draft for each row execute function public.content_touch();
drop trigger if exists content_touch_f on public.site_faq;
create trigger content_touch_f before update on public.site_faq for each row execute function public.content_touch();
drop trigger if exists content_touch_s on public.site_switches;
create trigger content_touch_s before update on public.site_switches for each row execute function public.content_touch();
drop trigger if exists content_touch_p on public.program_settings;
create trigger content_touch_p before update on public.program_settings for each row execute function public.content_touch();

-- ---------- history + activity log ----------
create or replace function public.content_hist_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end;
  k text;
  a uuid := auth.uid();
begin
  k := coalesce(n->>'key', o->>'key', n->>'program_id', o->>'program_id', n->>'id', o->>'id');
  insert into public.content_history(tbl, key, op, old_value, new_value, actor, actor_email)
  values (tg_table_name, k, lower(tg_op), o, n, a, (select email from public.profiles where id = a));
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'content.' || lower(tg_op), tg_table_name || ' ' || coalesce(k, '?'),
          jsonb_build_object('table', tg_table_name, 'key', k));
  return coalesce(new, old);
end $$;
revoke all on function public.content_hist_trg() from anon, authenticated, public;
drop trigger if exists hist_site_content on public.site_content;
create trigger hist_site_content after insert or update or delete on public.site_content for each row execute function public.content_hist_trg();
drop trigger if exists hist_site_faq on public.site_faq;
create trigger hist_site_faq after insert or update or delete on public.site_faq for each row execute function public.content_hist_trg();
drop trigger if exists hist_site_switches on public.site_switches;
create trigger hist_site_switches after insert or update or delete on public.site_switches for each row execute function public.content_hist_trg();
drop trigger if exists hist_program_settings on public.program_settings;
create trigger hist_program_settings after insert or update or delete on public.program_settings for each row execute function public.content_hist_trg();

-- ---------- publish: drafts -> published ----------
create or replace function public.content_publish() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  insert into public.site_content(key, value, updated_at, updated_by)
    select key, value, now(), auth.uid() from public.site_content_draft
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
  get diagnostics n = row_count;
  delete from public.site_content_draft;
  return n;
end $$;

-- ---------- undo one change from the log ----------
create or replace function public.content_undo(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare h public.content_history;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  select * into h from public.content_history where id = p_id;
  if h.id is null then raise exception 'not_found'; end if;
  if h.undone then raise exception 'already_undone'; end if;

  if h.tbl = 'site_content' then
    if h.op = 'insert' then
      delete from public.site_content where key = h.key;
    else
      insert into public.site_content(key, value, updated_at, updated_by)
        values (h.key, coalesce(h.old_value->>'value', ''), now(), auth.uid())
        on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'site_faq' then
    if h.op = 'insert' then
      delete from public.site_faq where id = h.key::bigint;
    else
      insert into public.site_faq(id, pos, q, a, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint,
                coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'q', h.old_value->>'a',
                coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, q = excluded.q, a = excluded.a,
          status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.site_faq_id_seq', greatest(coalesce((select max(id) from public.site_faq), 1), 1));
    end if;

  elsif h.tbl = 'site_switches' then
    if h.op = 'insert' then
      delete from public.site_switches where key = h.key;
    else
      insert into public.site_switches(key, enabled, updated_at, updated_by)
        values (h.key, coalesce((h.old_value->>'enabled')::boolean, true), now(), auth.uid())
        on conflict (key) do update set enabled = excluded.enabled, updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'program_settings' then
    if h.op = 'insert' then
      delete from public.program_settings where program_id = h.key;
    else
      insert into public.program_settings(program_id, is_open, hours, lang, duration, updated_at, updated_by)
        values (h.key, (h.old_value->>'is_open')::boolean,
                h.old_value->>'hours', h.old_value->>'lang', h.old_value->>'duration', now(), auth.uid())
        on conflict (program_id) do update set is_open = excluded.is_open, hours = excluded.hours,
          lang = excluded.lang, duration = excluded.duration, updated_at = now(), updated_by = auth.uid();
    end if;
  else
    raise exception 'unknown_table';
  end if;

  update public.content_history set undone = true where id = h.id;
  return jsonb_build_object('ok', true, 'tbl', h.tbl, 'key', h.key);
end $$;

revoke all on function public.content_publish() from anon, public;
revoke all on function public.content_undo(bigint) from anon, public;
grant execute on function public.content_publish() to authenticated;
grant execute on function public.content_undo(bigint) to authenticated;

-- ---------- RLS ----------
drop policy if exists content_read_auth on public.site_content;
drop policy if exists content_ins_super on public.site_content;
drop policy if exists content_upd_super on public.site_content;
create policy content_read_auth on public.site_content for select to authenticated using (true);
create policy content_ins_super on public.site_content for insert to authenticated with check (public.is_super());
create policy content_upd_super on public.site_content for update to authenticated using (public.is_super()) with check (public.is_super());

drop policy if exists draft_all_super on public.site_content_draft;
create policy draft_all_super on public.site_content_draft for all to authenticated using (public.is_super()) with check (public.is_super());

drop policy if exists faq_read_live on public.site_faq;
drop policy if exists faq_read_super on public.site_faq;
drop policy if exists faq_ins_super on public.site_faq;
drop policy if exists faq_upd_super on public.site_faq;
drop policy if exists faq_del_super on public.site_faq;
create policy faq_read_live on public.site_faq for select to authenticated using (status = 'live');
create policy faq_read_super on public.site_faq for select to authenticated using (public.is_super());
create policy faq_ins_super on public.site_faq for insert to authenticated with check (public.is_super());
create policy faq_upd_super on public.site_faq for update to authenticated using (public.is_super()) with check (public.is_super());
create policy faq_del_super on public.site_faq for delete to authenticated using (public.is_super());

drop policy if exists sw_read_auth on public.site_switches;
drop policy if exists sw_ins_super on public.site_switches;
drop policy if exists sw_upd_super on public.site_switches;
create policy sw_read_auth on public.site_switches for select to authenticated using (true);
create policy sw_ins_super on public.site_switches for insert to authenticated with check (public.is_super());
create policy sw_upd_super on public.site_switches for update to authenticated using (public.is_super()) with check (public.is_super());

drop policy if exists prog_read_auth on public.program_settings;
drop policy if exists prog_ins_super on public.program_settings;
drop policy if exists prog_upd_super on public.program_settings;
create policy prog_read_auth on public.program_settings for select to authenticated using (true);
create policy prog_ins_super on public.program_settings for insert to authenticated with check (public.is_super());
create policy prog_upd_super on public.program_settings for update to authenticated using (public.is_super()) with check (public.is_super());

drop policy if exists hist_read_super on public.content_history;
create policy hist_read_super on public.content_history for select to authenticated using (public.is_super());

-- ---------- grants ----------
revoke all on public.site_content from anon, authenticated, public;
grant select (key, value, updated_at) on public.site_content to authenticated;
grant insert (key, value) on public.site_content to authenticated;
grant update (value) on public.site_content to authenticated;

revoke all on public.site_content_draft from anon, authenticated, public;
grant select, insert, update, delete on public.site_content_draft to authenticated;

revoke all on public.site_faq from anon, authenticated, public;
grant select (id, pos, q, a, status, updated_at) on public.site_faq to authenticated;
grant insert (pos, q, a, status) on public.site_faq to authenticated;
grant update (pos, q, a, status) on public.site_faq to authenticated;
grant delete on public.site_faq to authenticated;
grant usage, select on sequence public.site_faq_id_seq to authenticated;

revoke all on public.site_switches from anon, authenticated, public;
grant select (key, enabled, updated_at) on public.site_switches to authenticated;
grant insert (key, enabled) on public.site_switches to authenticated;
grant update (enabled) on public.site_switches to authenticated;

revoke all on public.program_settings from anon, authenticated, public;
grant select (program_id, is_open, hours, lang, duration, updated_at) on public.program_settings to authenticated;
grant insert (program_id, is_open, hours, lang, duration) on public.program_settings to authenticated;
grant update (is_open, hours, lang, duration) on public.program_settings to authenticated;

revoke all on public.content_history from anon, authenticated, public;
grant select on public.content_history to authenticated;

commit;
