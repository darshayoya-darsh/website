-- P0 fix (17 Dec 2026): publishing a file needed can_publish only on the update path.
-- A direct INSERT into public.files skipped it: a batch admin whose grant has
-- can_publish = false could insert a row with status = 'live' and students in that
-- cohort saw it immediately. The same insert also skipped the upload pipeline's
-- checks (MIME allowlist, magic bytes, 25 MB cap) and could point b2_key at any
-- object, including another faculty's file.
--
-- This closes both on the database side, without changing any admin's permissions:
--   * scope:    can_manage_cat(faculty, category, department, year)  (same as admin_file)
--   * publish:  status 'live' is downgraded to 'hidden' when can_publish() is false
--   * storage:  b2_key must sit under <faculty>/<category>/<department>/y<year>/
--   * owner:    uploaded_by is stamped from the session
-- file_insert() is the single entry point the app should call once the Worker is
-- redeployed (same rules, one place). Until then the trigger covers direct inserts.
begin;

create or replace function public.files_insert_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  v_pref text;
begin
  if new.faculty is null or new.department is null or new.year is null or new.category is null or new.kind is null then
    raise exception 'أكمل كل الحقول المطلوبة.' using errcode = '22023';
  end if;
  if not public.is_super() then
    if not public.can_manage_cat(new.faculty, new.category, new.department, new.year) then
      raise exception 'ليس لديك صلاحية على هذا النطاق.' using errcode = '42501';
    end if;
    v_pref := regexp_replace(new.faculty||'/'||new.category||'/'||new.department||'/y'||new.year::text||'/','[^A-Za-z0-9_./-]','_','g');
    if regexp_replace(coalesce(new.b2_key,''),'[^A-Za-z0-9_./-]','_','g') not like v_pref||'%' then
      raise exception 'مسار الملف لازم يكون داخل نطاقك.' using errcode = '42501';
    end if;
    if new.status = 'live' and not public.can_publish(new.faculty, new.category, new.department, new.year) then
      new.status := 'hidden';
    end if;
  end if;
  if new.uploaded_by is null then new.uploaded_by := auth.uid(); end if;
  return new;
end $$;

drop trigger if exists files_insert_guard on public.files;
create trigger files_insert_guard before insert on public.files
  for each row execute function public.files_insert_guard();

create or replace function public.file_insert(p_payload jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_id bigint;
  v_status text := coalesce(nullif(p_payload->>'status',''), 'live');
  v_faculty text := nullif(p_payload->>'faculty','');
  v_category text := coalesce(nullif(p_payload->>'category',''), 'basic');
  v_department text := nullif(p_payload->>'department','');
  v_year smallint := nullif(p_payload->>'year','')::smallint;
begin
  if not (public.is_super() or public.can_manage_cat(v_faculty, v_category, v_department, v_year)) then
    raise exception 'ليس لديك صلاحية على هذا النطاق.' using errcode = '42501';
  end if;
  if v_status = 'live' and not public.can_publish(v_faculty, v_category, v_department, v_year) then
    v_status := 'hidden';
  end if;
  insert into public.files(faculty, category, department, year, course_code, title, kind, ext, b2_key, size_bytes, status, sort_order, uploaded_by)
  values (v_faculty, v_category, v_department, v_year,
          nullif(p_payload->>'course_code',''), nullif(p_payload->>'title',''), nullif(p_payload->>'kind',''),
          nullif(p_payload->>'ext',''), nullif(p_payload->>'b2_key',''), nullif(p_payload->>'size_bytes','')::bigint,
          v_status, coalesce(nullif(p_payload->>'sort_order','')::int, 1), auth.uid())
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', v_status);
end $$;
revoke all on function public.file_insert(jsonb) from public, anon;
grant execute on function public.file_insert(jsonb) to authenticated;

commit;
