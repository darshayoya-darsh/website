-- Guests (not signed in) may read only the contact details and the footer copyright line
-- from site_content. Everything else stays signed-in only. No other table is opened.
begin;

grant select (key, value) on public.site_content to anon;

drop policy if exists content_read_guest on public.site_content;
create policy content_read_guest on public.site_content for select to anon
  using (key like 'contact.%' or key = 'footer.rights');

commit;
