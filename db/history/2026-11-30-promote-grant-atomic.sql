-- Atomic admin promotion (defect 5): add the higher-level grant and remove the old one in ONE transaction.
-- Super admin only (same gate as the direct grant writes). cohort -> dept(track) -> faculty.
begin;
create or replace function public.promote_grant(p_grant_id bigint) returns void
language plpgsql security definer set search_path to 'public' as $$
declare g public.admin_grants; ns text; nt text;
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط'; end if;
  select * into g from public.admin_grants where id = p_grant_id for update;
  if g.id is null then raise exception 'الصلاحية غير موجودة'; end if;
  if g.scope = 'cohort' then ns := 'track'; nt := g.track;
  elsif g.scope = 'track' then ns := 'faculty'; nt := null;
  else raise exception 'لا توجد ترقية أعلى من هذا المستوى بهذه الطريقة'; end if;
  if not exists (select 1 from public.admin_grants x where lower(x.email) = lower(g.email) and x.scope = ns and x.faculty = g.faculty
                 and x.category = g.category and x.track is not distinct from nt and x.year is null) then
    insert into public.admin_grants(email, scope, faculty, category, track, year, perms, created_by)
    values (g.email, ns, g.faculty, g.category, nt, null, 'full', auth.uid());
  end if;
  delete from public.admin_grants where id = g.id;
end $$;
revoke all on function public.promote_grant(bigint) from public, anon;
grant execute on function public.promote_grant(bigint) to authenticated;
commit;
