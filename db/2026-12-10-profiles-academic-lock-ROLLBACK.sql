-- Rollback for 2026-12-10-profiles-academic-lock.sql
-- Removes the academic guard trigger and its function. No data is touched.
-- After this runs, a student can again change faculty, department, year and track directly
-- through the API, which is the behaviour before the lock.

begin;

drop trigger if exists profiles_guard_academic_t on public.profiles;
drop function if exists public.profiles_guard_academic();

commit;
