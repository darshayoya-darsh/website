-- Sign-in log guard: an account that has a verified authenticator (TOTP) factor is
-- recorded only from a completed session (aal2). An admin without an authenticator
-- has no second step, so their aal1 session is complete and is still recorded.
-- Rollback: db/2026-12-07-login-log-aal2-ROLLBACK.sql
begin;

create or replace function public.log_login()
returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  v_role text;
  v_email text;
  v_grants int;
  v_has_factor boolean;
begin
  if auth.uid() is null then return; end if;
  select p.role, p.email into v_role, v_email from public.profiles p where p.id = auth.uid();
  if v_role is null then return; end if;
  -- A verified authenticator means the password step alone is not a sign-in.
  select exists (
    select 1 from auth.mfa_factors f
    where f.user_id = auth.uid() and f.factor_type = 'totp' and f.status = 'verified'
  ) into v_has_factor;
  if v_has_factor and coalesce(auth.jwt()->>'aal', '') <> 'aal2' then return; end if;
  select count(*) into v_grants from public.admin_grants g where g.email = v_email;
  -- students with no admin grant are not logged; everyone with an admin role or a grant is.
  if v_role = 'student' and v_grants = 0 then return; end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (auth.uid(), v_email, 'sign_in', 'admin panel',
          jsonb_build_object('role', v_role, 'grants', v_grants));
end $$;

revoke all on function public.log_login() from anon, public;
grant execute on function public.log_login() to authenticated;

commit;
