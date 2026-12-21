-- قراءة الزائر والمسجل على الأسئلة الشائعة (جدول site_faq)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.site_faq to anon, authenticated;

drop policy if exists site_faq_read_guest on public.site_faq;
create policy site_faq_read_guest on public.site_faq
  for select to anon
  using (status = 'live');
