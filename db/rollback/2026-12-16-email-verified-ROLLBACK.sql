-- Roll back 2026-12-16-email-verified.sql
drop function if exists public.email_verified();
drop function if exists public.email_verify_mark();
alter table public.profiles drop column if exists email_verified_at;
