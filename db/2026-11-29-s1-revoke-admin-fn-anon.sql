-- S1: admin helper functions are not callable by anon. authenticated keeps execute (RLS needs it).
begin;
revoke execute on function public.can_manage(text,text,smallint), public.can_manage_cat(text,text,text,smallint),
  public.can_manage_full(text,text,smallint), public.can_manage_full_cat(text,text,text,smallint),
  public.is_faculty_admin(text), public.is_super(), public.my_email() from anon, public;
grant execute on function public.can_manage(text,text,smallint), public.can_manage_cat(text,text,text,smallint),
  public.can_manage_full(text,text,smallint), public.can_manage_full_cat(text,text,text,smallint),
  public.is_faculty_admin(text), public.is_super(), public.my_email() to authenticated, service_role;
commit;
