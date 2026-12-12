-- بند ١ (الباقي): طبقة الكتابة الوحيدة للوحة — تجارب، مقترحات، منح، ملفات.
-- كل دالة security definer بتتحقق بنفس شرط RLS الموجود بالحرف، فمفيش أي صلاحية بتتغير:
--   experiences.update/delete → is_super()          (زي exp_super_upd / exp_super_del)
--   suggestions (كل حاجة)     → is_super()          (زي sugg_super_all)
--   scholarships insert/update/delete → is_super()  (زي sch_ins_super / sch_upd_super / sch_del_super)
--   files.update → can_manage_cat(faculty, category, department, year)
--   files.delete → can_manage_full_cat(faculty, category, department, year)
-- RLS تفضل شغالة كخط تاني، والسجل (التريجرات) بيسجل كل حاجة زي ما هو.
begin;

-- ---------- التجارب ----------
create or replace function public.admin_exp(p_op text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_status text := p_payload->>'status'; v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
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
end $$;
revoke all on function public.admin_exp(text, jsonb) from public, anon;
grant execute on function public.admin_exp(text, jsonb) to authenticated;

-- ---------- المقترحات ----------
create or replace function public.admin_sugg(p_op text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_n int; v_status text := p_payload->>'status';
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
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
end $$;
revoke all on function public.admin_sugg(text, jsonb) from public, anon;
grant execute on function public.admin_sugg(text, jsonb) to authenticated;

-- ---------- المنح ----------
create or replace function public.admin_sch(p_op text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r public.scholarships; v_new boolean := coalesce((p_payload->>'is_new')::boolean, false); v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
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
end $$;
revoke all on function public.admin_sch(text, jsonb) from public, anon;
grant execute on function public.admin_sch(text, jsonb) to authenticated;

-- ---------- الملفات (بنفس صلاحيات النطاق الموجودة) ----------
create or replace function public.admin_file(p_op text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; f public.files; v_n int;
begin
  if v_id is null then raise exception 'id_required'; end if;
  select * into f from public.files where id = v_id;
  if not found then raise exception 'not_found'; end if;
  if p_op = 'patch' then
    if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then
      raise exception 'forbidden' using errcode = '42501';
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
end $$;
revoke all on function public.admin_file(text, jsonb) from public, anon;
grant execute on function public.admin_file(text, jsonb) to authenticated;

commit;
