-- Academic details lock for public.profiles.
--
-- Why a trigger on top of the existing guards:
--   * profile_save() already refuses a changed faculty/department/year/track for a student,
--     but only when the stored value is not null, and it runs as SECURITY DEFINER;
--   * authenticated has no UPDATE grant on profiles, so a direct API update is already closed;
--   * this trigger is the backstop for every other path (a new function, a grant added later,
--     a definer function that forgets its own check). It keys on auth.uid(), not current_user,
--     because inside a SECURITY DEFINER function current_user is always the owner (postgres).
--
-- What it allows:
--   * any update that does not touch faculty/department/year/track (name, avatar, lang, status);
--   * calls with no end user (psql, service key, migrations, cron);
--   * the admin panel with a verified second factor (is_super) and the faculty supervisor;
--   * filling a field that was empty on the caller's own row (sign-up / complete your details).
-- What it refuses:
--   * changing any of those four that already had a value, from anyone but the two admin paths.
--
-- Public API of the trigger function: none. Nothing is granted to anon or authenticated.

begin;

create or replace function public.profiles_guard_academic() returns trigger
language plpgsql
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
begin
  if new.faculty    is not distinct from old.faculty
     and new.department is not distinct from old.department
     and new.year     is not distinct from old.year
     and new.track    is not distinct from old.track then
    return new;
  end if;

  if v_uid is null then
    return new;
  end if;

  if public.is_super() or public.is_faculty_admin(old.faculty) then
    return new;
  end if;

  if v_uid = new.id
     and (old.faculty    is null or new.faculty    is not distinct from old.faculty)
     and (old.department is null or new.department is not distinct from old.department)
     and (old.year       is null or new.year       is not distinct from old.year)
     and (old.track      is null or new.track      is not distinct from old.track) then
    return new;
  end if;

  raise exception 'academic details can only be changed through a change request'
    using errcode = '42501';
end $$;

drop trigger if exists profiles_guard_academic_t on public.profiles;
create trigger profiles_guard_academic_t
  before update on public.profiles
  for each row execute function public.profiles_guard_academic();

commit;
