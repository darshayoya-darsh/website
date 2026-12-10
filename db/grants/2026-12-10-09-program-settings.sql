-- قراءة الزائر والمسجل على إعدادات البرامج (جدول program_settings)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.program_settings to anon, authenticated;

drop policy if exists program_settings_read_guest on public.program_settings;
create policy program_settings_read_guest on public.program_settings
  for select to anon
  using (true);
