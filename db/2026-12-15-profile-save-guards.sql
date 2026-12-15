-- profile_save with the academic guards (the version the platform actually runs).
--
-- db/2026-12-07-profile-save.sql is the first version of this function: identity from auth.uid(),
-- every field validated. It does NOT refuse an academic change; that came later, together with
-- the change-request flow, and only ever existed in the databases. The repo now carries the
-- running version: faculty/department/year/track may only be filled when empty, and clearing
-- them is refused unless a super admin or the faculty admin does it.
-- Definition read from the trial database on 2026-12-15.
-- Rollback: db/2026-12-15-profile-save-guards-ROLLBACK.sql (re-apply db/2026-12-07-profile-save.sql)
begin;

CREATE OR REPLACE FUNCTION public.profile_save(p_full_name text DEFAULT NULL::text, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text, p_lang text DEFAULT NULL::text, p_avatar_path text DEFAULT NULL::text, p_clear text[] DEFAULT '{}'::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  u uuid := auth.uid();
  v_name text := nullif(btrim(coalesce(p_full_name,'')), '');
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_lang text := nullif(btrim(coalesce(p_lang,'')), '');
  v_av text := nullif(btrim(coalesce(p_avatar_path,'')), '');
  cur public.profiles;
begin
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  select * into cur from public.profiles p where p.id = u;
  if cur.id is null or cur.status <> 'active' then raise exception 'الحساب غير متاح' using errcode = '42501'; end if;

  if p_clear is not null and exists (select 1 from unnest(p_clear) k
     where k not in ('full_name','faculty','department','year','track','lang','avatar_path')) then
    raise exception 'طلب غير صالح' using errcode = '22023';
  end if;

  -- مسح البيانات الأكاديمية معناه إنه يقدر يعيد كتابتها من جديد، فممنوع على غير الأدمن.
  if p_clear is not null and p_clear && array['faculty','department','year','track']::text[]
     and not (public.is_super() or public.is_faculty_admin(cur.faculty)) then
    raise exception 'مش مسموح تمسح بياناتك الدراسية — ابعت طلب تغيير' using errcode = '42501';
  end if;

  if p_full_name is not null and (v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80
     or v_name ~ '[@<>/\\]' or v_name ~* 'https?:|www\.' or v_name ~ '[[:cntrl:]]') then
    raise exception 'الاسم غير مقبول' using errcode = '22023';
  end if;

  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~* 'https?:|www\.' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~* 'https?:|www\.' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;
  if v_lang is not null and v_lang not in ('ar','en') then raise exception 'اللغة غير مقبولة' using errcode = '22023'; end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  if v_av is not null and (v_av not like u::text || '/%' or v_av ~ '\.\.' or v_av ~ '[[:cntrl:]]') then
    raise exception 'مسار الصورة غير مقبول' using errcode = '22023';
  end if;

    if v_fac is not null and cur.faculty is not null and v_fac <> cur.faculty then
      raise exception 'تغيير الكلية محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if v_dept is not null and cur.department is not null and v_dept <> cur.department then
      raise exception 'تغيير القسم محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if v_track is not null and cur.track is not null and v_track <> cur.track then
      raise exception 'تغيير الشعبة محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if p_year is not null and cur.year is not null and p_year <> cur.year then
      raise exception 'تغيير السنة محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;

  update public.profiles set
    full_name = case when 'full_name' = any(p_clear) then null else coalesce(v_name, full_name) end,
    faculty = case when 'faculty' = any(p_clear) then null else coalesce(v_fac, faculty) end,
    department = case when 'department' = any(p_clear) then null else coalesce(v_dept, department) end,
    year = case when 'year' = any(p_clear) then null else coalesce(p_year, year) end,
    track = case when 'track' = any(p_clear) then null else coalesce(v_track, track) end,
    lang = case when 'lang' = any(p_clear) then null else coalesce(v_lang, lang) end,
    avatar_path = case when 'avatar_path' = any(p_clear) then null else coalesce(v_av, avatar_path) end
  where id = u;

  return (select jsonb_build_object('id', p.id, 'full_name', p.full_name, 'faculty', p.faculty,
            'department', p.department, 'year', p.year, 'track', p.track, 'lang', p.lang,
            'avatar_path', p.avatar_path) from public.profiles p where p.id = u);
end $function$;
commit;
