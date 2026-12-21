-- إشعارات لوحة الإشراف (١١ ديسمبر ٢٠٢٦)
-- جرس إشعارات للأدمنز: كل أدمن يشوف اللي يخص نطاقه بس، والسوبر أدمن يشوف كل حاجة.
-- القاعدة: الإشعارات مش جدول بيتكتب فيه — دي قائمة بتتحسب من الجداول الحقيقية
-- (طلبات الموافقة، طلبات تغيير البيانات، الرسائل، المقترحات، بلاغات التعليقات، تقييمات المساعد).
-- فالإشعار بيختفي لوحده أول ما الإجراء يتعمل، ومفيش نسخة قديمة تضلل حد.
-- اللي بيتخزن بس: علامة "مقروء" لكل أدمن (admin_notif_reads) — كل واحد بيشوف ويعلّم صفوفه هو بس.
-- مفيش أي تغيير في صلاحيات أي نوع مشرف: كل الشغل هنا قراءة محسوبة بنفس شروط اللوحة.

begin;

-- ١) علامة القراءة
create table if not exists public.admin_notif_reads (
  user_id uuid not null,
  notif_key text not null check (char_length(notif_key) between 3 and 80),
  read_at timestamptz not null default now(),
  primary key (user_id, notif_key)
);
alter table public.admin_notif_reads enable row level security;
revoke all on public.admin_notif_reads from anon, public;
grant select, insert, delete on public.admin_notif_reads to authenticated;

drop policy if exists anr_own_select on public.admin_notif_reads;
create policy anr_own_select on public.admin_notif_reads for select to authenticated
  using (user_id = auth.uid());
drop policy if exists anr_own_insert on public.admin_notif_reads;
create policy anr_own_insert on public.admin_notif_reads for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists anr_own_delete on public.admin_notif_reads;
create policy anr_own_delete on public.admin_notif_reads for delete to authenticated
  using (user_id = auth.uid());

-- ٢) هل اللي بيسأل مشرف؟ (نفس تعريف اللوحة: سوبر، أو عنده صلاحية مسجلة)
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

-- ٤) القائمة + علامة مقروء/غير مقروء
create or replace function public.admin_notif_feed(p_limit int default 40)
returns table (notif_key text, kind text, tab text, meta jsonb, created_at timestamptz, is_read boolean)
language sql stable security definer set search_path to 'public' as $$
  select i.notif_key, i.kind, i.tab, i.meta, i.created_at,
         exists (select 1 from public.admin_notif_reads r
                  where r.user_id = auth.uid() and r.notif_key = i.notif_key) as is_read
  from public.admin_notif_items() i
  order by i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 40), 100));
$$;
revoke all on function public.admin_notif_feed(int) from public, anon;
grant execute on function public.admin_notif_feed(int) to authenticated;

-- ٥) العدد + حالة الجرس في نداء واحد
create or replace function public.admin_notif_state()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_admin boolean := public.admin_notif_is_admin(); v_n int;
begin
  if auth.uid() is null then return jsonb_build_object('is_admin', false, 'unread', 0); end if;
  if not v_admin then return jsonb_build_object('is_admin', false, 'unread', 0); end if;
  select count(*)::int into v_n from public.admin_notif_feed(100) f where not f.is_read;
  return jsonb_build_object('is_admin', true, 'unread', coalesce(v_n, 0));
end $$;
revoke all on function public.admin_notif_state() from public, anon;
grant execute on function public.admin_notif_state() to authenticated;

-- ٦) تعليم كمقروء (صفوف الأدمن نفسه فقط، ومفاتيح موجودة فعلًا في قائمته)
create or replace function public.admin_notif_mark_read(p_keys text[])
returns int language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_n int := 0;
begin
  if v_uid is null then raise exception 'forbidden'; end if;
  if p_keys is null or array_length(p_keys, 1) is null then return 0; end if;
  insert into public.admin_notif_reads(user_id, notif_key)
  select v_uid, i.notif_key
  from public.admin_notif_items() i
  where i.notif_key = any(p_keys)
  on conflict (user_id, notif_key) do nothing;
  get diagnostics v_n = row_count;
  -- تنظيف: علامات قديمة لأدمن مش هيرجع لها
  delete from public.admin_notif_reads r
   where r.user_id = v_uid and r.read_at < now() - interval '90 days';
  return v_n;
end $$;
revoke all on function public.admin_notif_mark_read(text[]) from public, anon;
grant execute on function public.admin_notif_mark_read(text[]) to authenticated;

create or replace function public.admin_notif_mark_all_read()
returns int language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_n int := 0;
begin
  if v_uid is null then raise exception 'forbidden'; end if;
  insert into public.admin_notif_reads(user_id, notif_key)
  select v_uid, i.notif_key from public.admin_notif_items() i
  on conflict (user_id, notif_key) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.admin_notif_mark_all_read() from public, anon;
grant execute on function public.admin_notif_mark_all_read() to authenticated;

commit;
