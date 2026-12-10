-- رجوع: إلغاء قراءة الزائر على مقررات الدراسة (جدول academic_courses)
drop policy if exists academic_courses_read_guest on public.academic_courses;
revoke select on public.academic_courses from anon, authenticated;
