-- Rollback for db/2026-12-08-sec-perms-2.sql
-- Restores exactly the state captured before the migration ran:
--   * authenticated had column-level UPDATE on these seven columns only
--     (no table-level UPDATE, anon had none);
--   * public.log_login() existed, security definer, executable by authenticated
--     and not by anon.

begin;

grant update (full_name, faculty, department, year, track, lang, avatar_path)
    on table public.profiles to authenticated;

create or replace function public.log_login() returns void language plpgsql security definer set search_path to 'public' as $function$ declare v_role text; v_email text; v_grants int; v_has_factor boolean; begin if auth.uid() is null then return; end if; select p.role, p.email into v_role, v_email from public.profiles p where p.id = auth.uid(); if v_role is null then return; end if; -- A verified authenticator means the password step alone is not a sign-in. select exists ( select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.factor_type = 'totp' and f.status = 'verified' ) into v_has_factor; if v_has_factor and coalesce(auth.jwt()->>'aal', '') <> 'aal2' then return; end if; select count(*) into v_grants from public.admin_grants g where g.email = v_email; -- students with no admin grant are not logged; everyone with an admin role or a grant is. if v_role = 'student' and v_grants = 0 then return; end if; insert into public.admin_audit(actor, actor_email, action, target, detail) values (auth.uid(), v_email, 'sign_in', 'admin panel', jsonb_build_object('role', v_role, 'grants', v_grants)); end $function$;

revoke all on function public.log_login() from public;
grant execute on function public.log_login() to authenticated;

commit;
