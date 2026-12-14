-- Sync the repo with what the trial database actually runs (2026-12-15).
-- These definitions were read out of the trial database (pg_get_functiondef) because the
-- repo had no migration for them: the change-request path, the academic-field audit and
-- the admin helpers. Nothing here is new behaviour; it is the code the platform already runs.
-- Source: project jmasuuflxbpomzodiyqo (trial), 2026-12-15.
begin;
CREATE OR REPLACE FUNCTION public.admin_audit_ip()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v text := public.audit_ip();
begin
  if v is not null then
    new.detail := coalesce(new.detail, '{}'::jsonb) || jsonb_build_object('ip', v);
  end if;
  return new;
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.admin_audit_service()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.actor is null and new.actor_email is null then
    new.actor_email := 'service';
  end if;
  return new;
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.audit_ip()
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  v text;
begin
  begin
    v := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
  exception when others then
    v := '';
  end;
  v := btrim(split_part(v, ',', 1));
  if v !~ '^[0-9a-fA-F:.]{3,45}$' then
    return null;
  end if;
  return v;
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.faculty_ids()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$ select array['boys-cairo','girls-cairo','boys-assiut','girls-assiut']::text[] $function$


-- ----

CREATE OR REPLACE FUNCTION public.is_faculty_admin_of(p_profile_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.profiles p where p.id = p_profile_id and public.is_faculty_admin(p.faculty))
$function$


-- ----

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
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.profile_change_decide(p_id bigint, p_approve boolean, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.profile_change_requests;
  s public.profiles;
  u uuid := auth.uid();
begin
  select * into r from public.profile_change_requests where id = p_id for update;
  if r.id is null then raise exception 'الطلب غير موجود' using errcode = '22023'; end if;
  if r.status <> 'pending' then raise exception 'الطلب اتحسم قبل كده' using errcode = '22023'; end if;
  select * into s from public.profiles where id = r.profile_id;
  if not (public.is_super() or public.is_faculty_admin(s.faculty)) then
    raise exception 'مالكش صلاحية على الكلية دي' using errcode = '42501';
  end if;
  if p_approve then
    update public.profiles set
      faculty = coalesce(r.req_faculty, faculty), department = coalesce(r.req_department, department),
      year = coalesce(r.req_year, year), track = coalesce(r.req_track, track)
    where id = r.profile_id;
  end if;
  update public.profile_change_requests set
    status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = u, decided_at = now(), decision_note = left(coalesce(p_note,''), 500)
  where id = p_id;
  return jsonb_build_object('id', p_id, 'status', case when p_approve then 'approved' else 'rejected' end);
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.profile_change_list()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'profile_id', r.profile_id,
    'student_name', p.full_name, 'student_email', p.email,
    'faculty', p.faculty, 'department', p.department, 'year', p.year, 'track', p.track,
    'req_faculty', r.req_faculty, 'req_department', r.req_department, 'req_year', r.req_year,
    'req_track', r.req_track, 'note', r.note, 'status', r.status,
    'created_at', r.created_at, 'decision_note', r.decision_note) order by r.created_at desc), '[]'::jsonb)
  from public.profile_change_requests r join public.profiles p on p.id = r.profile_id
  where public.is_super() or public.is_faculty_admin(p.faculty)
$function$


-- ----

CREATE OR REPLACE FUNCTION public.profile_change_request(p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  u uuid := auth.uid();
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_id bigint;
begin
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.status = 'active') then
    raise exception 'الحساب غير متاح' using errcode = '42501';
  end if;
  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  if v_fac is null and v_dept is null and p_year is null and v_track is null then
    raise exception 'مفيش تغيير مطلوب' using errcode = '22023';
  end if;
  if exists (select 1 from public.profile_change_requests r where r.profile_id = u and r.status = 'pending') then
    raise exception 'عندك طلب مفتوح بالفعل' using errcode = '22023';
  end if;
  insert into public.profile_change_requests (profile_id, req_faculty, req_department, req_year, req_track, note)
  values (u, v_fac, v_dept, p_year, v_track, left(coalesce(p_note,''), 500)) returning id into v_id;
  return v_id;
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.profiles_audit_academic()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if (old.faculty, old.department, old.year, old.track)
     is distinct from (new.faculty, new.department, new.year, new.track) then
    insert into public.admin_audit(actor, actor_email, action, target, detail)
    values (auth.uid(), (select p.email from public.profiles p where p.id = auth.uid()),
            'profiles.academic_change', 'profile ' || new.id,
            jsonb_build_object(
              'from', jsonb_build_object('faculty',old.faculty,'department',old.department,'year',old.year,'track',old.track),
              'to', jsonb_build_object('faculty',new.faculty,'department',new.department,'year',new.year,'track',new.track)));
  end if;
  return new;
end $function$


-- ----

CREATE OR REPLACE FUNCTION public.student_count()
 RETURNS bigint
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select count(*)::bigint from public.profiles $function$
-- The three triggers that drive those functions, also missing from the repo.
drop trigger if exists admin_audit_ip_t on public.admin_audit;
create trigger admin_audit_ip_t before insert on public.admin_audit
  for each row execute function public.admin_audit_ip();

drop trigger if exists admin_audit_service_t on public.admin_audit;
create trigger admin_audit_service_t before insert on public.admin_audit
  for each row execute function public.admin_audit_service();

drop trigger if exists profiles_audit_academic_t on public.profiles;
create trigger profiles_audit_academic_t after update on public.profiles
  for each row execute function public.profiles_audit_academic();

commit;
