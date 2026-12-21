-- Back to the original four read policies: live rows for any signed-in account.
begin;

drop policy if exists dict_read_live on public.site_dict;
create policy dict_read_live on public.site_dict for select to authenticated
  using (status = 'live');

drop policy if exists eln_read_live on public.el_names;
create policy eln_read_live on public.el_names for select to authenticated
  using (status = 'live');

drop policy if exists lab_read_live on public.lab_sims;
create policy lab_read_live on public.lab_sims for select to authenticated
  using (status = 'live');

drop policy if exists res_read_live on public.research_resources;
create policy res_read_live on public.research_resources for select to authenticated
  using (status = 'live');

commit;
