-- Academic details lock for public.profiles.
--
-- Problem: the change-request path shipped in the UI on 2026-12-09 (17:11 Cairo) is UI-only.
-- The RLS policy profiles_update_own lets a student update their own row, and the only
-- BEFORE UPDATE guard (profiles_guard_status_role) covers status and role. A student calling
-- the API directly can still change faculty, department, year and track.
--
-- Rule added here:
--   * the first assignment at sign-up still works (the row is empty and the caller owns it);
--   * after that, only an admin (is_super(), i.e. the admin panel with AAL2) or a trusted
--     server role can change them;
--   * the supervisor approval path keeps working, because profile_change_decide() is
--     SECURITY DEFINER owned by postgres, so inside it current_user is postgres.
--
-- current_user is the discriminator on purpose: PostgREST runs an API call as role
-- "authenticated", while the same UPDATE inside profile_change_decide() runs as "postgres".
-- The JWT claims are NOT used for the bypass because they stay the caller's claims inside a
-- SECURITY DEFINER function.
--
-- Public API of the trigger function: none. Nothing is granted to anon or authenticated.

begin;

create or replace function public.profiles_guard_academic() returns trigger
language plpgsql
set search_path to 'public'
as $$
declare
  v_role text := current_user;
begin
  if (old.faculty, old.department, old.year, old.track, old.id)
     is not distinct from (new.faculty, new.department, new.year, new.track, new.id) then
    return new;
  end if;

  -- trusted server-side roles (psql, service key, auth admin) and the SECURITY DEFINER
  -- approval function all run as one of these
  if v_role in ('postgres', 'service_role', 'supabase_admin', 'supabase_auth_admin') then
    return new;
  end if;

  -- the admin panel, with a verified second factor
  if public.is_super() then
    return new;
  end if;

  -- the first assignment at sign-up: the row is still empty and the caller owns it
  if auth.uid() = new.id
     and old.faculty is null and old.department is null
     and old.year is null and old.track is null then
    return new;
  end if;

  raise exception 'academic details can only be changed through a change request'
    using errcode = '42501';
end $$;

drop trigger if exists profiles_guard_academic_t on public.profiles;
create trigger profiles_guard_academic_t
  before update on public.profiles
  for each row execute function public.profiles_guard_academic();

commit;
