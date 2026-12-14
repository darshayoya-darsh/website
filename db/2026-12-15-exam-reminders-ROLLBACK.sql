begin;
drop function if exists public.notif_exam_ensure();
drop table if exists public.notif_exam_settings;
-- notif_feed / notif_unread keep the call; re-apply the previous versions from
-- db/0000-base-schema.sql if this has to be fully undone.
commit;
