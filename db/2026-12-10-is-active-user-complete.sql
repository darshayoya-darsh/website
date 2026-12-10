-- The data gate, enforced in the database as well as in the interface.
-- A signed-in account that is active but still missing faculty, department or year
-- no longer reads published content (news, opportunities, experiences, scholarships,
-- academic courses, knowledge docs, resource categories, accepted suggestions).
-- Supervisors (an admin_grants row) and admins (role = 'admin') are exempt, and the
-- track stays optional, so nobody who runs the platform is locked out and no student
-- is stopped for not having picked a track.
-- Rollback: db/2026-12-10-is-active-user-complete-ROLLBACK.sql

begin;

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path to 'public'
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and (
        p.role = 'admin'
        or exists (select 1 from public.admin_grants g where lower(g.email) = lower(p.email))
        or (p.faculty is not null and p.department is not null and p.year is not null)
      )
  )
$$;

commit;
