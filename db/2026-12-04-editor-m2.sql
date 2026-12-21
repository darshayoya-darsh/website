-- Editor M2: the virtual lab table. Super admin adds a simulation (PhET, Walter Fendt,
-- Ray Optics or an external link) to a topic in the lab page, hides it or deletes it.
-- Members read live rows only; writes are super admin only; every change is undoable
-- from the same change log as M1.
begin;

create table if not exists public.lab_sims (
  id bigserial primary key,
  pos int not null default 0 check (pos between 0 and 9999),
  section_id text not null check (section_id ~ '^[a-z]{3,20}$'),
  sub_id text not null default '' check (sub_id = '' or sub_id ~ '^[a-z0-9_-]{1,40}$'),
  topic text not null check (char_length(topic) between 3 and 200),
  kind text not null check (kind in ('phet','fendt','ray','link')),
  sim_id text check (sim_id is null or sim_id ~ '^[A-Za-z0-9._-]{2,80}$'),
  label text not null check (char_length(label) between 2 and 120),
  url text check (url is null or url ~ '^https://[^\s]{4,300}$'),
  source text check (source is null or char_length(source) <= 120),
  status text not null default 'live' check (status in ('live','hidden')),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint lab_sims_shape check (
    (kind in ('phet','fendt') and sim_id is not null) or
    (kind = 'link' and url is not null) or
    (kind = 'ray')
  )
);
create unique index if not exists lab_sims_uniq on public.lab_sims
  (section_id, sub_id, topic, kind, coalesce(sim_id, ''), coalesce(url, ''));
create index if not exists lab_sims_sec_idx on public.lab_sims (section_id, sub_id, pos, id);
alter table public.lab_sims enable row level security;

drop trigger if exists content_touch_l on public.lab_sims;
create trigger content_touch_l before update on public.lab_sims for each row execute function public.content_touch();
drop trigger if exists hist_lab_sims on public.lab_sims;
create trigger hist_lab_sims after insert or update or delete on public.lab_sims for each row execute function public.content_hist_trg();

-- undo: same function as M1 plus the lab table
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

  elsif h.tbl = 'lab_sims' then
    if h.op = 'insert' then
      delete from public.lab_sims where id = h.key::bigint;
    else
      insert into public.lab_sims(id, pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint,
                coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'section_id', coalesce(h.old_value->>'sub_id', ''),
                h.old_value->>'topic', h.old_value->>'kind', h.old_value->>'sim_id',
                h.old_value->>'label', h.old_value->>'url', h.old_value->>'source',
                coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, section_id = excluded.section_id, sub_id = excluded.sub_id,
          topic = excluded.topic, kind = excluded.kind, sim_id = excluded.sim_id, label = excluded.label,
          url = excluded.url, source = excluded.source, status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.lab_sims_id_seq', greatest(coalesce((select max(id) from public.lab_sims), 1), 1));
    end if;

  else
    raise exception 'unknown_table';
  end if;

  update public.content_history set undone = true where id = h.id;
  return jsonb_build_object('ok', true, 'tbl', h.tbl, 'key', h.key);
end $$;
revoke all on function public.content_undo(bigint) from anon, public;
grant execute on function public.content_undo(bigint) to authenticated;

drop policy if exists lab_read_live on public.lab_sims;
drop policy if exists lab_read_super on public.lab_sims;
drop policy if exists lab_ins_super on public.lab_sims;
drop policy if exists lab_upd_super on public.lab_sims;
drop policy if exists lab_del_super on public.lab_sims;
create policy lab_read_live on public.lab_sims for select to authenticated using (status = 'live');
create policy lab_read_super on public.lab_sims for select to authenticated using (public.is_super());
create policy lab_ins_super on public.lab_sims for insert to authenticated with check (public.is_super());
create policy lab_upd_super on public.lab_sims for update to authenticated using (public.is_super()) with check (public.is_super());
create policy lab_del_super on public.lab_sims for delete to authenticated using (public.is_super());

revoke all on public.lab_sims from anon, authenticated, public;
grant select (id, pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status) on public.lab_sims to authenticated;
grant insert (pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status) on public.lab_sims to authenticated;
grant update (pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status) on public.lab_sims to authenticated;
grant delete on public.lab_sims to authenticated;
grant usage, select on sequence public.lab_sims_id_seq to authenticated;

commit;
