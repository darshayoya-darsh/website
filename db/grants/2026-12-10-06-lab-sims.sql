-- قراءة الزائر والمسجل على التجارب الافتراضية (جدول lab_sims)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.lab_sims to anon, authenticated;

drop policy if exists lab_sims_read_guest on public.lab_sims;
create policy lab_sims_read_guest on public.lab_sims
  for select to anon
  using (status = 'live');
