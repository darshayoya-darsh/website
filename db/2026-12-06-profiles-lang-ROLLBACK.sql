-- Rollback for 2026-12-06-profiles-lang.sql
alter table public.profiles drop constraint if exists profiles_lang_check;
alter table public.profiles drop column if exists lang;
