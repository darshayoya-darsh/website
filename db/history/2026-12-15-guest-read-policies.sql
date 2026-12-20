-- Guest read policies: what a visitor who is not signed in may read.
--
-- These thirteen policies exist in the database and had no migration in the repo, so a build
-- from the repo alone would make every public page ask for a sign-in: news, FAQ, scholarships,
-- opportunities, experiences, research resources, lab simulations, the dictionary, element
-- names, programme settings, site switches, resource categories and the contact/footer keys.
-- Definitions copied from the database (pg_policies), 2026-12-15. Nothing new.
--
-- A policy alone does not open a table: anon also needs the SELECT grant, and that is set per
-- table on purpose (news, for one, deliberately requires a signed-in student). This file only
-- restores the policies so the two databases agree.
-- Rollback: db/2026-12-15-guest-read-policies-ROLLBACK.sql
begin;

drop policy if exists content_read_guest on public.site_content;
create policy content_read_guest on public.site_content for select to anon
  using (key like 'contact.%' or key = 'footer.rights');

drop policy if exists program_settings_read_guest on public.program_settings;
create policy program_settings_read_guest on public.program_settings for select to anon using (true);

drop policy if exists site_switches_read_guest on public.site_switches;
create policy site_switches_read_guest on public.site_switches for select to anon using (true);

drop policy if exists resource_categories_read_guest on public.resource_categories;
create policy resource_categories_read_guest on public.resource_categories for select to anon using (true);

drop policy if exists experiences_read_guest on public.experiences;
create policy experiences_read_guest on public.experiences for select to anon using (status = 'published');

drop policy if exists scholarships_read_guest on public.scholarships;
create policy scholarships_read_guest on public.scholarships for select to anon using (pub = 'published');

drop policy if exists news_read_guest on public.news;
create policy news_read_guest on public.news for select to anon using (status = 'live');

drop policy if exists site_faq_read_guest on public.site_faq;
create policy site_faq_read_guest on public.site_faq for select to anon using (status = 'live');

drop policy if exists opportunities_read_guest on public.opportunities;
create policy opportunities_read_guest on public.opportunities for select to anon using (status = 'published');

drop policy if exists research_resources_read_guest on public.research_resources;
create policy research_resources_read_guest on public.research_resources for select to anon using (status = 'live');

drop policy if exists lab_sims_read_guest on public.lab_sims;
create policy lab_sims_read_guest on public.lab_sims for select to anon using (status = 'live');

drop policy if exists site_dict_read_guest on public.site_dict;
create policy site_dict_read_guest on public.site_dict for select to anon using (status = 'live');

drop policy if exists el_names_read_guest on public.el_names;
create policy el_names_read_guest on public.el_names for select to anon using (status = 'live');

commit;
