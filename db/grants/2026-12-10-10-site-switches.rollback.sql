-- رجوع: إلغاء قراءة الزائر على مفاتيح تشغيل الموقع (جدول site_switches)
drop policy if exists site_switches_read_guest on public.site_switches;
revoke select on public.site_switches from anon;
