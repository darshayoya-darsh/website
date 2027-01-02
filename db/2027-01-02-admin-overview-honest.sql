/* بند ٣ و٤: الأرقام في النظرة العامة كانت من مصدر مختلف عن القوايم، فبتتناقض:
   - files_scope كان بيعدّ بمعيار can_manage بس، بينما القايمة بتقرأ /files تحت RLS
     اللي بيشترط كمان has_any_tab(files,upload,batch) أو status='live' مع my_scope.
     فكان الرقم يقول ٣ والقايمة تطلع ٠. بقى بيعدّ بنفس شرطي القراءة بالحرف.
   - team كان بيعدّ صفوف admin_grants (بما فيها إيميلات بلا حساب) بينما تاب الحسابات
     بيعدّ profiles. بقى بيعدّ الحسابات الحقيقية role='admin'. */
create or replace function public.admin_overview() returns jsonb
language plpgsql security definer
set search_path to 'public'
as $$
declare v_super bool := public.is_super(); v_email text := public.my_email(); j jsonb;
begin
  if not v_super and not exists (select 1 from public.admin_grants g where g.email = v_email) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select jsonb_build_object(
    'files_scope', (select count(*) from public.files f where f.deleted_at is null and (
        (f.status = 'live' and public.my_scope(f.faculty, f.department, f.year))
        or (public.can_manage_cat(f.faculty, f.category, f.department, f.year)
            and public.has_any_tab(array['files','upload','batch'])))),
    'files_week', (select count(*) from public.files f where f.deleted_at is null and f.created_at > now() - interval '7 days' and (
        (f.status = 'live' and public.my_scope(f.faculty, f.department, f.year))
        or (public.can_manage_cat(f.faculty, f.category, f.department, f.year)
            and public.has_any_tab(array['files','upload','batch'])))),
    'team', (select count(*) from public.profiles p where p.role = 'admin'),
    'pending', (select count(*) from public.admin_requests r where r.status = 'pending'),
    'by_kind', (select coalesce(jsonb_agg(jsonb_build_object('kind', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb) from (
        select f.kind as k, count(*) as n from public.files f where f.deleted_at is null and (
          (f.status = 'live' and public.my_scope(f.faculty, f.department, f.year))
          or (public.can_manage_cat(f.faculty, f.category, f.department, f.year)
              and public.has_any_tab(array['files','upload','batch']))) group by 1) t),
    'by_faculty', (select coalesce(jsonb_agg(jsonb_build_object('faculty', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb) from (
        select f.faculty as k, count(*) as n from public.files f where f.deleted_at is null and (
          (f.status = 'live' and public.my_scope(f.faculty, f.department, f.year))
          or (public.can_manage_cat(f.faculty, f.category, f.department, f.year)
              and public.has_any_tab(array['files','upload','batch']))) group by 1) t)
  ) into j;
  return j;
end $$;
