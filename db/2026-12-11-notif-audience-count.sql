-- بند ٣ (تأكيد بملخص أثر) + بند ٨: عدد المستلمين قبل إرسال إشعار.
-- دالة قراءة بس: بترجع عدد الحسابات اللي هتستقبل الإشعار بالنطاق المختار.
-- مفيش أي تغيير في الصلاحيات: السوبر أدمن بس اللي بيقدر ينادي عليها (زي notif_send نفسها).
begin;

create or replace function public.notif_audience_count(
  p_faculty text default null, p_department text default null, p_year smallint default null
) returns integer
language plpgsql stable security definer set search_path to 'public' as $$
declare n integer;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  select count(*) into n
  from public.profiles p
  where p.role = 'student'
    and (p_faculty is null or p.faculty = p_faculty)
    and (p_department is null or p.department = p_department)
    and (p_year is null or p.year = p_year);
  return coalesce(n, 0);
end $$;
revoke all on function public.notif_audience_count(text, text, smallint) from anon, public;
grant execute on function public.notif_audience_count(text, text, smallint) to authenticated;

commit;
