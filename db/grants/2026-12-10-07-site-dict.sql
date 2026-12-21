-- قراءة الزائر والمسجل على القاموس العلمي (جدول site_dict)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.site_dict to anon, authenticated;

drop policy if exists site_dict_read_guest on public.site_dict;
create policy site_dict_read_guest on public.site_dict
  for select to anon
  using (status = 'live');
