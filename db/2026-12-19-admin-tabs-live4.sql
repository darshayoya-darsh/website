begin;
create or replace function public.has_tab(p_tab text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and p_tab = any(g.tabs))
  end
$$;
create or replace function public.has_any_tab(p_tabs text[]) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs && p_tabs)
  end
$$;
commit;
