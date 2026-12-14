-- News is for signed-in students only (the platform has no guests since 2026-12-01).
-- Live still let the anon role read live news rows through the API; this closes it.
-- Paired with src/news.ts sending the session token, and /news redirecting a guest home.
-- Rollback: db/2026-12-15-news-signed-in-only-ROLLBACK.sql
begin;

drop policy if exists news_read_pub on public.news;
create policy news_read_pub on public.news for select to authenticated
  using (status = 'live' and public.is_active_user());

-- anon loses every privilege on news (the column grants from 2026-11-30 included).
revoke all on public.news from anon;

commit;
