begin;

CREATE OR REPLACE FUNCTION public.admin_write(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id    bigint;
  v_n     integer;
  v_key   text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not (
       (p_op like 'faq.%'    and public.has_tab('content'))
    or (p_op like 'switch.%' and public.has_tab('content'))
    or (p_op like 'prog.%'   and public.has_tab('content'))
    or (p_op like 'lab.%'    and public.has_tab('content'))
    or (p_op like 'res.%'    and public.has_tab('content'))
    or (p_op like 'dict.%'   and public.has_tab('content'))
    or (p_op like 'el.%'     and public.has_tab('content'))
    or (p_op like 'cat.%'    and public.has_tab('rescats'))
    or (p_op like 'doc.%'    and public.has_tab('adocs'))
  ) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_op is null then raise exception 'op_required'; end if;

  ---------------------------------------------------------------- FAQ
  if p_op = 'faq.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.site_faq (pos, q, a, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.q, v.a, coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.site_faq, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.site_faq t set
        pos        = coalesce(v.pos, t.pos),
        q          = coalesce(v.q, t.q),
        a          = coalesce(v.a, t.a),
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.site_faq, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'faq.delete' then
    delete from public.site_faq where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------------- switches (upsert by key)
  elsif p_op = 'switch.save' then
    update public.site_switches t set
      enabled    = coalesce(v.enabled, t.enabled),
      updated_at = now(),
      updated_by = auth.uid()
      from (select * from jsonb_populate_record(null::public.site_switches, p_payload)) v
     where t.key = p_payload->>'key';
    if found then return jsonb_build_object('key', p_payload->>'key'); end if;
    insert into public.site_switches (key, enabled, updated_at, updated_by)
    select v.key, coalesce(v.enabled, true), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.site_switches, p_payload)) v;
    return jsonb_build_object('key', p_payload->>'key');

  elsif p_op = 'prog.save' then
    update public.program_settings t set
      is_open         = case when jsonb_exists(p_payload, 'is_open')         then v.is_open         else t.is_open         end,
      hours           = case when jsonb_exists(p_payload, 'hours')           then v.hours           else t.hours           end,
      lang            = case when jsonb_exists(p_payload, 'lang')            then v.lang            else t.lang            end,
      duration        = case when jsonb_exists(p_payload, 'duration')        then v.duration        else t.duration        end,
      about           = case when jsonb_exists(p_payload, 'about')           then v.about           else t.about           end,
      highlight_title = case when jsonb_exists(p_payload, 'highlight_title') then v.highlight_title else t.highlight_title end,
      highlight_text  = case when jsonb_exists(p_payload, 'highlight_text')  then v.highlight_text  else t.highlight_text  end,
      why             = case when jsonb_exists(p_payload, 'why')             then v.why             else t.why             end,
      careers         = case when jsonb_exists(p_payload, 'careers')         then v.careers         else t.careers         end,
      gains           = case when jsonb_exists(p_payload, 'gains')           then v.gains           else t.gains           end,
      updated_at      = now(),
      updated_by      = auth.uid()
      from (select * from jsonb_populate_record(null::public.program_settings, p_payload)) v
     where t.program_id = p_payload->>'program_id';
    if found then return jsonb_build_object('program_id', p_payload->>'program_id'); end if;
    insert into public.program_settings
      (program_id, is_open, hours, lang, duration, about,
       highlight_title, highlight_text, why, careers, gains, updated_at, updated_by)
    select v.program_id, v.is_open, v.hours, v.lang, v.duration, v.about,
           v.highlight_title, v.highlight_text, v.why, v.careers, v.gains, now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.program_settings, p_payload)) v;
    return jsonb_build_object('program_id', p_payload->>'program_id');

  elsif p_op = 'lab.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.lab_sims
        (pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.section_id, coalesce(v.sub_id, ''), v.topic, v.kind,
             v.sim_id, v.label, v.url, v.source, coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.lab_sims, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.lab_sims t set
        pos        = coalesce(v.pos, t.pos),
        section_id = coalesce(v.section_id, t.section_id),
        sub_id     = coalesce(v.sub_id, t.sub_id),
        topic      = coalesce(v.topic, t.topic),
        kind       = coalesce(v.kind, t.kind),
        sim_id     = case when jsonb_exists(p_payload, 'sim_id') then v.sim_id else t.sim_id end,
        label      = coalesce(v.label, t.label),
        url        = case when jsonb_exists(p_payload, 'url')    then v.url    else t.url    end,
        source     = case when jsonb_exists(p_payload, 'source') then v.source else t.source end,
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.lab_sims, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'lab.delete' then
    delete from public.lab_sims where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------------- research resources
  elsif p_op = 'res.save' then
    if coalesce(p_payload->>'id', '') <> '' then
      v_key := p_payload->>'id';
      update public.research_resources t set
        pos        = coalesce(v.pos, t.pos),
        name       = coalesce(v.name, t.name),
        ar         = coalesce(v.ar, t.ar),
        url        = coalesce(v.url, t.url),
        kind       = coalesce(v.kind, t.kind),
        access     = coalesce(v.access, t.access),
        level      = coalesce(v.level, t.level),
        disc       = coalesce(v.disc, t.disc),
        about      = coalesce(v.about, t.about),
        uses       = coalesce(v.uses, t.uses),
        note       = case when jsonb_exists(p_payload, 'note') then v.note else t.note end,
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.research_resources, p_payload)) v
       where t.id = v_key;
      if found then return jsonb_build_object('id', v_key); end if;
    end if;
    insert into public.research_resources
      (id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status, updated_at, updated_by)
    select v.id, coalesce(v.pos, 0), v.name, v.ar, v.url, v.kind,
           coalesce(v.access, 'free'), coalesce(v.level, 'beginner'), v.disc, v.about,
           coalesce(v.uses, '{}'), v.note, coalesce(v.status, 'live'), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.research_resources, p_payload)) v;
    return jsonb_build_object('id', p_payload->>'id');

  elsif p_op = 'res.delete' then
    delete from public.research_resources where id = p_payload->>'id';
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------- resource categories (upsert by id)
  elsif p_op = 'cat.save' then
    if coalesce(p_payload->>'id', '') <> '' then
      v_key := p_payload->>'id';
      update public.resource_categories t set
        ar   = coalesce(v.ar, t.ar),
        en   = case when jsonb_exists(p_payload, 'en') then v.en else t.en end,
        icon = coalesce(v.icon, t.icon),
        pos  = coalesce(v.pos, t.pos)
        from (select * from jsonb_populate_record(null::public.resource_categories, p_payload)) v
       where t.id = v_key;
      if found then return jsonb_build_object('id', v_key); end if;
    end if;
    insert into public.resource_categories (id, ar, en, icon, pos)
    select v.id, v.ar, v.en, coalesce(v.icon, 'books'), coalesce(v.pos, 0)
      from (select * from jsonb_populate_record(null::public.resource_categories, p_payload)) v;
    return jsonb_build_object('id', p_payload->>'id');

  elsif p_op = 'cat.delete' then
    delete from public.resource_categories where id = p_payload->>'id';
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ---------------------------------------------------------- dictionary
  elsif p_op = 'dict.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.site_dict (pos, en, ar, def, subject, area, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.en, v.ar, v.def, v.subject, coalesce(v.area, 'عام'),
             coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.site_dict, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.site_dict t set
        pos        = coalesce(v.pos, t.pos),
        en         = coalesce(v.en, t.en),
        ar         = coalesce(v.ar, t.ar),
        def        = coalesce(v.def, t.def),
        subject    = coalesce(v.subject, t.subject),
        area       = coalesce(v.area, t.area),
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.site_dict, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'dict.delete' then
    delete from public.site_dict where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------- element names (upsert by z)
  elsif p_op = 'el.save' then
    update public.el_names t set
      ar         = coalesce(v.ar, t.ar),
      status     = coalesce(v.status, t.status),
      updated_at = now(),
      updated_by = auth.uid()
      from (select * from jsonb_populate_record(null::public.el_names, p_payload)) v
     where t.z = (p_payload->>'z')::int;
    if found then return jsonb_build_object('z', p_payload->>'z'); end if;
    insert into public.el_names (z, ar, status, updated_at, updated_by)
    select v.z, v.ar, coalesce(v.status, 'live'), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.el_names, p_payload)) v;
    return jsonb_build_object('z', p_payload->>'z');

  elsif p_op = 'el.delete' then
    delete from public.el_names where z = (p_payload->>'z')::int;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------ assistant documents
  elsif p_op = 'doc.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.knowledge_docs (slug, title, body, source_url, updated_at)
      select v.slug, v.title, v.body, v.source_url, now()
        from (select * from jsonb_populate_record(null::public.knowledge_docs, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.knowledge_docs t set
        slug       = coalesce(v.slug, t.slug),
        title      = coalesce(v.title, t.title),
        body       = coalesce(v.body, t.body),
        source_url = case when jsonb_exists(p_payload, 'source_url') then v.source_url else t.source_url end,
        updated_at = now()
        from (select * from jsonb_populate_record(null::public.knowledge_docs, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'doc.delete' then
    delete from public.knowledge_docs where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);
  end if;

  raise exception 'unknown_op:%', p_op;
end $function$;

CREATE OR REPLACE FUNCTION public.admin_trash(p_op text, p_kind text, p_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int; f public.files; j jsonb;
begin
  if not public.has_tab('trash') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('news','opportunity','scholarship','experience','suggestion','file') then raise exception 'bad_kind'; end if;

  if p_kind = 'file' then
    if p_id is not null then
      select * into f from public.files where id = p_id::bigint;
      if not found then raise exception 'not_found'; end if;
      if not public.can_manage_full_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if;
    end if;
  else
    if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  end if;

  if p_op = 'trash' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then
      update public.news set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden'
       where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'file' then
      update public.files set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden'
       where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = now(), deleted_by = auth.uid() where id = p_id and deleted_at is null;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    else update public.suggestions set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    end if;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true, 'op', 'trash', 'kind', p_kind, 'id', p_id);
  elsif p_op = 'restore' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then
      update public.news set status = coalesce(deleted_prev_status, 'live'), deleted_prev_status = null, deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'file' then
      update public.files set status = coalesce(deleted_prev_status, 'live'), deleted_prev_status = null, deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = null, deleted_by = null where id = p_id;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = null, deleted_by = null where id = p_id::bigint;
    else update public.suggestions set deleted_at = null, deleted_by = null where id = p_id::bigint;
    end if;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true, 'op', 'restore', 'kind', p_kind, 'id', p_id);
  elsif p_op = 'list' then
    if p_kind = 'news' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.news where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'opportunity' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.opportunities where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'scholarship' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id, ar as label, deleted_at from public.scholarships where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'experience' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.experiences where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'suggestion' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.suggestions where deleted_at is not null order by deleted_at desc limit 200) x;
    else
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.files where deleted_at is not null order by deleted_at desc limit 200) x;
    end if;
    return j;
  else
    raise exception 'bad_op';
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.content_publish()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not public.has_tab('content') then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.site_content(key, value, updated_at, updated_by)
    select key, value, now(), auth.uid() from public.site_content_draft
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
  get diagnostics n = row_count;
  delete from public.site_content_draft;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.admin_file_move(p_id bigint, p_faculty text, p_department text, p_year smallint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ declare f public.files; begin
  if not public.has_any_tab(array['files','upload','batch']) then raise exception 'forbidden' using errcode='42501'; end if;
  select * into f from public.files where id = p_id; if not found then raise exception 'not_found'; end if;
  if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.can_manage_cat(p_faculty, f.category, p_department, p_year) then raise exception 'target_forbidden' using errcode='42501'; end if;
  update public.files set faculty = p_faculty, department = p_department, year = p_year where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id); end $function$;

CREATE OR REPLACE FUNCTION public.dict_set_linkable(p_id bigint, p_linkable boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ begin
  if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.has_tab('content') then raise exception 'forbidden' using errcode='42501'; end if;
  update public.site_dict set linkable = p_linkable where id = p_id; if not found then raise exception 'not_found'; end if; end $function$;

alter policy faq_ins_super on public.site_faq with check (public.is_super() and public.has_tab('content'));
alter policy faq_upd_super on public.site_faq using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy faq_del_super on public.site_faq using (public.is_super() and public.has_tab('content'));
alter policy sw_ins_super on public.site_switches with check (public.is_super() and public.has_tab('content'));
alter policy sw_upd_super on public.site_switches using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy prog_ins_super on public.program_settings with check (public.is_super() and public.has_tab('content'));
alter policy prog_upd_super on public.program_settings using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy lab_ins_super on public.lab_sims with check (public.is_super() and public.has_tab('content'));
alter policy lab_upd_super on public.lab_sims using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy lab_del_super on public.lab_sims using (public.is_super() and public.has_tab('content'));
alter policy res_ins_super on public.research_resources with check (public.is_super() and public.has_tab('content'));
alter policy res_upd_super on public.research_resources using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy res_del_super on public.research_resources using (public.is_super() and public.has_tab('content'));
alter policy dict_ins_super on public.site_dict with check (public.is_super() and public.has_tab('content'));
alter policy dict_upd_super on public.site_dict using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy dict_del_super on public.site_dict using (public.is_super() and public.has_tab('content'));
alter policy eln_ins_super on public.el_names with check (public.is_super() and public.has_tab('content'));
alter policy eln_upd_super on public.el_names using (public.is_super() and public.has_tab('content')) with check (public.is_super() and public.has_tab('content'));
alter policy eln_del_super on public.el_names using (public.is_super() and public.has_tab('content'));
alter policy opp_ins_super on public.opportunities with check (public.is_super() and public.has_tab('opps'));
alter policy opp_upd_super on public.opportunities using (public.is_super() and public.has_tab('opps')) with check (public.is_super() and public.has_tab('opps'));
alter policy opp_del_super on public.opportunities using (public.is_super() and public.has_tab('opps'));
alter policy opp_read_super on public.opportunities using (public.is_super() and public.has_tab('opps'));
alter policy sch_ins_super on public.scholarships with check (public.is_super() and public.has_tab('sch'));
alter policy sch_upd_super on public.scholarships using (public.is_super() and public.has_tab('sch')) with check (public.is_super() and public.has_tab('sch'));
alter policy sch_del_super on public.scholarships using (public.is_super() and public.has_tab('sch'));
alter policy sch_read_super on public.scholarships using (public.is_super() and public.has_tab('sch'));
alter policy sugg_super_all on public.suggestions using (public.is_super() and public.has_tab('sugg')) with check (public.is_super() and public.has_tab('sugg'));
alter policy files_write_scoped on public.files with check (public.can_manage_cat(faculty, category, department, year) and public.has_any_tab(array['files','upload','batch']));

commit;
