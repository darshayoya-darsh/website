-- قراءة الزائر والمسجل على مقررات الدراسة (جدول academic_courses)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.academic_courses to anon, authenticated;

drop policy if exists academic_courses_read_guest on public.academic_courses;
create policy academic_courses_read_guest on public.academic_courses
  for select to anon
  using (true);
