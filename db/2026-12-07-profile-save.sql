-- Student profile writes go through one function instead of a direct PATCH.
-- Identity comes from auth.uid() only; every field is validated by format.
-- Phase 1, last step. Rollback: db/2026-12-07-profile-save-ROLLBACK.sql
-- Note: the column UPDATE grant on profiles is NOT revoked here. That is a later,
-- separate step, after the frontend is live on rpc (see docs/phase1-protected-writes-plan.md).
begin;

create or replace function public.profile_save(
  p_full_name   text     default null,
  p_faculty     text     default null,
  p_department  text     default null,
  p_year        smallint default null,
  p_track       text     default null,
  p_lang        text     default null,
  p_avatar_path text     default null,
  p_clear       text[]   default '{}'
) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  u uuid := auth.uid();
  v_name  text := nullif(btrim(coalesce(p_full_name,'')), '');
  v_fac   text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept  text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_lang  text := nullif(btrim(coalesce(p_lang,'')), '');
  v_av    text := nullif(btrim(coalesce(p_avatar_path,'')), '');
begin
  -- الهوية من الجلسة بس. مفيش id جاي من العميل.
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.status = 'active') then
    raise exception 'الحساب غير متاح' using errcode = '42501';
  end if;

  -- أسماء الأعمدة المسموح تفريغها، ومفيش غيرها.
  if p_clear is not null and exists (
       select 1 from unnest(p_clear) k
       where k not in ('full_name','faculty','department','year','track','lang','avatar_path')) then
    raise exception 'طلب غير صالح' using errcode = '22023';
  end if;

  -- الاسم: 2..80 حرف، بدون رموز أو روابط أو رموز تحكم.
  if p_full_name is not null and (v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80
     or v_name ~ '[@<>/\\]' or v_name ~* 'https?:|www\.' or v_name ~ '[[:cntrl:]]') then
    raise exception 'الاسم غير مقبول' using errcode = '22023';
  end if;

  -- الكلية والقسم والشعبة نص حر من قوائم الفرونت، فالتقق شكلي: طول 60، بدون رموز أو روابط أو تحكم.
  if v_fac is not null and (char_length(v_fac) > 60 or v_fac ~ '[@<>\\]' or v_fac ~* 'https?:|www\.' or v_fac ~ '[[:cntrl:]]') then
    raise exception 'بيانات الكلية غير مقبولة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~* 'https?:|www\.' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~* 'https?:|www\.' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;

  if v_lang is not null and v_lang not in ('ar','en') then
    raise exception 'اللغة غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then
    raise exception 'السنة غير مقبولة' using errcode = '22023';
  end if;

  -- صورة الحساب: مسار داخل مجلد صاحب الطلب بس، بدون رجوع للخلف.
  if v_av is not null and (v_av not like u::text || '/%' or v_av ~ '\.\.' or v_av ~ '[[:cntrl:]]') then
    raise exception 'مسار الصورة غير مقبول' using errcode = '22023';
  end if;

  update public.profiles set
    full_name   = case when 'full_name'   = any(p_clear) then null else coalesce(v_name,  full_name)   end,
    faculty     = case when 'faculty'     = any(p_clear) then null else coalesce(v_fac,   faculty)     end,
    department  = case when 'department'  = any(p_clear) then null else coalesce(v_dept,  department)  end,
    year        = case when 'year'        = any(p_clear) then null else coalesce(p_year,  year)        end,
    track       = case when 'track'       = any(p_clear) then null else coalesce(v_track, track)       end,
    lang        = case when 'lang'        = any(p_clear) then null else coalesce(v_lang,  lang)        end,
    avatar_path = case when 'avatar_path' = any(p_clear) then null else coalesce(v_av,    avatar_path) end
  where id = u;

  return (select jsonb_build_object(
            'id', p.id, 'full_name', p.full_name, 'faculty', p.faculty, 'department', p.department,
            'year', p.year, 'track', p.track, 'lang', p.lang, 'avatar_path', p.avatar_path)
          from public.profiles p where p.id = u);
end $$;

revoke all on function public.profile_save(text,text,text,smallint,text,text,text,text[]) from public, anon;
grant execute on function public.profile_save(text,text,text,smallint,text,text,text,text[]) to authenticated;

commit;
