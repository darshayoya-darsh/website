-- Close the hole found on 2026-12-08: profiles_update_own has no column restriction,
-- so a signed-in student could PATCH their own row and set status back to 'active'
-- (or change role). This trigger refuses those two columns only; every other column
-- of the student's own profile stays editable exactly as before.
-- Service role, the SQL editor (postgres) and a real super admin are not blocked.
-- Rollback: db/2026-12-08-profiles-guard-ROLLBACK.sql
begin;

create or replace function public.profiles_guard_status_role()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_claims text := nullif(current_setting('request.jwt.claims', true), '');
  v_role   text;
begin
  -- Who is asking? A JWT claim when the call comes through PostgREST, otherwise the
  -- database role (SQL editor, migrations).
  if v_claims is not null then
    begin
      v_role := (v_claims::json ->> 'role');
    exception when others then
      v_role := null;
    end;
  end if;
  v_role := coalesce(v_role, current_user);

  -- Never stand in the way of the platform itself.
  if v_role in ('service_role', 'postgres', 'supabase_admin', 'supabase_auth_admin') then
    return new;
  end if;

  -- A real super admin (aal2 + a TOTP entry in the last hour) may still change them.
  if public.is_super() then
    return new;
  end if;

  if new.status is distinct from old.status then
    raise exception 'you are not allowed to change the status of an account' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    raise exception 'you are not allowed to change the role of an account' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_status_role_t on public.profiles;
create trigger profiles_guard_status_role_t
  before update on public.profiles
  for each row
  execute function public.profiles_guard_status_role();

commit;
