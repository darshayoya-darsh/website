-- The database-level backstop for the academic fields (live-only until now).
--
-- profile_save() already refuses a faculty/department/year/track change, but that is one
-- function. This trigger guards the table itself: whatever writes to profiles, an academic
-- field can only change for a super admin, a faculty admin of the old faculty, or the student
-- filling a field that was empty. Definition read from the live database (2026-12-15).
-- Rollback: db/2026-12-15-profiles-guard-academic-ROLLBACK.sql
begin;

create or replace function public.profiles_guard_academic()
returns trigger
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
create trigger profiles_guard_academic_t before update on public.profiles
  for each row execute function public.profiles_guard_academic();

commit;
