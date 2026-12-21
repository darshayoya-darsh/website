-- Editor M3: the research resources table. Super admin adds a research resource
-- (database, repository, publisher, data set, tool, course, index or opportunity),
-- hides it or deletes it. Built-in resources stay as they are; these rows are extra.
begin;

create table if not exists public.research_resources (
  id text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  pos int not null default 0 check (pos between 0 and 9999),
  name text not null check (char_length(name) between 2 and 120),
  ar text not null check (char_length(ar) between 2 and 160),
  url text not null check (url ~ '^https://[^\s]{4,255}$'),
  kind text not null check (kind in ('database','repository','publisher','data','tool','course','index','opportunity')),
  access text not null default 'free' check (access in ('free','subscription')),
  level text not null default 'beginner' check (level in ('beginner','intermediate','advanced')),
  disc text[] not null check (
    array_length(disc, 1) between 1 and 4 and
    disc <@ array['physics','math','chemistry','biology','botany','zoology','astro','cs','ai']
  ),
  about text not null check (char_length(about) between 20 and 1000),
  uses text[] not null default '{}' check (coalesce(array_length(uses, 1), 0) between 1 and 6),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'live' check (status in ('live','hidden')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index if not exists research_res_status_idx on public.research_resources (status, pos, id);
alter table public.research_resources enable row level security;

drop trigger if exists content_touch_r on public.research_resources;
create trigger content_touch_r before update on public.research_resources for each row execute function public.content_touch();
drop trigger if exists hist_research_resources on public.research_resources;
create trigger hist_research_resources after insert or update or delete on public.research_resources for each row execute function public.content_hist_trg();

-- undo: the M2 function plus the research table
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
        values ((h.old_value->>'id')::bigint, coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'q', h.old_value->>'a', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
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
        values (h.key, (h.old_value->>'is_open')::boolean, h.old_value->>'hours', h.old_value->>'lang',
                h.old_value->>'duration', now(), auth.uid())
        on conflict (program_id) do update set is_open = excluded.is_open, hours = excluded.hours,
          lang = excluded.lang, duration = excluded.duration, updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'lab_sims' then
    if h.op = 'insert' then
      delete from public.lab_sims where id = h.key::bigint;
    else
      insert into public.lab_sims(id, pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint, coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'section_id', coalesce(h.old_value->>'sub_id', ''), h.old_value->>'topic',
                h.old_value->>'kind', h.old_value->>'sim_id', h.old_value->>'label', h.old_value->>'url',
                h.old_value->>'source', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, section_id = excluded.section_id, sub_id = excluded.sub_id,
          topic = excluded.topic, kind = excluded.kind, sim_id = excluded.sim_id, label = excluded.label,
          url = excluded.url, source = excluded.source, status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.lab_sims_id_seq', greatest(coalesce((select max(id) from public.lab_sims), 1), 1));
    end if;

  elsif h.tbl = 'research_resources' then
    if h.op = 'insert' then
      delete from public.research_resources where id = h.key;
    else
      insert into public.research_resources(id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status, updated_at, updated_by)
        values (h.key, coalesce((h.old_value->>'pos')::int, 0), h.old_value->>'name', h.old_value->>'ar',
                h.old_value->>'url', h.old_value->>'kind', coalesce(h.old_value->>'access', 'free'),
                coalesce(h.old_value->>'level', 'beginner'),
                coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'disc') x), '{}'),
                h.old_value->>'about',
                coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'uses') x), '{}'),
                h.old_value->>'note', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, name = excluded.name, ar = excluded.ar, url = excluded.url,
          kind = excluded.kind, access = excluded.access, level = excluded.level, disc = excluded.disc,
          about = excluded.about, uses = excluded.uses, note = excluded.note, status = excluded.status,
          updated_at = now(), updated_by = auth.uid();
    end if;

  else
    raise exception 'unknown_table';
  end if;

  update public.content_history set undone = true where id = h.id;
  return jsonb_build_object('ok', true, 'tbl', h.tbl, 'key', h.key);
end $$;
revoke all on function public.content_undo(bigint) from anon, public;
grant execute on function public.content_undo(bigint) to authenticated;

drop policy if exists res_read_live on public.research_resources;
drop policy if exists res_read_super on public.research_resources;
drop policy if exists res_ins_super on public.research_resources;
drop policy if exists res_upd_super on public.research_resources;
drop policy if exists res_del_super on public.research_resources;
create policy res_read_live on public.research_resources for select to authenticated using (status = 'live');
create policy res_read_super on public.research_resources for select to authenticated using (public.is_super());
create policy res_ins_super on public.research_resources for insert to authenticated with check (public.is_super());
create policy res_upd_super on public.research_resources for update to authenticated using (public.is_super()) with check (public.is_super());
create policy res_del_super on public.research_resources for delete to authenticated using (public.is_super());

revoke all on public.research_resources from anon, authenticated, public;
grant select (id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status) on public.research_resources to authenticated;
grant insert (id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status) on public.research_resources to authenticated;
grant update (pos, name, ar, url, kind, access, level, disc, about, uses, note, status) on public.research_resources to authenticated;
grant delete on public.research_resources to authenticated;

-- fix: the news source-link check used a repetition count above 255, which PostgreSQL
-- rejects at insert time, so any news item with a source link failed to save.
alter table public.news drop constraint if exists news_source_href_check;
alter table public.news add constraint news_source_href_check
  check (source_href is null or source_href ~ '^https://[^\s]{4,255}$');

commit;
