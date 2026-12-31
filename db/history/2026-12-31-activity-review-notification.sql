-- 2026-12-31 — إشعار «نشاط مستني مراجعتك» لرئيس الأسرة في جرس الإدارة
--
-- المشكلة: أمين المساعد لما يبعت نشاطه للمراجعة، الطرف التاني (رئيس الأسرة /
-- أمين اللجنة اللي عنده نشر) مكانش بيوصله أي إشارة — النشاط كان بيقعد في
-- «مستني موافقة» من غير ما حد يعرف.
--
-- الحل: بند جديد في admin_notif_items() — نفس الدالة اللي بتبني جرس الإدارة،
-- فالإشعار بيتحسب من الحالة نفسها: بيظهر لما status = pending، وبيختفي أول ما
-- النشاط يتنشر أو يترفض، ومفيش صف إشعار بيتشال بإيد.
--   • بيوصله لو: role admin (سوبر) — أو عنده تاب actadm وعنده صلاحية نشر على
--     كلية النشاط (رئيس الأسرة: grant على الكلية، committee = null)، أو أمين
--     لجنة عنده can_publish على نفس اللجنة.
--   • meta.activity_id بيخلي الضغط على الإشعار يفتح تاب الأنشطة على النشاط نفسه.
--
-- مفيش تغيير في صلاحيات حد: الدالة قراءة بس (زي ٢٠٢٦-١٢-٣٠).
-- الأساس: نسخة ٢٠٢٦-١٢-٣٠ حرفيًا + بند واحد جديد.
--
-- ملاحظة ٣١ ديسمبر (تاني): نسخة c1d6e2fe من الملف ده كان فيها فاصلة RETURN QUERY في
-- نص سلسلة الـunion (بعد بلوك feedback) ومفيش فاصلة قبل end، فالدالة بترفض بالتجميع.
-- نفس الغلطة رجعت في نسخة cbdc277e. الفاصلة اتنقلت لآخر السلسلة — ده التغيير الوحيد
-- عن اللي وصل، ومفيش أي تغيير في الشروط.
-- التراجع: db/rollback/2026-12-31-activity-review-notification-ROLLBACK.sql

begin;

create or replace function public.admin_notif_items()
returns table (notif_key text, kind text, tab text, meta jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_full  boolean := public.admin_notif_full();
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
  where v_full and r.status = 'pending'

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
    and (v_full or (public.has_tab('changes')
                     and (public.is_faculty_admin(p.faculty) or public.can_manage(p.faculty, p.track, p.year))))

  union all
  -- رسائل وبلاغات نموذج التواصل
  select 'inbox:' || m.id::text, 'inbox', 'msgs',
         jsonb_build_object('kind', m.kind, 'name', m.name, 'subject', m.subject, 'page', m.page),
         m.created_at
  from public.inbox_messages m
  where (v_full or public.has_tab('msgs')) and m.read_at is null

  union all
  -- مقترحات جديدة في صندوق المقترحات
  select 'sugg:' || s.id::text, 'suggestion', 'sugg',
         jsonb_build_object('ref', s.ref, 'title', s.title, 'category', s.category),
         s.created_at
  from public.suggestions s
  where (v_full or public.has_tab('sugg')) and s.status = 'received' and s.archived = false and s.deleted_at is null

  union all
  -- تعليقات عليها بلاغ (إشعار واحد لكل تعليق)
  select 'creport:' || ac.id::text, 'comment_report', 'overview',
         jsonb_build_object('body', left(ac.body, 160), 'reports', count(*)::int),
         max(rep.created_at)
  from public.about_comment_reports rep
  join public.about_comments ac on ac.id = rep.comment_id
  where (v_full or public.has_tab('overview')) and ac.status = 'live'
  group by ac.id, ac.body

  union all
  -- ردود المساعد اللي اتقيّمت سلبيًا ولسه محدش راجعها
  select 'feedback:' || f.id::text, 'feedback_down', 'feedback',
         jsonb_build_object('question', left(f.question, 160), 'comment', f.comment),
         f.created_at
  from public.agent_feedback f
  where (v_full or public.has_tab('feedback')) and f.rating = 'down' and f.handled_at is null


  union all
  /* ٣١ ديسمبر: نشاط اتبعت للمراجعة ومستني قرار رئيس الأسرة (أو أمين لجنة عنده
     صلاحية نشر على نفس اللجنة). الإشعار بيختفي أول ما الحالة تتغير، لأن القايمة
     بتتحسب من الحالة نفسها — مش صف إشعار بيتشال بإيد. */
  select 'actrev:' || a.id::text, 'activity_review', 'actadm',
         jsonb_build_object(
           'activity_id', a.id,
           'title', coalesce(a.title_ar, a.title_en),
           'title_ar', a.title_ar,
           'title_en', a.title_en,
           'committee', a.committee,
           'faculty', a.faculty,
           'owner', coalesce(pr.full_name, pr.email),
           'submitted_at', a.submitted_at),
         coalesce(a.submitted_at, a.updated_at)
  from public.activities a
  left join public.profiles pr on pr.id = a.owner_id
  where a.status = 'pending' and a.deleted_at is null
    and (v_full or (public.has_tab('actadm') and (
          public.is_faculty_admin(a.faculty)
          or exists (select 1 from public.admin_grants g
                      where lower(g.email) = lower(public.my_email())
                        and g.faculty = a.faculty
                        and coalesce(g.can_publish, false)
                        and (g.committee is null or g.committee = a.committee))
        )));
end $$;
revoke all on function public.admin_notif_items() from public, anon;
grant execute on function public.admin_notif_items() to authenticated;

commit;
