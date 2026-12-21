-- رجوع: إلغاء قراءة الزائر على إعدادات البرامج (جدول program_settings)
drop policy if exists program_settings_read_guest on public.program_settings;
revoke select on public.program_settings from anon;
