-- رجوع 2026-12-16-session-activity.sql
drop function if exists public.session_touch(uuid, uuid, integer, integer);
drop table if exists public.session_activity;
