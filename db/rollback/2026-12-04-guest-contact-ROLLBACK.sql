-- Rollback for 2026-12-04-guest-contact.sql
begin;
drop policy if exists content_read_guest on public.site_content;
revoke select (key, value) on public.site_content from anon;
commit;
