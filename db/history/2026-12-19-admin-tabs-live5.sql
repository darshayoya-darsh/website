begin;
CREATE OR REPLACE FUNCTION public.alumni_admin_add(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint;
        v_faculty text := nullif(p_payload->>'faculty','');
        v_email   text := nullif(p_payload->>'email','');
begin
  if not (public.is_faculty_admin(v_faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not public.has_tab('alumadm') then raise exception 'forbidden' using errcode = '42501'; end if;
  -- مفيش إضافة من غير إقرار المشرف إن الخريج موافق على ظهور اسمه.
  if coalesce(p_payload->>'consent','false') <> 'true' then
    raise exception 'consent_required' using errcode = '22000';
  end if;
  if nullif(p_payload->>'full_name','') is null or v_email is null then
    raise exception 'name_and_email_required' using errcode = '22000';
  end if;
  if exists (select 1 from public.alumni_profiles where lower(email) = lower(v_email) and deleted_at is null) then
    raise exception 'already_exists' using errcode = '23505';
  end if;
  -- بيدخل مسودة دايماً: النشر من القائمة، وبيعدي على نفس حارس المحتوى.
  insert into public.alumni_profiles (
    full_name, faculty, department, grad_year, job_title, employer, city, country,
    linkedin_url, portfolio_url, email, phone, owner_id, status,
    consent_at, consent_version, visibility, open_to_mentoring, open_to_contact)
  values (
    p_payload->>'full_name', v_faculty, nullif(p_payload->>'department',''),
    nullif(p_payload->>'grad_year','')::smallint, nullif(p_payload->>'job_title',''),
    nullif(p_payload->>'employer',''), nullif(p_payload->>'city',''),
    coalesce(nullif(p_payload->>'country',''),'Egypt'), nullif(p_payload->>'linkedin_url',''),
    nullif(p_payload->>'portfolio_url',''), v_email, nullif(p_payload->>'phone',''),
    auth.uid(), 'draft', now(), 'admin-v1',
    coalesce(nullif(p_payload->>'visibility',''),'members'), false, false)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'draft');
end $function$;
CREATE OR REPLACE FUNCTION public.alumni_admin_review(p_id bigint, p_status text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.alumni_profiles;
begin
  if p_status not in ('draft','pending','published','rejected','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if not public.has_tab('alumadm') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if p_status in ('published','archived','draft') then
    if not public.can_publish(a.faculty) then
      raise exception 'publish_forbidden' using errcode='42501';
    end if;
  elsif p_status = 'rejected' then
    if not public.can_review_content(a.faculty) then
      raise exception 'review_forbidden' using errcode='42501';
    end if;
  end if;
  update public.alumni_profiles
     set status = p_status,
         review_note = case when p_status = 'rejected'
           then nullif(trim(coalesce(p_note,'')),'') else review_note end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id
  returning * into a;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $function$;
CREATE OR REPLACE FUNCTION public.community_assign_admin(p_faculty text, p_profile_id uuid, p_role text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_role not in ('primary','backup') then raise exception 'bad_role' using errcode='22000'; end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;
  insert into public.faculty_group_admins (faculty, profile_id, role)
  values (p_faculty, p_profile_id, p_role)
  on conflict (faculty, role) do update
    set profile_id = excluded.profile_id, assigned_at = now(), assigned_by = auth.uid();
  return jsonb_build_object('ok', true, 'faculty', p_faculty, 'role', p_role);
end $function$;
CREATE OR REPLACE FUNCTION public.study_admin_board()
 RETURNS TABLE(user_id uuid, name text, total_minutes bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select b.user_id, coalesce(public.study_name_of(b.user_id), b.nickname), coalesce((select sum(d.seconds) from public.study_daily d where d.user_id = b.user_id), 0) / 60
    from public.study_board b order by 3 desc, 2 limit 500;
end $function$;
CREATE OR REPLACE FUNCTION public.study_admin_remove(p_nick text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.study_board where lower(nickname) = lower(btrim(p_nick));
  get diagnostics n = row_count;
  return n;
end $function$;
CREATE OR REPLACE FUNCTION public.study_admin_remove_user(p_user uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.study_board where user_id = p_user;
  get diagnostics n = row_count; return n;
end $function$;
CREATE OR REPLACE FUNCTION public.admin_sessions_cleanup(p_hours integer DEFAULT 12)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('logins') then raise exception 'forbidden' using errcode = '42501'; end if;
    with admins as (
        select r.user_id from public.root_admins r
        union
        select p.id from public.profiles p
          join public.admin_grants g on lower(g.email) = lower(p.email)
    ), gone as (
        delete from auth.sessions s
         using admins a
         where s.user_id = a.user_id
           and coalesce(s.refreshed_at, s.updated_at, s.created_at) < now() - make_interval(hours => p_hours)
        returning 1
    )
    select count(*) into n from gone;
    return n;
end $function$;
CREATE OR REPLACE FUNCTION public.profile_admin_set(p_profile_id uuid, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s public.profiles;
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
begin
  select * into s from public.profiles where id = p_profile_id;
  if s.id is null then raise exception 'الطالب غير موجود' using errcode = '22023'; end if;
  if not (public.is_super() or public.is_faculty_admin(s.faculty)) then
    raise exception 'مالكش صلاحية على الكلية دي' using errcode = '42501';
  end if;
  if not public.has_tab('accounts') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  update public.profiles set
    faculty = coalesce(v_fac, faculty), department = coalesce(v_dept, department),
    year = coalesce(p_year, year), track = coalesce(v_track, track)
  where id = p_profile_id;
  return (select jsonb_build_object('id', p.id, 'faculty', p.faculty, 'department', p.department,
            'year', p.year, 'track', p.track) from public.profiles p where p.id = p_profile_id);
end $function$;
CREATE OR REPLACE FUNCTION public.set_super(p_email text, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t public.profiles;
begin
  if not public.is_root() then raise exception 'هذا الإجراء للسوبر أدمن الأساسي فقط'; end if;
  if not public.has_tab('admins') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into t from public.profiles where lower(email) = lower(trim(p_email));
  if t.id is null then raise exception 'لا يوجد حساب بهذا البريد. يجب أن يسجّل أولًا.'; end if;
  if exists(select 1 from public.root_admins where user_id = t.id) then
    raise exception 'لا يمكن تغيير صلاحية السوبر أدمن الأساسي';
  end if;
  update public.profiles set role = case when p_on then 'admin' else 'student' end where id = t.id;
end $function$;
commit;
