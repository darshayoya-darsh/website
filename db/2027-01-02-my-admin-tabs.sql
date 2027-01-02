/* تابات اللوحة المسموحة للحساب الحالي — نفس منطق has_tab بالحرف في مكان واحد،
   عشان الواجهة ما تكررش المنطق: null = كل التابات (الجذر أو جرانت بـtabs=null)،
   {} = مفيش تابات (حساب role=admin بلا صف جرانت — SEC-009)، غير كده = التابات المتعيّنة. */
create or replace function public.my_admin_tabs() returns text[]
language sql stable security definer
set search_path to 'public'
as $$
  select case
    when public.is_root() then null
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then '{}'::text[]
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then null
    else (select array_agg(distinct t) from public.admin_grants g, unnest(g.tabs) t where g.email = public.my_email())
  end
$$;
revoke all on function public.my_admin_tabs() from public;
grant execute on function public.my_admin_tabs() to authenticated, anon;
