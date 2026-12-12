-- قراءة الزائر والمسجل على مكتبة المصادر البحثية (جدول research_resources)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.research_resources to anon, authenticated;

drop policy if exists research_resources_read_guest on public.research_resources;
create policy research_resources_read_guest on public.research_resources
  for select to anon
  using (status = 'live');
