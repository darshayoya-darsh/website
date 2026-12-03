-- Rollback for 2026-12-04-editor-m1.sql
-- Drops everything M1 added. Published text, FAQ, switches, program settings and the change log go with it.
begin;
drop function if exists public.content_undo(bigint);
drop function if exists public.content_publish();
drop function if exists public.content_hist_trg();
drop function if exists public.content_touch();
drop table if exists public.content_history cascade;
drop table if exists public.program_settings cascade;
drop table if exists public.site_switches cascade;
drop table if exists public.site_faq cascade;
drop table if exists public.site_content_draft cascade;
drop table if exists public.site_content cascade;
commit;
