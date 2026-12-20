-- Faculty admins read the "contact us" messages sent by students of their own faculty.
-- The super admin keeps seeing every message (policy inbox_super_select stays as it is).
-- Rollback: db/2026-12-10-inbox-faculty-read-ROLLBACK.sql
--
-- Nothing here lets one faculty's admin read another faculty's messages: the row's
-- faculty comes from the sender's own profile, and is_faculty_admin() is asked about
-- that same faculty, never about a value the caller supplies.

begin;

create or replace function public.inbox_faculty_of(p_user uuid) returns text
language sql stable security definer set search_path to 'public'
as $$
  select p.faculty from public.profiles p where p.id = p_user
$$;

drop policy if exists inbox_faculty_select on public.inbox_messages;
create policy inbox_faculty_select on public.inbox_messages
  for select to authenticated
  using (
    public.inbox_faculty_of(user_id) is not null
    and public.is_faculty_admin(public.inbox_faculty_of(user_id))
  );

drop policy if exists inbox_faculty_update on public.inbox_messages;
create policy inbox_faculty_update on public.inbox_messages
  for update to authenticated
  using (
    public.inbox_faculty_of(user_id) is not null
    and public.is_faculty_admin(public.inbox_faculty_of(user_id))
  )
  with check (
    public.inbox_faculty_of(user_id) is not null
    and public.is_faculty_admin(public.inbox_faculty_of(user_id))
  );

commit;
