-- صلاحيات التابات لكل مشرف (تجريبي). لا يُشغّل على الحي غير بعد موافقة مصطفى.
-- 1) العمود
begin;

alter table public.admin_grants add column if not exists tabs text[];

alter table public.admin_grants drop constraint if exists admin_grants_tabs_check;
alter table public.admin_grants add constraint admin_grants_tabs_check check (
  tabs is null or (
    cardinality(tabs) >= 1
    and tabs <@ array['overview','stats','community','actadm','alumadm','upload','files','schedule','batch',
                     'admins','team','approvals','changes','grades','misses','content','news','opps','sch','exp',
                     'sugg','msgs','notifs','acad','rescats','accounts','feedback','adocs','trash','audit','logins']::text[]
  )
);

create or replace function public.has_tab(p_tab text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when not public.is_super() then false
    when public.is_root() then true
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and p_tab = any(g.tabs))
  end
$$;

create or replace function public.has_any_tab(p_tabs text[]) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when not public.is_super() then false
    when public.is_root() then true
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs && p_tabs)
  end
$$;

grant execute on function public.has_tab(text) to authenticated;
grant execute on function public.has_any_tab(text[]) to authenticated;
commit;

-- 1b) تصحيح: المشرف بدون أي grant يفضل مسموح زي دلوقتي
create or replace function public.has_tab(p_tab text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when not public.is_super() then false
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then true
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and p_tab = any(g.tabs))
  end
$$;
create or replace function public.has_any_tab(p_tabs text[]) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when not public.is_super() then false
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then true
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs && p_tabs)
  end
$$;

-- 2) حماية الـRPC
CREATE OR REPLACE FUNCTION public.admin_sugg(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_n int; v_status text := p_payload->>'status';
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('sugg') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then raise exception 'id_required'; end if;
  if p_op = 'status' then
    if v_status is null or v_status not in ('received','reviewing','working','done','closed') then raise exception 'bad_status'; end if;
    update public.suggestions set status = v_status, updated_at = now() where id = v_id;
  elsif p_op = 'notes' then
    update public.suggestions set admin_notes = nullif(trim(coalesce(p_payload->>'admin_notes','')), ''), updated_at = now() where id = v_id;
  elsif p_op = 'archive' then
    update public.suggestions set archived = coalesce((p_payload->>'archived')::boolean, true), updated_at = now() where id = v_id;
  elsif p_op = 'delete' then
    delete from public.suggestions where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $function$;

CREATE OR REPLACE FUNCTION public.admin_sch(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.scholarships; v_new boolean := coalesce((p_payload->>'is_new')::boolean, false); v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('sch') then raise exception 'forbidden' using errcode = '42501'; end if;
  r := jsonb_populate_record(null::public.scholarships, p_payload - 'is_new');
  if p_op = 'save' then
    if v_new then
      if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
      insert into public.scholarships (id, sort, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, extra_label, extra_url, pub)
      values (r.id, coalesce(r.sort,0), r.name, r.ar, r.country, coalesce(r.cc,'{}'), coalesce(r.levels,'{}'), coalesce(r.fields,'{}'), coalesce(r.coverage,'{}'), coalesce(r.eligibility,'{}'), coalesce(r.conditions,'{}'), coalesce(r.deadline,''), r.status_note, r.url, r.extra_label, r.extra_url, coalesce(r.pub,'published'));
    else
      if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
      update public.scholarships s set
        sort        = case when p_payload ? 'sort'        then coalesce(r.sort, s.sort) else s.sort end,
        name        = case when p_payload ? 'name'        then r.name else s.name end,
        ar          = case when p_payload ? 'ar'          then r.ar else s.ar end,
        country     = case when p_payload ? 'country'     then r.country else s.country end,
        cc          = case when p_payload ? 'cc'          then coalesce(r.cc, '{}') else s.cc end,
        levels      = case when p_payload ? 'levels'      then coalesce(r.levels, '{}') else s.levels end,
        fields      = case when p_payload ? 'fields'      then coalesce(r.fields, '{}') else s.fields end,
        coverage    = case when p_payload ? 'coverage'    then coalesce(r.coverage, '{}') else s.coverage end,
        eligibility = case when p_payload ? 'eligibility' then coalesce(r.eligibility, '{}') else s.eligibility end,
        conditions  = case when p_payload ? 'conditions'  then coalesce(r.conditions, '{}') else s.conditions end,
        deadline    = case when p_payload ? 'deadline'    then coalesce(r.deadline, '') else s.deadline end,
        status_note = case when p_payload ? 'status_note' then r.status_note else s.status_note end,
        url         = case when p_payload ? 'url'         then r.url else s.url end,
        extra_label = case when p_payload ? 'extra_label' then r.extra_label else s.extra_label end,
        extra_url   = case when p_payload ? 'extra_url'   then r.extra_url else s.extra_url end,
        pub         = case when p_payload ? 'pub'         then coalesce(r.pub, 'published') else s.pub end,
        updated_at  = now()
      where s.id = r.id;
    end if;
  elsif p_op = 'delete' then
    if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
    delete from public.scholarships s where s.id = r.id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'op', p_op);
end $function$;

CREATE OR REPLACE FUNCTION public.admin_exp(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_status text := p_payload->>'status'; v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('exp') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then raise exception 'id_required'; end if;
  if p_op = 'status' then
    if v_status is null or v_status not in ('pending','published','rejected') then raise exception 'bad_status'; end if;
    update public.experiences set status = v_status, reviewed_at = now() where id = v_id;
  elsif p_op = 'delete' then
    delete from public.experiences where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $function$;

CREATE OR REPLACE FUNCTION public.admin_trash(p_op text, p_kind text, p_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int; f public.files; j jsonb;
begin
  if p_kind is null or p_kind not in ('news','opportunity','scholarship','experience','suggestion','file') then raise exception 'bad_kind'; end if;
  if p_kind = 'file' then
    if p_id is not null then
      select * into f from public.files where id = p_id::bigint;
      if not found then raise exception 'not_found'; end if;
      if not public.can_manage_full_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if;
    end if;
  else
    if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.has_tab('trash') then raise exception 'forbidden' using errcode = '42501'; end if;
  end if;
  if p_op = 'trash' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then
      update public.news set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden' where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'file' then
      update public.files set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden' where id = p_id::bigint and deleted_at is null;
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

CREATE OR REPLACE FUNCTION public.admin_file(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; f public.files; v_n int; v_status text := p_payload->>'status';
begin
  if not public.has_any_tab(array['files','upload','batch']) then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then raise exception 'id_required'; end if;
  select * into f from public.files where id = v_id;
  if not found then raise exception 'not_found'; end if;
  if p_op = 'patch' then
    if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    if v_status is not null and v_status is distinct from f.status
       and not public.can_publish(f.faculty, f.category, f.department, f.year) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
    update public.files set
      title      = case when p_payload ? 'title'      then p_payload->>'title' else title end,
      sort_order = case when p_payload ? 'sort_order' then (p_payload->>'sort_order')::int else sort_order end,
      status     = case when p_payload ? 'status'     then p_payload->>'status' else status end
    where id = v_id;
  elsif p_op = 'delete' then
    if not public.can_manage_full_cat(f.faculty, f.category, f.department, f.year) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    delete from public.files where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $function$;

CREATE OR REPLACE FUNCTION public.admin_content(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id bigint;
  v_n integer;
  v_key text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not ((p_op like 'news.%' and public.has_tab('news')) or (p_op like 'opp.%' and public.has_tab('opps')) or (p_op like 'content.%' and public.has_tab('content'))) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_op is null then raise exception 'op_required'; end if;

  if p_op = 'news.save' then
    if (p_payload->>'id') is null or (p_payload->>'id') = '' then
      insert into public.news(chip, title, body, points, image_key, image_alt, source_label, source_href, news_date, status, lang)
      values (p_payload->>'chip', p_payload->>'title', p_payload->>'body',
              coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_payload->'points','[]'::jsonb)) x), '{}'),
              nullif(p_payload->>'image_key',''), nullif(p_payload->>'image_alt',''),
              nullif(p_payload->>'source_label',''), nullif(p_payload->>'source_href',''),
              coalesce((p_payload->>'news_date')::date, current_date),
              coalesce(nullif(p_payload->>'status',''), 'live'),
              coalesce(nullif(p_payload->>'lang',''), 'ar'))
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.news set
        chip = coalesce(nullif(p_payload->>'chip',''), chip),
        title = coalesce(nullif(p_payload->>'title',''), title),
        body = coalesce(nullif(p_payload->>'body',''), body),
        points = case when p_payload ? 'points' then coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'points') x), '{}') else points end,
        image_key = case when p_payload ? 'image_key' then nullif(p_payload->>'image_key','') else image_key end,
        image_alt = case when p_payload ? 'image_alt' then nullif(p_payload->>'image_alt','') else image_alt end,
        source_label = case when p_payload ? 'source_label' then nullif(p_payload->>'source_label','') else source_label end,
        source_href = case when p_payload ? 'source_href' then nullif(p_payload->>'source_href','') else source_href end,
        news_date = coalesce(nullif(p_payload->>'news_date','')::date, news_date),
        status = coalesce(nullif(p_payload->>'status',''), status),
        lang = coalesce(nullif(p_payload->>'lang',''), lang)
      where id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'news.delete' then
    v_id := (p_payload->>'id')::bigint;
    delete from public.news where id = v_id;
    return jsonb_build_object('deleted', v_id);

  elsif p_op = 'opp.save' then
    if (p_payload->>'id') is null or (p_payload->>'id') = '' then
      insert into public.opportunities(section, title, org, kind, description, specialties, audience, conditions, opens_at, closes_at, apply_url, source_url, last_verified, status)
      values (p_payload->>'section', p_payload->>'title', p_payload->>'org', nullif(p_payload->>'kind',''),
              p_payload->>'description',
              coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_payload->'specialties','[]'::jsonb)) x), '{}'),
              nullif(p_payload->>'audience',''), nullif(p_payload->>'conditions',''),
              nullif(p_payload->>'opens_at','')::date, nullif(p_payload->>'closes_at','')::date,
              nullif(p_payload->>'apply_url',''), p_payload->>'source_url',
              coalesce(nullif(p_payload->>'last_verified','')::date, current_date),
              coalesce(nullif(p_payload->>'status',''), 'published'))
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.opportunities set
        section = coalesce(nullif(p_payload->>'section',''), section),
        title = coalesce(nullif(p_payload->>'title',''), title),
        org = coalesce(nullif(p_payload->>'org',''), org),
        kind = case when p_payload ? 'kind' then nullif(p_payload->>'kind','') else kind end,
        description = coalesce(nullif(p_payload->>'description',''), description),
        specialties = case when p_payload ? 'specialties' then coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'specialties') x), '{}') else specialties end,
        audience = case when p_payload ? 'audience' then nullif(p_payload->>'audience','') else audience end,
        conditions = case when p_payload ? 'conditions' then nullif(p_payload->>'conditions','') else conditions end,
        opens_at = case when p_payload ? 'opens_at' then nullif(p_payload->>'opens_at','')::date else opens_at end,
        closes_at = case when p_payload ? 'closes_at' then nullif(p_payload->>'closes_at','')::date else closes_at end,
        apply_url = case when p_payload ? 'apply_url' then nullif(p_payload->>'apply_url','') else apply_url end,
        source_url = coalesce(nullif(p_payload->>'source_url',''), source_url),
        last_verified = coalesce(nullif(p_payload->>'last_verified','')::date, last_verified),
        status = coalesce(nullif(p_payload->>'status',''), status)
      where id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'opp.delete' then
    v_id := (p_payload->>'id')::bigint;
    delete from public.opportunities where id = v_id;
    return jsonb_build_object('deleted', v_id);

  elsif p_op = 'content.save' then
    v_key := p_payload->>'key';
    if v_key is null then raise exception 'key_required'; end if;
    insert into public.site_content_draft(key, value) values (v_key, coalesce(p_payload->>'value',''))
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
    return jsonb_build_object('key', v_key);

  elsif p_op = 'content.discard' then
    v_key := p_payload->>'key';
    delete from public.site_content_draft where key = v_key;
    return jsonb_build_object('discarded', v_key);

  elsif p_op = 'content.publish' then
    v_n := public.content_publish();
    return jsonb_build_object('published', v_n);
  end if;

  raise exception 'unknown_op:%', p_op;
end $function$;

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
  if not ((p_op like 'cat.%' and public.has_tab('rescats')) or (p_op like 'doc.%' and public.has_tab('adocs')) or (p_op like 'faq.%' or p_op like 'switch.%' or p_op like 'prog.%' or p_op like 'lab.%' or p_op like 'res.%' or p_op like 'dict.%' or p_op like 'el.%' and public.has_tab('content'))) then raise exception 'forbidden' using errcode = '42501'; end if;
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
      update public.news set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden' where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'file' then
      update public.files set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden' where id = p_id::bigint and deleted_at is null;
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
end $function$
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
  if not ((p_op like 'cat.%' and public.has_tab('rescats')) or (p_op like 'doc.%' and public.has_tab('adocs')) or ((p_op like 'faq.%' or p_op like 'switch.%' or p_op like 'prog.%' or p_op like 'lab.%' or p_op like 'res.%' or p_op like 'dict.%' or p_op like 'el.%') and public.has_tab('content'))) then raise exception 'forbidden' using errcode = '42501'; end if;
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
end $function$

-- 3) فلترة عناصر الجرسة على التابات
CREATE OR REPLACE FUNCTION public.admin_notif_items()
 RETURNS TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_super boolean := public.is_super();
  v_uid   uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  if not public.admin_notif_is_admin() then return; end if;

  return query
  -- طلبات تعيين/إزالة مشرفين: السوبر أدمن هو اللي بيقرر
  select 'grant:' || r.id::text, 'grant_request', 'approvals',
         jsonb_build_object(
           'action', r.action, 'target_email', r.target_email, 'scope', r.scope,
           'faculty', r.faculty, 'category', r.category, 'track', r.track, 'year', r.year,
           'perms', r.perms, 'requester', coalesce(pr.full_name, pr.email)),
         r.created_at
  from public.admin_requests r
  left join public.profiles pr on pr.id = r.requested_by
  where v_super and public.has_tab('approvals') and r.status = 'pending'

  union all
  -- نتيجة طلب قدّمه الأدمن نفسه (آخر ٣٠ يوم)
  select 'grantres:' || r.id::text, 'grant_result', 'approvals',
         jsonb_build_object(
           'status', r.status, 'action', r.action, 'target_email', r.target_email,
           'faculty', r.faculty, 'track', r.track, 'year', r.year),
         coalesce(r.decided_at, r.created_at)
  from public.admin_requests r
  where r.requested_by = v_uid
    and r.status in ('approved', 'rejected')
    and coalesce(r.decided_at, r.created_at) > now() - interval '30 days'

  union all
  -- طلبات تغيير البيانات الأكاديمية: السوبر أدمن أو مشرف الكلية صاحبة الطلب
  select 'change:' || c.id::text, 'change_request', 'changes',
         jsonb_build_object(
           'student', coalesce(p.full_name, p.email), 'email', p.email,
           'faculty', p.faculty, 'department', p.department, 'year', p.year, 'track', p.track,
           'req_faculty', c.req_faculty, 'req_department', c.req_department,
           'req_year', c.req_year, 'req_track', c.req_track, 'note', c.note),
         c.created_at
  from public.profile_change_requests c
  join public.profiles p on p.id = c.profile_id
  where c.status = 'pending'
    and ((v_super and public.has_tab('changes')) or public.is_faculty_admin(p.faculty))

  union all
  -- رسائل وبلاغات نموذج التواصل
  select 'inbox:' || m.id::text, 'inbox', 'msgs',
         jsonb_build_object('kind', m.kind, 'name', m.name, 'subject', m.subject, 'page', m.page),
         m.created_at
  from public.inbox_messages m
  where v_super and public.has_tab('msgs') and m.read_at is null

  union all
  -- مقترحات جديدة في صندوق المقترحات
  select 'sugg:' || s.id::text, 'suggestion', 'sugg',
         jsonb_build_object('ref', s.ref, 'title', s.title, 'category', s.category),
         s.created_at
  from public.suggestions s
  where v_super and public.has_tab('sugg') and s.status = 'received' and s.archived = false and s.deleted_at is null

  union all
  -- تعليقات عليها بلاغ (إشعار واحد لكل تعليق)
  select 'creport:' || ac.id::text, 'comment_report', 'overview',
         jsonb_build_object('body', left(ac.body, 160), 'reports', count(*)::int),
         max(rep.created_at)
  from public.about_comment_reports rep
  join public.about_comments ac on ac.id = rep.comment_id
  where v_super and public.has_tab('acad') and ac.status = 'live'
  group by ac.id, ac.body

  union all
  -- ردود المساعد اللي اتقيّمت سلبيًا ولسه محدش راجعها
  select 'feedback:' || f.id::text, 'feedback_down', 'feedback',
         jsonb_build_object('question', left(f.question, 160), 'comment', f.comment),
         f.created_at
  from public.agent_feedback f
  where v_super and public.has_tab('feedback') and f.rating = 'down' and f.handled_at is null;
end $function$

-- 4) سياسات RLS
begin;
alter policy acad_ins_super on public.academic_courses with check (public.is_super() and public.has_tab('acad'));
alter policy acad_upd_super on public.academic_courses using (public.is_super() and public.has_tab('acad'));
alter policy acad_del_super on public.academic_courses using (public.is_super() and public.has_tab('acad'));

alter policy grants_write_super_only on public.admin_grants
  using (public.is_super() and public.has_any_tab(array['admins','team','approvals']))
  with check (public.is_super() and public.has_any_tab(array['admins','team','approvals']));
alter policy grants_read_own_or_super on public.admin_grants
  using ((public.is_super() and public.has_any_tab(array['admins','team','approvals'])) or email = public.my_email());

alter policy audit_read_super on public.admin_audit using (public.is_super() and public.has_any_tab(array['audit','logins']));
alter policy requests_read on public.admin_requests using ((public.is_super() and public.has_tab('approvals')) or requested_by = auth.uid());
alter policy alumni_read on public.alumni_profiles using (profile_id = auth.uid() or public.is_faculty_admin(faculty) or (public.is_super() and public.has_tab('alumadm')));
alter policy cg_read on public.community_groups using (public.is_faculty_group_admin(faculty) or (public.is_super() and public.has_tab('community')));

alter policy files_select_scoped on public.files using (public.can_manage_cat(faculty, category, department, year) and public.has_any_tab(array['files','upload','batch']));
alter policy files_update_scoped on public.files using (public.can_manage_cat(faculty, category, department, year) and public.has_any_tab(array['files','upload','batch']));
alter policy files_delete_full on public.files using (public.can_manage_full_cat(faculty, category, department, year) and public.has_any_tab(array['files','upload','batch']));

alter policy inbox_super_select on public.inbox_messages using (public.is_super() and public.has_tab('msgs'));
alter policy inbox_super_update on public.inbox_messages using (public.is_super() and public.has_tab('msgs'));
alter policy inbox_super_delete on public.inbox_messages using (public.is_super() and public.has_tab('msgs'));

alter policy knowledge_ins_super on public.knowledge_docs with check (public.is_super() and public.has_tab('adocs'));
alter policy knowledge_upd_super on public.knowledge_docs using (public.is_super() and public.has_tab('adocs'));
alter policy knowledge_del_super on public.knowledge_docs using (public.is_super() and public.has_tab('adocs'));

alter policy news_read_super on public.news using (public.is_super() and public.has_tab('news'));
alter policy news_ins_super on public.news with check (public.is_super() and public.has_tab('news'));
alter policy news_upd_super on public.news using (public.is_super() and public.has_tab('news'));
alter policy news_del_super on public.news using (public.is_super() and public.has_tab('news'));

alter policy exp_read_own on public.experiences using ((user_id = auth.uid()) or (public.is_super() and public.has_tab('exp')));
alter policy exp_super_upd on public.experiences using (public.is_super() and public.has_tab('exp'));
alter policy exp_super_del on public.experiences using (public.is_super() and public.has_tab('exp'));

alter policy grade_scale_write on public.grade_scale using (public.is_super() and public.has_tab('grades')) with check (public.is_super() and public.has_tab('grades'));
alter policy search_misses_read on public.search_misses using (public.is_super() and public.has_tab('misses'));
alter policy rescat_ins_super on public.resource_categories with check (public.is_super() and public.has_tab('rescats'));
alter policy rescat_upd_super on public.resource_categories using (public.is_super() and public.has_tab('rescats'));
alter policy rescat_del_super on public.resource_categories using (public.is_super() and public.has_tab('rescats'));
alter policy profiles_select_super on public.profiles using (public.is_super() and public.has_any_tab(array['accounts','team','stats','admins']));
commit;
