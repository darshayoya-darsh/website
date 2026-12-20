-- تراجع كامل عن طبقة الإشعارات (db/2026-12-04-notifications.sql)
-- يحذف الجداول والدوال والصلاحيات. الأحداث التلقائية تُزال أولًا بـ
-- 2026-12-04-notifications-events-ROLLBACK.sql.
begin;
drop function if exists notif_feed(integer);
drop function if exists notif_unread();
drop function if exists notif_mark_read(bigint[]);
drop function if exists notif_send(text, text, text, text, text, smallint);
drop function if exists notif_auto(text, text, text, text, text, text, text, smallint);
drop function if exists notif_matches(notifications);
drop function if exists notif_digest_ensure();
drop table if exists notification_reads cascade;
drop table if exists notifications cascade;
drop table if exists notify_settings cascade;
commit;
