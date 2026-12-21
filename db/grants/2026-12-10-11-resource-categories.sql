-- قراءة الزائر والمسجل على تصنيفات الملفات (جدول resource_categories)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.resource_categories to anon, authenticated;

drop policy if exists resource_categories_read_guest on public.resource_categories;
create policy resource_categories_read_guest on public.resource_categories
  for select to anon
  using (true);
