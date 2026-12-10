-- قراءة الزائر والمسجل على المنح الدراسية (جدول scholarships)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.scholarships to anon, authenticated;

drop policy if exists scholarships_read_guest on public.scholarships;
create policy scholarships_read_guest on public.scholarships
  for select to anon
  using (pub = 'published');
