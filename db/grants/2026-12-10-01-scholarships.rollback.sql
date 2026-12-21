-- رجوع: إلغاء قراءة الزائر على المنح الدراسية (جدول scholarships)
drop policy if exists scholarships_read_guest on public.scholarships;
revoke select on public.scholarships from anon;
