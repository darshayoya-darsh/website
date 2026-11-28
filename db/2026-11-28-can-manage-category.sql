-- can_manage ignored category: a track/cohort grant for a 'basic' department could
-- also manage a 'special' program with the same track id (and vice versa).
-- New category-aware functions; faculty-scope grants still cover both categories.
create or replace function public.can_manage_cat(p_faculty text, p_category text, p_track text, p_year smallint)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and g.category = coalesce(p_category,'basic'))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and g.category = coalesce(p_category,'basic')))
  )
$$;
create or replace function public.can_manage_full_cat(p_faculty text, p_category text, p_track text, p_year smallint)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and g.perms = 'full'
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and g.category = coalesce(p_category,'basic'))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and g.category = coalesce(p_category,'basic')))
  )
$$;
grant execute on function public.can_manage_cat(text,text,text,smallint) to authenticated;
grant execute on function public.can_manage_full_cat(text,text,text,smallint) to authenticated;

drop policy if exists files_select_scoped on public.files;
drop policy if exists files_update_scoped on public.files;
drop policy if exists files_write_scoped on public.files;
drop policy if exists files_delete_full on public.files;
create policy files_select_scoped on public.files for select using (public.can_manage_cat(faculty, category, department, year));
create policy files_update_scoped on public.files for update using (public.can_manage_cat(faculty, category, department, year)) with check (public.can_manage_cat(faculty, category, department, year));
create policy files_write_scoped on public.files for insert with check (public.can_manage_cat(faculty, category, department, year));
create policy files_delete_full on public.files for delete using (public.can_manage_full_cat(faculty, category, department, year));
