-- بند ١ (تكملة): باب كتابة واحد للجداول اللي كانت اللوحة بتكتب فيها مباشر من المتصفح.
-- الجداول: site_faq · site_switches · program_settings · lab_sims · research_resources ·
--          resource_categories · site_dict · el_names · knowledge_docs (مستندات المساعد)
--
-- الشكل نفس admin_content بالظبط: دالة واحدة (p_op, p_payload) بتتحقق من is_super()
-- جوه القاعدة قبل أي كتابة، والـRLS تفضل خط تاني زي ما هي. مفيش أي تغيير في مين يقدر
-- يعمل إيه: كل الجداول دي أصلاً سوبر أدمن بس، والشروط نفسها اللي كانت في السياسات.
--
-- إدارة صلاحيات المشرفين (admin_grants) مش داخلة هنا بالقصد: كتابتها مربوطة بمصفوفة
-- الصلاحيات، وأي دالة security definer عليها هتحتاج تعيد نفس منطق السياسات بالظبط،
-- وده تغيير في المصفوفة ممنوع. سايبينها زي ما هي لحد قرار صاحب المنصة.

begin;

create or replace function public.admin_write(p_op text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_id    bigint;
  v_n     integer;
  v_key   text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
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
end $$;

-- نفس نمط admin_content: مفيش تنفيذ للزائر، والمسجّلين بس (والدالة نفسها بترفض غير السوبر).
revoke all on function public.admin_write(text, jsonb) from public, anon;
grant execute on function public.admin_write(text, jsonb) to authenticated;

commit;
