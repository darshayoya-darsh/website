-- Back to the original definition: active status only, no completeness check.
begin;

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path to 'public'
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
$$;

commit;
