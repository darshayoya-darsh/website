-- رجوع: إلغاء قراءة الزائر على الفرص (جدول opportunities)
drop policy if exists opportunities_read_guest on public.opportunities;
revoke select on public.opportunities from anon;
