-- قراءة الزائر والمسجل على مفاتيح تشغيل الموقع (جدول site_switches)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.site_switches to anon, authenticated;

drop policy if exists site_switches_read_guest on public.site_switches;
create policy site_switches_read_guest on public.site_switches
  for select to anon
  using (true);
