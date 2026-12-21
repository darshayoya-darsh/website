-- بند ٩: أرقام «نظرة عامة» تتحسب في القاعدة مش في المتصفح.
-- قبل كده كانت بتتحسب من أول ٣٠٠ ملف اللي الواجهة بتحملهم، فكانت بتطلع ناقصة لو الملفات أكتر.
-- نفس منطق canManage اللي في الواجهة بالحرف (can_manage في القاعدة)، ومفيش صلاحية جديدة.
begin;
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_super bool := public.is_super(); v_email text := public.my_email(); j jsonb;
begin
  if not v_super and not exists (select 1 from public.admin_grants g where g.email = v_email) then
    raise exception 'forbidden' using errcode='42501';
  end if;

  select jsonb_build_object(
    'files_scope', (
      select count(*) from public.files f
       where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))),
    'files_week', (
      select count(*) from public.files f
       where f.deleted_at is null and f.created_at > now() - interval '7 days'
         and (v_super or public.can_manage(f.faculty, f.department, f.year))),
    'team', case
      when v_super then (select count(*) from public.admin_grants)
      else (select count(*) from public.admin_grants g
             where g.scope <> 'faculty'
               and exists (select 1 from public.admin_grants me where me.email = v_email and me.faculty = g.faculty))
    end,
    'pending', (select count(*) from public.admin_requests r where r.status = 'pending'),
    'by_kind', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
        from (select f.kind as k, count(*) as n from public.files f
               where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))
               group by 1) t),
    'by_faculty', (
      select coalesce(jsonb_agg(jsonb_build_object('faculty', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
        from (select f.faculty as k, count(*) as n from public.files f
               where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))
               group by 1) t)
  ) into j;
  return j;
end $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
commit;

-- ROLLBACK: drop function if exists public.admin_overview();
