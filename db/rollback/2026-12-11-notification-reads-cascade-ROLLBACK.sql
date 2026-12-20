-- رجوع: فصل قراءات الإشعارات عن المستخدم
-- (بيرجّع السلوك القديم: الصفوف بتفضل بعد مسح المستخدم)

alter table public.notification_reads drop constraint if exists notification_reads_user_id_fkey;
