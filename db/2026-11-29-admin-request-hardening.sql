-- Hardening of the admin approval flow. Existing grants and policies are untouched.
-- 1) Requests are validated when created (shape, duplicates).
-- 2) A request is re-checked at approval time: if the requester no longer has the
--    authority it needs, the request is rejected instead of applied.
begin;

create or replace function public.requester_may(p_requester uuid, p_scope text, p_faculty text, p_category text, p_track text, p_grant_scope text default null)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.profiles p join public.admin_grants g on lower(g.email) = lower(p.email)
    where p.id = p_requester and g.faculty = p_faculty and g.perms = 'full'
      and ( g.scope = 'faculty'
         or (g.scope = 'track' and p_scope = 'cohort' and g.category = coalesce(p_category,'basic') and g.track = p_track) )
  )
$$;
revoke execute on function public.requester_may(uuid,text,text,text,text,text) from anon, authenticated, public;

create or replace function public.request_grant_add(
  p_email text, p_scope text, p_faculty text, p_category text,
  p_track text, p_year smallint, p_perms text)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare rid bigint; em text := lower(trim(p_email));
begin
  if p_scope = 'faculty' then
    raise exception 'إضافة مشرف على مستوى الكلية من اختصاص السوبر أدمن فقط';
  end if;
  if public.is_faculty_admin(p_faculty) then
    null;
  elsif p_scope = 'cohort' and public.is_track_admin(p_faculty, p_category, p_track) then
    null;
  else
    raise exception 'ليست لديك صلاحية على هذا النطاق';
  end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'البريد غير صالح'; end if;
  if p_track is null or (p_scope = 'cohort' and p_year is null) or (p_scope = 'track' and p_year is not null) then
    raise exception 'بيانات النطاق ناقصة أو غير صحيحة';
  end if;
  if exists (select 1 from public.admin_grants g where lower(g.email)=em and g.scope=p_scope and g.faculty=p_faculty
             and g.category=coalesce(p_category,'basic') and g.track is not distinct from p_track and g.year is not distinct from p_year) then
    raise exception 'هذا المشرف موجود بالفعل في هذا النطاق';
  end if;
  if exists (select 1 from public.admin_requests r where r.status='pending' and r.action='add' and r.target_email=em and r.scope=p_scope
             and r.faculty=p_faculty and r.category=coalesce(p_category,'basic') and r.track is not distinct from p_track and r.year is not distinct from p_year) then
    raise exception 'يوجد طلب معلّق لنفس الإضافة';
  end if;
  insert into public.admin_requests(action,target_email,scope,faculty,category,track,year,perms,requested_by)
  values ('add', em, p_scope, p_faculty, coalesce(p_category,'basic'), p_track, p_year, p_perms, auth.uid())
  returning id into rid;
  return rid;
end $$;

create or replace function public.request_grant_remove(p_grant_id bigint)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare g public.admin_grants; rid bigint;
begin
  select * into g from public.admin_grants where id = p_grant_id;
  if g.id is null then raise exception 'المشرف غير موجود'; end if;
  if g.scope = 'faculty' then
    raise exception 'إزالة مشرف كلية من اختصاص السوبر أدمن فقط';
  end if;
  if public.is_faculty_admin(g.faculty) then
    null;
  elsif g.scope = 'cohort' and public.is_track_admin(g.faculty, g.category, g.track) then
    null;
  else
    raise exception 'ليست لديك صلاحية على هذا المشرف';
  end if;
  if exists (select 1 from public.admin_requests r where r.status='pending' and r.action='remove' and r.grant_id = g.id) then
    raise exception 'يوجد طلب إزالة معلّق لهذا المشرف';
  end if;
  insert into public.admin_requests(action,target_email,scope,faculty,category,track,year,perms,grant_id,requested_by)
  values ('remove', g.email, g.scope, g.faculty, g.category, g.track, g.year, g.perms, g.id, auth.uid())
  returning id into rid;
  return rid;
end $$;

create or replace function public.approve_request(p_id bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
declare r public.admin_requests; g public.admin_grants;
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط'; end if;
  select * into r from public.admin_requests where id = p_id and status = 'pending' for update;
  if r.id is null then raise exception 'الطلب غير موجود أو تم البت فيه'; end if;
  if r.action = 'add' then
    if not public.requester_may(r.requested_by, r.scope, r.faculty, r.category, r.track) then
      update public.admin_requests set status='rejected', decided_by=auth.uid(), decided_at=now(), note='رُفض تلقائيا: صاحب الطلب لم يعد مشرفا على هذا النطاق' where id = p_id;
      return;
    end if;
    if not exists (select 1 from public.admin_grants x where lower(x.email)=r.target_email and x.scope=r.scope and x.faculty=r.faculty
                   and x.category=r.category and x.track is not distinct from r.track and x.year is not distinct from r.year) then
      insert into public.admin_grants(email,scope,faculty,category,track,year,perms,created_by)
      values (r.target_email, r.scope, r.faculty, r.category, r.track, r.year, r.perms, auth.uid());
    end if;
  else
    select * into g from public.admin_grants where id = r.grant_id;
    if g.id is not null then
      if g.scope = 'faculty' or not public.requester_may(r.requested_by, g.scope, g.faculty, g.category, g.track) then
        update public.admin_requests set status='rejected', decided_by=auth.uid(), decided_at=now(), note='رُفض تلقائيا: صاحب الطلب لم يعد مشرفا على هذا النطاق' where id = p_id;
        return;
      end if;
      delete from public.admin_grants where id = r.grant_id;
    end if;
  end if;
  update public.admin_requests set status='approved', decided_by=auth.uid(), decided_at=now() where id = p_id;
end $$;

commit;
