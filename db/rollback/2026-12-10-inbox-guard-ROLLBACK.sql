-- Rollback for 2026-12-10-inbox-guard.sql
-- Restores public.inbox_messages to its state before the guard: no trigger, no hp column.
begin;
drop trigger if exists inbox_guard_t on public.inbox_messages;
drop function if exists public.inbox_guard();
alter table public.inbox_messages drop column if exists hp;
commit;
