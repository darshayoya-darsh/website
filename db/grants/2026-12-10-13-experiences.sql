-- قراءة الزائر والمسجل على التجارب المنشورة (جدول experiences)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.experiences to anon, authenticated;

drop policy if exists experiences_read_guest on public.experiences;
create policy experiences_read_guest on public.experiences
  for select to anon
  using (status = 'published');
