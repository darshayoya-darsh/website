-- تراجع: رجّع تعريفات ٢٠٢٦-١٢-١١ زي ما كانت وشيل admin_notif_full.
begin;
drop function if exists public.admin_notif_full();
create or replace function public.admin_notif_is_admin() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.is_super()
      or exists (select 1 from public.admin_grants g where lower(g.email) = lower(public.my_email()));
$$;
revoke all on function public.admin_notif_is_admin() from public, anon;
grant execute on function public.admin_notif_is_admin() to authenticated;

-- ٣) قائمة الإشعارات المحسوبة، بنطاق كل أدمن
create or replace function public.admin_notif_items()
returns table (notif_key text, kind text, tab text, meta jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_super boolean := public.is_super();
  v_uid   uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  if not public.admin_notif_is_admin() then return; end if;

  return query
  -- طلبات تعيين/إزالة مشرفين: السوبر أدمن هو اللي بيقرر
  select 'grant:' || r.id::text, 'grant_request', 'approvals',
         jsonb_build_object(
           'action', r.action, 'target_email', r.target_email, 'scope', r.scope,
           'faculty', r.faculty, 'category', r.category, 'track', r.track, 'year', r.year,
           'perms', r.perms, 'requester', coalesce(pr.full_name, pr.email)),
         r.created_at
  from public.admin_requests r
  left join public.profiles pr on pr.id = r.requested_by
  where v_super and r.status = 'pending'

  union all
  -- نتيجة طلب قدّمه الأدمن نفسه (آخر ٣٠ يوم)
  select 'grantres:' || r.id::text, 'grant_result', 'approvals',
         jsonb_build_object(
           'status', r.status, 'action', r.action, 'target_email', r.target_email,
           'faculty', r.faculty, 'track', r.track, 'year', r.year),
         coalesce(r.decided_at, r.created_at)
  from public.admin_requests r
  where r.requested_by = v_uid
    and r.status in ('approved', 'rejected')
    and coalesce(r.decided_at, r.created_at) > now() - interval '30 days'

  union all
  -- طلبات تغيير البيانات الأكاديمية: السوبر أدمن أو مشرف الكلية صاحبة الطلب
  select 'change:' || c.id::text, 'change_request', 'changes',
         jsonb_build_object(
           'student', coalesce(p.full_name, p.email), 'email', p.email,
           'faculty', p.faculty, 'department', p.department, 'year', p.year, 'track', p.track,
           'req_faculty', c.req_faculty, 'req_department', c.req_department,
           'req_year', c.req_year, 'req_track', c.req_track, 'note', c.note),
         c.created_at
  from public.profile_change_requests c
  join public.profiles p on p.id = c.profile_id
  where c.status = 'pending'
    and (v_super or public.is_faculty_admin(p.faculty))

  union all
  -- رسائل وبلاغات نموذج التواصل
  select 'inbox:' || m.id::text, 'inbox', 'msgs',
         jsonb_build_object('kind', m.kind, 'name', m.name, 'subject', m.subject, 'page', m.page),
         m.created_at
  from public.inbox_messages m
  where v_super and m.read_at is null

  union all
  -- مقترحات جديدة في صندوق المقترحات
  select 'sugg:' || s.id::text, 'suggestion', 'sugg',
         jsonb_build_object('ref', s.ref, 'title', s.title, 'category', s.category),
         s.created_at
  from public.suggestions s
  where v_super and s.status = 'received' and s.archived = false and s.deleted_at is null

  union all
  -- تعليقات عليها بلاغ (إشعار واحد لكل تعليق)
  select 'creport:' || ac.id::text, 'comment_report', 'overview',
         jsonb_build_object('body', left(ac.body, 160), 'reports', count(*)::int),
         max(rep.created_at)
  from public.about_comment_reports rep
  join public.about_comments ac on ac.id = rep.comment_id
  where v_super and ac.status = 'live'
  group by ac.id, ac.body

  union all
  -- ردود المساعد اللي اتقيّمت سلبيًا ولسه محدش راجعها
  select 'feedback:' || f.id::text, 'feedback_down', 'feedback',
         jsonb_build_object('question', left(f.question, 160), 'comment', f.comment),
         f.created_at
  from public.agent_feedback f
  where v_super and f.rating = 'down' and f.handled_at is null;
end $$;
revoke all on function public.admin_notif_items() from public, anon;
grant execute on function public.admin_notif_items() to authenticated;

commit;
