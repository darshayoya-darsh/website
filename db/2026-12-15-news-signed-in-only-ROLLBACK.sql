begin;
drop policy if exists news_read_pub on public.news;
create policy news_read_pub on public.news for select to anon, authenticated using (status = 'live');
grant select (id, created_at, updated_at, news_date, chip, title, body, points, image_key, image_alt, source_label, source_href, status) on public.news to anon, authenticated;
commit;
