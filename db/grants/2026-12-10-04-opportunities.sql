-- قراءة الزائر والمسجل على الفرص (جدول opportunities)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.opportunities to anon, authenticated;

drop policy if exists opportunities_read_guest on public.opportunities;
create policy opportunities_read_guest on public.opportunities
  for select to anon
  using (status = 'published');
