-- Rollback for 2026-12-10-inbox-faculty-read.sql
begin;
drop policy if exists inbox_faculty_select on public.inbox_messages;
drop policy if exists inbox_faculty_update on public.inbox_messages;
drop function if exists public.inbox_faculty_of(uuid);
commit;
