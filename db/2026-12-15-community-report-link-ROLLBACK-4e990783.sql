-- Rollback of 2026-12-15-community-report-link.sql
begin;
drop function if exists public.community_report_link(bigint, text);
drop table if exists public.community_group_reports;
commit;
