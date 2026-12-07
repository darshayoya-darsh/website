-- Admin sign-in log. Super admin only, read-only.
-- Storage: the existing append-only public.admin_audit table (action = 'sign_in'),
-- whose SELECT policy is already super-admin only. No new table, no policy change,
-- no change to any admin type's permissions.
begin;

create or replace function public.log_login()
returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  v_role text;
  v_email text;
  v_grants int;
begin
  if auth.uid() is null then return; end if;
  select p.role, p.email into v_role, v_email from public.profiles p where p.id = auth.uid();
  if v_role is null then return; end if;
  select count(*) into v_grants from public.admin_grants g where g.email = v_email;
  -- students with no admin grant are not logged; everyone with an admin role or a grant is.
  if v_role = 'student' and v_grants = 0 then return; end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (auth.uid(), v_email, 'sign_in', 'admin panel',
          jsonb_build_object('role', v_role, 'grants', v_grants));
end $$;

revoke all on function public.log_login() from anon, public;
grant execute on function public.log_login() to authenticated;

create index if not exists admin_audit_signin_idx on public.admin_audit(ts desc) where action = 'sign_in';

commit;
