-- Root admin (the one super admin, TOTP-verified) can remove an offensive nickname from the study race board.
-- Uses is_root(); regular admins and other grants are not involved or changed.
create or replace function public.study_is_moderator() returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_root()
$$;
create or replace function public.study_admin_remove(p_nick text) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  delete from public.study_board where lower(nickname) = lower(btrim(p_nick));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.study_is_moderator(), public.study_admin_remove(text) from public, anon;
grant execute on function public.study_is_moderator(), public.study_admin_remove(text) to authenticated;
