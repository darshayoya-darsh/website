-- قراءة الزائر والمسجل على الأخبار (جدول news)
-- السبب: الجدول عليه RLS وسياسات للمسجل بس، ومفيش GRANT للقراءة، فالصفحة كانت بتقع على النسخة المكتوبة في الكود.
grant select on public.news to anon, authenticated;

drop policy if exists news_read_guest on public.news;
create policy news_read_guest on public.news
  for select to anon
  using (status = 'live');
