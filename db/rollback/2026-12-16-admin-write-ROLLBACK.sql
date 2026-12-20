-- رجوع بند ١ (تكملة): مسح باب الكتابة admin_write.
-- بعد الرجوع ده لازم كود الموقع يرجع معاه (اللوحة هتنده على دالة مش موجودة).
-- الترتيب: ارجع كود الموقع الأول، وبعدين نفّذ الملف ده.

begin;

revoke all on function public.admin_write(text, jsonb) from authenticated;
drop function if exists public.admin_write(text, jsonb);

commit;
