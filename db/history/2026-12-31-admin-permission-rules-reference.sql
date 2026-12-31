-- ============================================================================
-- مرجع: قواعد الصلاحيات كما هي في قاعدة البيانات — سناب للقراءة فقط
-- ============================================================================
--
-- ليه الملف ده موجود
--   القواعد الحقيقية (مين ينشئ/ينشر/يراجع/يدير، وإيه اللي صاحب النشاط يقدر
--   يعمله) عايشة في دوال وسياسات جوه قاعدة البيانات، واتعدّلت كتير من محرر SQL
--   مباشرة. الريبو كان فيه ملخص قصير بس، فأي حد بيعدّل بعد كده مكانش قدامه النص
--   اللي بيحكم فعلًا. الملف ده بيحفظ النص قبل أي تعديل جاي.
--
-- المصدر والتاريخ
--   • الدوال والسياسة: db/0000-base-schema.sql — سناب pg_dump اتولّد من مشروع
--     الحي بتاريخ ٢٠٢٦-١٢-٢٠T11:07Z (٩٠ جدولًا · ٢٣١ دالة · ١٧٠ سياسة).
--   • admin_notif_items(): نسخة ٢٠٢٦-١٢-٣٠ (db/history/2026-12-30-admin-notif-scope.sql)،
--     لأنها أحدث من السناب.
--   • مفيش أي تغيير على الدوال دي بعد ٢٠٢٦-١٢-٢٠ غير 2026-12-30-admin-notif-scope
--     (اتأكدت من db/history).
--
-- إزاي تستخدمه
--   اقرا منه. **متشغّلوش**: مش ميجريشن، ومش المفروض يتنفّذ على قاعدة.
--   لو محتاج ترجّع قاعدة لحالة معروفة، الطريق هو السناب:
--       psql "$DB" -f db/00-prerequisites.sql
--       psql "$DB" -f db/0000-base-schema.sql
--   (شوف db/MIGRATION-ORDER.md — ملفات db/history ممنوع تتشغّل على سناب جديد.)
--
-- التراجع عن أي تعديل جاي على القواعد دي
--   كل ميجريشن جديد بياخد ملف rollback في db/rollback/ بنفس الاسم + ROLLBACK،
--   وبيعيد تعريف الدالة/السياسة زي ما هي في الملف ده بالحرف. مثال حالي:
--   db/rollback/2026-12-31-activity-owner-back-to-draft-ROLLBACK.sql
--
-- ملاحظة على ٢٠٢٦-١٢-٣١
--   migration 2026-12-31-activity-owner-back-to-draft.sql بيغيّر حاجتين هنا:
--   بند الصلاحية في activity_status (rejected → draft لصاحب النشاط)، وسياسة
--   activities_read (صاحب النشاط يقرا صفوفه). النص المحفوظ تحت هو اللي كان
--   شغّال قبل التغييرين دول.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.my_email() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select email from public.profiles where id = auth.uid() $$;

CREATE OR REPLACE FUNCTION public.my_faculty() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select nullif(trim(faculty), '') from public.profiles where id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.is_super() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin')
     and coalesce(auth.jwt()->>'aal','') = 'aal2'
     and exists (
       select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) a
       where a->>'method' = 'totp'
         and (a->>'timestamp')::bigint > extract(epoch from now())::bigint - 3600)
$$;

CREATE OR REPLACE FUNCTION public.is_faculty_admin(p_faculty text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email() and g.faculty = p_faculty
      and g.scope = 'faculty' and g.perms = 'full'
  )
$$;

CREATE OR REPLACE FUNCTION public.has_tab(p_tab text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and p_tab = any(g.tabs))
  end
$$;

CREATE OR REPLACE FUNCTION public.has_any_tab(p_tabs text[]) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs && p_tabs)
  end
$$;

CREATE OR REPLACE FUNCTION public.switch_on(p_key text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce((select enabled from public.site_switches where key = p_key), false)
$$;

CREATE OR REPLACE FUNCTION public.can_create_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_create, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track
               and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year
               and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_publish(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_publish, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_review_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_review, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track
               and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year
               and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_manage(p_faculty text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track)
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_manage_cat(p_faculty text, p_category text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and g.category = coalesce(p_category,'basic'))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and g.category = coalesce(p_category,'basic')))
  )
$$;

CREATE OR REPLACE FUNCTION public.activity_status(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.activities;
begin
  if p_status not in ('draft','pending','published','rejected','archived') then
    raise exception 'bad_status' using errcode = '22000';
  end if;
  select * into a from public.activities where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;

  /* الصلاحية بتتأكد من الحالة المطلوبة نفسها، حتى لو هي الحالة الحالية
     (مثال: إعادة تعليم «مرفوض» عشان تتغير ملاحظة الرفض). */
  if p_status in ('published','archived','draft') then
    if not public.can_publish(a.faculty) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
  elsif p_status = 'rejected' then
    if not public.can_review_content(a.faculty) then
      raise exception 'review_forbidden' using errcode = '42501';
    end if;
  elsif p_status = 'pending' then
    if not (a.owner_id = auth.uid() or public.can_create_content(a.faculty) or public.is_super()) then
      raise exception 'submit_forbidden' using errcode = '42501';
    end if;
  end if;

  update public.activities
     set status = p_status,
         review_note = case when p_status in ('rejected') then nullif(trim(coalesce(p_note,'')),'') else review_note end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id
  returning * into a;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $$;

CREATE OR REPLACE FUNCTION public.content_lifecycle_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare allowed text[]; who uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.status is null then new.status := 'draft'; end if;
    -- 'draft' أو 'pending' بس عند الإنشاء (الطالب بيرفع خريج للاعتماد على طول).
    if new.status = 'published' and not public.is_super() then
      raise exception 'content_starts_draft' using errcode = '42501';
    end if;
    new.submitted_at := case when new.status = 'pending' then now() else null end;
    new.submitted_by := case when new.status = 'pending' then who else null end;
    new.reviewed_at := null; new.published_at := null;
    return new;
  end if;

  /* استرجاع صف محذوف ناعم مش انتقال حالة: بيدخل من الأول draft أو pending بس. */
  if old.deleted_at is not null and new.deleted_at is null then
    if new.status not in ('draft','pending') and not public.is_super() then
      raise exception 'restore_needs_review' using errcode = '42501';
    end if;
    new.submitted_at := case when new.status = 'pending' then now() else null end;
    new.submitted_by := case when new.status = 'pending' then who else null end;
    return new;
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'draft'     then array['pending','published','rejected','archived']
      when 'pending'   then array['published','rejected','draft']
      when 'rejected'  then array['draft','archived']
      when 'published' then array['archived','draft','pending']
      when 'archived'  then array['draft']
      else array[]::text[] end;

    -- المراجعة مطفية؟ النشر المباشر من المسودة مسموح لأصحاب can_publish بس.
    if old.status = 'draft' and new.status = 'published'
       and public.switch_on('review') then
      raise exception 'review_required' using errcode = '42501';
    end if;
    if old.status = 'draft' and new.status = 'published'
       and not public.can_publish(new.faculty) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
    if not (new.status = any(allowed)) then
      raise exception 'bad_transition:%->%', old.status, new.status using errcode = '22000';
    end if;

    if new.status = 'pending' then
      if not (who = new.owner_id
              or (to_jsonb(new)->>'profile_id')::uuid = who
              or public.is_super()
              or public.can_create_content(new.faculty)) then
        raise exception 'submit_forbidden' using errcode = '42501';
      end if;
      new.submitted_at := now(); new.submitted_by := who;
    elsif new.status in ('published','rejected') then
      if not public.can_review_content(new.faculty) then
        raise exception 'review_forbidden' using errcode = '42501';
      end if;
      new.reviewed_at := now(); new.reviewed_by := who;
      if new.status = 'published' then
        new.published_at := now(); new.published_by := who;
      end if;
    elsif new.status = 'archived' then
      if not public.can_publish(new.faculty) then
        raise exception 'archive_forbidden' using errcode = '42501';
      end if;
      new.archived_at := now(); new.archived_by := who;
    elsif new.status = 'draft' and old.status in ('published','archived') then
      /* سحب محتوى منشور أو مؤرشف من العرض = صلاحية نشر، مش صلاحية كتابة. */
      if not public.can_publish(new.faculty) then
        raise exception 'unpublish_forbidden' using errcode = '42501';
      end if;
      new.published_at := null; new.published_by := null;
    end if;
  end if;

  -- التعديل على محتوى منشور مسموح لصاحب صلاحية النشر بس؛ غيره بيترفض.
  -- (jsonb عشان الحارس يشتغل على أي جدول محتوى، مش على جدول الأنشطة بس.)
  /* تعديل عنوان أو ملخص محتوى منشور من غير صلاحية نشر = رفض صريح، مش تحويل صامت لمسودة. */
  if tg_op = 'UPDATE' and new.status = old.status and new.status = 'published'
     and ((to_jsonb(new)->>'title_en') is distinct from (to_jsonb(old)->>'title_en')
       or (to_jsonb(new)->>'summary_en') is distinct from (to_jsonb(old)->>'summary_en')) then
    if not public.can_publish(new.faculty) then
      raise exception 'edit_published_forbidden' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- سياسة القراءة على الأنشطة (من نفس السناب)
CREATE POLICY activities_read ON public.activities FOR SELECT USING (
  (((status = 'published'::text) AND deleted_at IS NULL AND public.switch_on('activities'::text)
    AND (is_shared OR (faculty = public.my_faculty())))
   OR public.is_faculty_admin(faculty)
   OR public.is_super())
);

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
  where (v_full or public.has_tab('feedback')) and f.rating = 'down' and f.handled_at is null;
end $$;
