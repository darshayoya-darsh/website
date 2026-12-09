-- Grant guard: nobody may change their own grant, and nobody may grant a level
-- above their own. Enforced in the database for every write path, including the
-- security-definer RPCs (promote_grant, the approval of an admin request), because
-- auth.uid() inside those functions is still the caller.
--
-- Not executed. Needs Mustafa's approval. Rollback: db/2026-12-07-grant-guard-ROLLBACK.sql
--
-- What this does NOT touch: who can see what, who can do what, the existing
-- grants_write_super_only policy, or any admin type's permissions. It only refuses
-- two specific writes.

begin;

create or replace function public.admin_grants_guard()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $f$
declare
  v_actor uuid := auth.uid();
  v_me    text := public.my_email();
  v_row   public.admin_grants;
begin
  -- Writes made outside an authenticated session (SQL editor, service role) are
  -- already fully privileged and are not the hole this guard closes.
  if v_actor is null then
    return coalesce(new, old);
  end if;

  v_row := case when tg_op = 'DELETE' then old else new end;

  -- Rule 1: nobody changes their own grant: not adding, not editing, not removing.
  if v_me is not null and lower(v_row.email) = lower(v_me) then
    raise exception 'مش مسموح تغيّر صلاحيتك بنفسك' using errcode = '42501';
  end if;

  -- Rule 2: the granted level may not exceed the actor's own level.
  if tg_op in ('INSERT', 'UPDATE') then
    if not public.is_super() then
      if new.scope = 'faculty' then
        raise exception 'منح مستوى كلية للسوبر أدمن فقط' using errcode = '42501';
      elsif new.scope = 'track' then
        if not public.is_faculty_admin(new.faculty) then
          raise exception 'مش مسموح تمنح مستوى قسم فوق مستواك' using errcode = '42501';
        end if;
      elsif new.scope = 'cohort' then
        if not (public.is_faculty_admin(new.faculty)
                or public.is_track_admin(new.faculty, new.category, new.track)) then
          raise exception 'مش مسموح تمنح مستوى دفعة فوق مستواك' using errcode = '42501';
        end if;
      else
        raise exception 'نطاق غير معروف: %', new.scope using errcode = '22023';
      end if;
    end if;
  end if;

  return coalesce(new, old);
end $f$;

revoke all on function public.admin_grants_guard() from public, anon, authenticated;

drop trigger if exists admin_grants_guard_t on public.admin_grants;
create trigger admin_grants_guard_t
  before insert or update or delete on public.admin_grants
  for each row execute function public.admin_grants_guard();

commit;
