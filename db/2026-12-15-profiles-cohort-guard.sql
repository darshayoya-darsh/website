-- A student must not be able to move himself to another faculty/department/year
-- (Mustafa's decision of 2026-12-09: only the super admin or the faculty supervisor
-- changes them; the student asks through a change request).
-- First fill stays allowed (the sign-up flow sets them once), and an existing value
-- can only be changed by is_super() or the faculty supervisor of that faculty.
-- Rollback: db/2026-12-15-profiles-cohort-guard-ROLLBACK.sql
begin;

create or replace function public.profiles_guard_status_role()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_claims text := nullif(current_setting('request.jwt.claims', true), '');
  v_role   text;
begin
  if v_claims is not null then
    begin
      v_role := (v_claims::json ->> 'role');
    exception when others then
      v_role := null;
    end;
  end if;
  v_role := coalesce(v_role, current_user);

  if v_role in ('service_role', 'postgres', 'supabase_admin', 'supabase_auth_admin') then
    return new;
  end if;

  if public.is_super() then
    return new;
  end if;

  if new.status is distinct from old.status then
    raise exception 'you are not allowed to change the status of an account' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    raise exception 'you are not allowed to change the role of an account' using errcode = '42501';
  end if;

  /* الكلية/القسم/السنة: أول تعبئة مسموحة، وأي تغيير بعد كده لمشرف الكلية أو السوبر أدمن بس. */
  if coalesce(old.faculty, '') <> ''
     and new.faculty is distinct from old.faculty
     and not (public.is_faculty_admin(old.faculty) or public.is_faculty_admin(coalesce(new.faculty, old.faculty))) then
    raise exception 'you are not allowed to change the faculty of an account' using errcode = '42501';
  end if;

  if coalesce(old.department, '') <> ''
     and new.department is distinct from old.department
     and not public.is_faculty_admin(coalesce(old.faculty, new.faculty)) then
    raise exception 'you are not allowed to change the department of an account' using errcode = '42501';
  end if;

  if old.year is not null
     and new.year is distinct from old.year
     and not public.is_faculty_admin(coalesce(old.faculty, new.faculty)) then
    raise exception 'you are not allowed to change the year of an account' using errcode = '42501';
  end if;

  return new;
end;
$$;

commit;
