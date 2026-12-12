-- رجوع: إلغاء قراءة الزائر على التجارب المنشورة (جدول experiences)
drop policy if exists experiences_read_guest on public.experiences;
revoke select on public.experiences from anon;
