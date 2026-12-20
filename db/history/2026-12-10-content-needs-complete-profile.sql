-- The data gate reaches the four content tables that had no completeness condition:
-- the scientific dictionary, the virtual-lab simulations, the research resources and
-- the element names. Reading them now needs an account whose faculty, department and
-- year are filled in, the same rule the eight tables in
-- 2026-12-10-is-active-user-complete.sql already follow (is_active_user()).
-- Admins and supervisors stay exempt through is_active_user() itself.
-- Rollback: db/2026-12-10-content-needs-complete-profile-ROLLBACK.sql

begin;

drop policy if exists dict_read_live on public.site_dict;
create policy dict_read_live on public.site_dict for select to authenticated
  using (status = 'live' and public.is_active_user());

drop policy if exists eln_read_live on public.el_names;
create policy eln_read_live on public.el_names for select to authenticated
  using (status = 'live' and public.is_active_user());

drop policy if exists lab_read_live on public.lab_sims;
create policy lab_read_live on public.lab_sims for select to authenticated
  using (status = 'live' and public.is_active_user());

drop policy if exists res_read_live on public.research_resources;
create policy res_read_live on public.research_resources for select to authenticated
  using (status = 'live' and public.is_active_user());

commit;
