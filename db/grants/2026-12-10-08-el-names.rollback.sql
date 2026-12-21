-- رجوع: إلغاء قراءة الزائر على أسماء العناصر (جدول el_names)
drop policy if exists el_names_read_guest on public.el_names;
revoke select on public.el_names from anon;
