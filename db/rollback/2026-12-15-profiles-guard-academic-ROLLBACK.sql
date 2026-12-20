begin;
drop trigger if exists profiles_guard_academic_t on public.profiles;
drop function if exists public.profiles_guard_academic();
commit;
