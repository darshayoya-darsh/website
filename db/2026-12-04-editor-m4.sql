-- Editor M4: program page content. The special-program page text (about, highlight box,
-- why / careers / gains lists) becomes editable from the panel on top of the built-in
-- values. A null column means "use the built-in value", so nothing changes until edited.
begin;

alter table public.program_settings add column if not exists about text
  check (about is null or char_length(about) <= 2000);
alter table public.program_settings add column if not exists highlight_title text
  check (highlight_title is null or char_length(highlight_title) <= 160);
alter table public.program_settings add column if not exists highlight_text text
  check (highlight_text is null or char_length(highlight_text) <= 1000);
alter table public.program_settings add column if not exists why text[]
  check (why is null or coalesce(array_length(why, 1), 0) <= 10);
alter table public.program_settings add column if not exists careers text[]
  check (careers is null or coalesce(array_length(careers, 1), 0) <= 10);
alter table public.program_settings add column if not exists gains text[]
  check (gains is null or coalesce(array_length(gains, 1), 0) <= 10);

revoke update (about, highlight_title, highlight_text, why, careers, gains) on public.program_settings from anon, public;
grant select (about, highlight_title, highlight_text, why, careers, gains) on public.program_settings to authenticated;
grant update (about, highlight_title, highlight_text, why, careers, gains) on public.program_settings to authenticated;
grant insert (about, highlight_title, highlight_text, why, careers, gains) on public.program_settings to authenticated;

-- undo: the M3 function plus the new program content columns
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
      insert into public.program_settings(program_id, is_open, hours, lang, duration, about,
                 highlight_title, highlight_text, why, careers, gains, updated_at, updated_by)
        values (h.key, (h.old_value->>'is_open')::boolean, h.old_value->>'hours', h.old_value->>'lang',
                h.old_value->>'duration', h.old_value->>'about', h.old_value->>'highlight_title',
                h.old_value->>'highlight_text',
                case when h.old_value->'why' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'why') x), '{}') end,
                case when h.old_value->'careers' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'careers') x), '{}') end,
                case when h.old_value->'gains' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'gains') x), '{}') end,
                now(), auth.uid())
        on conflict (program_id) do update set is_open = excluded.is_open, hours = excluded.hours,
          lang = excluded.lang, duration = excluded.duration, about = excluded.about,
          highlight_title = excluded.highlight_title, highlight_text = excluded.highlight_text,
          why = excluded.why, careers = excluded.careers, gains = excluded.gains,
          updated_at = now(), updated_by = auth.uid();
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

commit;
