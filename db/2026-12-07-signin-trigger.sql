-- Sign-in log written by the database itself.
-- A session row in auth.sessions carries the user, ip, user agent and aal, so the log
-- is filled with no code in the frontend. Every write is wrapped so that a failure in
-- the log can never block a sign-in: the exception is swallowed and the session stands.
-- Rollback: db/2026-12-07-signin-trigger-ROLLBACK.sql
begin;

create or replace function public.log_sign_in_session()
returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  v_role text;
  v_email text;
  v_grants int;
  v_has_factor boolean;
begin
  begin
    if NEW.user_id is null then return NEW; end if;
    select p.role, p.email into v_role, v_email from public.profiles p where p.id = NEW.user_id;
    if v_role is null then return NEW; end if;
    select count(*) into v_grants from public.admin_grants g where g.email = v_email;
    -- students with no admin grant are not logged; everyone with an admin role or a grant is.
    if v_role = 'student' and v_grants = 0 then return NEW; end if;
    -- an account with a verified authenticator is logged only once the second step is done.
    select exists (
      select 1 from auth.mfa_factors f
      where f.user_id = NEW.user_id and f.factor_type = 'totp' and f.status = 'verified'
    ) into v_has_factor;
    -- aal is the enum auth.aal_level: comparing it with '' raises at plan time and the
    -- exception handler below would swallow it, so the trigger would never log.
    if v_has_factor and NEW.aal is distinct from 'aal2' then return NEW; end if;
    insert into public.admin_audit(actor, actor_email, action, target, detail)
    values (NEW.user_id, v_email, 'sign_in', 'admin panel',
            jsonb_build_object('role', v_role, 'grants', v_grants, 'session', NEW.id,
                               'aal', NEW.aal, 'ip', NEW.ip, 'ua', NEW.user_agent));
  exception when others then
    null;  -- a failed log write must never block the sign-in
  end;
  return NEW;
end $$;

revoke all on function public.log_sign_in_session() from anon, authenticated, public;

drop trigger if exists log_sign_in_session on auth.sessions;
create trigger log_sign_in_session
  after insert on auth.sessions
  for each row execute function public.log_sign_in_session();

-- The authenticator step upgrades the existing session from aal1 to aal2 instead of
-- inserting a new row, so the upgrade is the moment that sign-in completes.
drop trigger if exists log_sign_in_aal2 on auth.sessions;
create trigger log_sign_in_aal2
  after update on auth.sessions
  for each row when (new.aal = 'aal2' and old.aal is distinct from 'aal2')
  execute function public.log_sign_in_session();

commit;
