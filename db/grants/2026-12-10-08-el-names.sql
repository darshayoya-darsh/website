-- قراءة الزائر والمسجل على أسماء العناصر (جدول el_names)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.el_names to anon, authenticated;

drop policy if exists el_names_read_guest on public.el_names;
create policy el_names_read_guest on public.el_names
  for select to anon
  using (status = 'live');
