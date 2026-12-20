/* رجوع باتش سجل الإشعارات: نشيل التريجر والدالة الجديدة، والدالة القديمة ماتلمستش أصلاً. */
drop trigger if exists audit_notifications_auto on public.notifications;
drop function if exists public.notif_audit_auto();
