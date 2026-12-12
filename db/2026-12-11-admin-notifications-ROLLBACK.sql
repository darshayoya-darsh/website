-- رجوع إشعارات لوحة الإشراف (١١ ديسمبر ٢٠٢٦)
-- بيمسح الدوال والجدول اللي اتضافوا في 2026-12-11-admin-notifications.sql.
-- مفيش أي جدول أو صلاحية قديمة بتتغير، فالرجوع آمن.
begin;
drop function if exists public.admin_notif_mark_all_read();
drop function if exists public.admin_notif_mark_read(text[]);
drop function if exists public.admin_notif_state();
drop function if exists public.admin_notif_feed(int);
drop function if exists public.admin_notif_items();
drop function if exists public.admin_notif_is_admin();
drop table if exists public.admin_notif_reads;
commit;
