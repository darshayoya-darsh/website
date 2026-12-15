-- =====================================================================
-- AZU Science — الهجرة المجمّعة لتابات: الأنشطة · المجتمع · الخريجين
-- Consolidated live migration for the three new tabs.
-- ---------------------------------------------------------------------
-- كل اللي في الملف ده إضافي (additive) وآمن لإعادة التنفيذ: كل خطوة إما
-- create ... if not exists أو create or replace أو guarded do block.
-- مبني على اللي اتجرّب فعلاً على مشروع الاختبار jmasuuflxbpomzodiyqo.
--
-- مش بيلمس مصفوفة صلاحيات المشرفين: بيضيف عمودين بس على admin_grants
-- (can_create / can_review) بقيمة افتراضية false، فمفيش أي مشرف بياخد أو
-- بيخسر أي حق. الموجودين على الاختبار الاتنين false برضه.
--
-- التراجع الكامل: db/2026-12-16-new-tabs-live-ROLLBACK.sql
-- =====================================================================

begin;


-- ----------------------------------------------------------------------
-- ١) الجداول — ٨ جداول جديدة، كلها مبنية على profiles/opportunities الموجودين
-- ----------------------------------------------------------------------

create table if not exists public.activity_committees (

    id text not null,
    name_en text not null,
    name_ar text not null,
    sort smallint not null,
    active boolean not null default true,
    updated_at timestamp with time zone not null default now(),
    updated_by uuid default auth.uid(),
    CHECK ((id = ANY (ARRAY['scientific'::text, 'cultural'::text, 'artistic'::text, 'sports'::text, 'social'::text, 'scouts'::text]))),
    PRIMARY KEY (id)
);

create table if not exists public.activities (

    id bigint generated always as identity not null,
    faculty text not null,
    committee text not null,
    title_en text not null,
    title_ar text,
    summary_en text,
    summary_ar text,
    body_en text,
    body_ar text,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    all_day boolean not null default false,
    place text,
    is_online boolean not null default false,
    meeting_url text,
    cover_path text,
    seats smallint,
    join_mode text not null default 'none'::text,
    join_url text,
    contact_name text,
    contact_email text,
    owner_id uuid,
    status text not null default 'draft'::text,
    sort_order integer not null default 0,
    submitted_at timestamp with time zone,
    submitted_by uuid,
    reviewed_at timestamp with time zone,
    reviewed_by uuid,
    review_note text,
    published_at timestamp with time zone,
    published_by uuid,
    archived_at timestamp with time zone,
    archived_by uuid,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text,
    created_at timestamp with time zone not null default now(),
    created_by uuid default auth.uid(),
    updated_at timestamp with time zone not null default now(),
    updated_by uuid default auth.uid(),
    is_shared boolean not null default false,
    CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CHECK ((status = ANY (ARRAY['draft'::text, 'pending'::text, 'published'::text, 'rejected'::text, 'archived'::text]))),
    CHECK ((join_mode = ANY (ARRAY['none'::text, 'request'::text, 'link'::text]))),
    CHECK (((ends_at IS NULL) OR (starts_at IS NULL) OR (ends_at >= starts_at))),
    CHECK (((seats IS NULL) OR ((seats >= 1) AND (seats <= 1000)))),
    CHECK (((char_length(title_en) >= 4) AND (char_length(title_en) <= 160))),
    CHECK (((summary_en IS NULL) OR (char_length(summary_en) <= 400))),
    CHECK (((body_en IS NULL) OR (char_length(body_en) <= 6000))),
    CHECK (((join_url IS NULL) OR (join_url ~ '^https://[^\s]{4,300}$'::text))),
    CHECK (((meeting_url IS NULL) OR (meeting_url ~ '^https://[^\s]{4,300}$'::text))),
    CHECK (((contact_email IS NULL) OR (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'::text))),
    CHECK (((status <> 'published'::text) OR ((starts_at IS NOT NULL) AND (place IS NOT NULL) AND (summary_en IS NOT NULL) AND (char_length(summary_en) >= 20)))),
    PRIMARY KEY (id),
    FOREIGN KEY (committee) REFERENCES activity_committees(id),
    FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE SET NULL
);

create table if not exists public.activity_join_requests (

    id bigint generated always as identity not null,
    activity_id bigint not null,
    profile_id uuid not null,
    note text,
    status text not null default 'pending'::text,
    decided_by uuid,
    decided_at timestamp with time zone,
    decision_note text,
    created_at timestamp with time zone not null default now(),
    CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'waitlisted'::text, 'canceled'::text]))),
    CHECK (((note IS NULL) OR (char_length(note) <= 300))),
    PRIMARY KEY (id),
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (decided_by) REFERENCES profiles(id) ON DELETE SET NULL
);

create table if not exists public.alumni_profiles (

    id bigint generated always as identity not null,
    profile_id uuid,
    full_name text not null,
    faculty text not null,
    department text,
    grad_year smallint,
    job_title text,
    employer text,
    city text,
    country text default 'Egypt'::text,
    linkedin_url text,
    portfolio_url text,
    email text not null,
    phone text,
    email_verified_at timestamp with time zone,
    verify_token_hash text,
    verify_sent_at timestamp with time zone,
    verification text not null default 'unverified'::text,
    verified_by uuid,
    verified_at timestamp with time zone,
    visibility text not null default 'members'::text,
    open_to_mentoring boolean not null default false,
    mentoring_topics text[] not null default '{}'::text[],
    open_to_contact boolean not null default true,
    consent_at timestamp with time zone,
    consent_version text,
    status text not null default 'pending'::text,
    owner_id uuid,
    submitted_at timestamp with time zone,
    submitted_by uuid,
    reviewed_at timestamp with time zone,
    reviewed_by uuid,
    review_note text,
    published_at timestamp with time zone,
    published_by uuid,
    archived_at timestamp with time zone,
    archived_by uuid,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text,
    created_at timestamp with time zone not null default now(),
    created_by uuid default auth.uid(),
    updated_at timestamp with time zone not null default now(),
    updated_by uuid default auth.uid(),
    verify_expires_at timestamp with time zone,
    CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CHECK ((status = ANY (ARRAY['draft'::text, 'pending'::text, 'published'::text, 'rejected'::text, 'archived'::text]))),
    CHECK ((verification = ANY (ARRAY['unverified'::text, 'email'::text, 'manual'::text]))),
    CHECK ((visibility = ANY (ARRAY['public'::text, 'members'::text, 'private'::text]))),
    CHECK (((grad_year IS NULL) OR ((grad_year >= 1990) AND (grad_year <= 2035)))),
    CHECK (((char_length(full_name) >= 3) AND (char_length(full_name) <= 120))),
    CHECK ((email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'::text)),
    CHECK (((phone IS NULL) OR (phone ~ '^\+?[0-9][0-9 \-]{7,18}$'::text))),
    CHECK (((linkedin_url IS NULL) OR (linkedin_url ~ '^https://([a-z]{2,3}\.)?linkedin\.com/[^\s]{2,200}$'::text))),
    CHECK (((portfolio_url IS NULL) OR (portfolio_url ~ '^https://[^\s]{4,250}$'::text))),
    CHECK ((COALESCE(array_length(mentoring_topics, 1), 0) <= 8)),
    CHECK (((status <> 'published'::text) OR (consent_at IS NOT NULL))),
    PRIMARY KEY (id),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE SET NULL,
    FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE SET NULL
);

create table if not exists public.alumni_contact_requests (

    id bigint generated always as identity not null,
    alumni_id bigint not null,
    from_profile_id uuid not null,
    purpose text not null,
    message text not null,
    status text not null default 'pending'::text,
    decided_at timestamp with time zone,
    decided_by uuid,
    decision_note text,
    relayed_at timestamp with time zone,
    relayed_by uuid,
    created_at timestamp with time zone not null default now(),
    expires_at timestamp with time zone not null default (now() + '14 days'::interval),
    FOREIGN KEY (from_profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
    CHECK ((purpose = ANY (ARRAY['job'::text, 'mentoring'::text, 'question'::text, 'collaboration'::text]))),
    CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'declined'::text, 'expired'::text, 'canceled'::text]))),
    CHECK (((char_length(message) >= 10) AND (char_length(message) <= 600))),
    PRIMARY KEY (id),
    FOREIGN KEY (alumni_id) REFERENCES alumni_profiles(id) ON DELETE CASCADE
);

create table if not exists public.community_groups (

    id bigint generated always as identity not null,
    faculty text not null,
    kind text not null,
    seq smallint not null,
    label text not null,
    invite_url text not null,
    capacity smallint not null default 1000,
    member_count smallint not null default 0,
    count_source text not null default 'manual'::text,
    status text not null default 'open'::text,
    note text,
    opened_at timestamp with time zone not null default now(),
    archived_at timestamp with time zone,
    created_at timestamp with time zone not null default now(),
    created_by uuid default auth.uid(),
    updated_at timestamp with time zone not null default now(),
    updated_by uuid default auth.uid(),
    CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CHECK ((kind = ANY (ARRAY['students'::text, 'admins'::text]))),
    CHECK ((status = ANY (ARRAY['open'::text, 'full'::text, 'paused'::text, 'archived'::text]))),
    CHECK ((count_source = ANY (ARRAY['manual'::text, 'estimate'::text]))),
    CHECK (((seq >= 1) AND (seq <= 99))),
    CHECK (((capacity >= 10) AND (capacity <= 1024))),
    CHECK (((member_count >= 0) AND (member_count <= capacity))),
    CHECK (((char_length(invite_url) <= 300) AND (invite_url ~ '^https://(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)/[A-Za-z0-9_/?=&.%-]+$'::text))),
    CHECK (((char_length(label) >= 3) AND (char_length(label) <= 60))),
    PRIMARY KEY (id),
    UNIQUE (faculty, kind, seq) DEFERRABLE INITIALLY DEFERRED
);

create table if not exists public.community_group_link_history (

    id bigint generated always as identity not null,
    group_id bigint not null,
    old_url text not null,
    new_url text,
    reason text,
    changed_at timestamp with time zone not null default now(),
    changed_by uuid default auth.uid(),
    PRIMARY KEY (id),
    FOREIGN KEY (group_id) REFERENCES community_groups(id) ON DELETE CASCADE
);

create table if not exists public.faculty_group_admins (
    faculty text not null,
    profile_id uuid not null references public.profiles(id) on delete cascade,
    role text not null,
    assigned_at timestamptz not null default now(),
    assigned_by uuid default auth.uid(),
    constraint fga_faculty_chk check (faculty in ('boys-cairo','girls-cairo','boys-assiut','girls-assiut')),
    constraint fga_role_chk check (role in ('primary','backup')),
    constraint fga_uniq unique (faculty, role),
    constraint fga_person_uniq unique (faculty, profile_id)
);


-- ----------------------------------------------------------------------
-- ٢) أعمدة إضافية على جداول موجودة
-- ----------------------------------------------------------------------

-- صلاحيات النشاط: زي can_publish بالحرف. الموجودين كلهم true (محدش بيفقد حق)،
-- والافتراضي للحاجات الجديدة false. الترتيب ده مقصود: الإضافة بالافتراضي true
-- بتغطي الصفوف الموجودة، وبعدين الافتراضي بيتحول false للصفوف الجديدة بس.
alter table public.admin_grants add column if not exists can_create boolean not null default true;
alter table public.admin_grants add column if not exists can_review boolean not null default true;
alter table public.admin_grants alter column can_create set default false;
alter table public.admin_grants alter column can_review set default false;

-- فرصة منشورة من خريج بتبقى صف في opportunities ومربوطة بملفه.
alter table public.opportunities
  add column if not exists alumni_id bigint references public.alumni_profiles(id) on delete set null;

-- حالة تالتة: pending (مستنية موافقة). الحارس القديم كان بيسمح بـ published/hidden بس.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.opportunities'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.opportunities drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.opportunities
  add constraint opportunities_status_check check (status in ('published', 'hidden', 'pending'));

-- نوع الحساب: طالب ولا خريج. إضافي وافتراضي 'student'، فمفيش أي تغيير للموجودين،
-- و role بيفضل 'student' للاتنين عشان كل السياسات والكود تفضل شغالة زي ما هي.
alter table public.profiles add column if not exists account_kind text not null default 'student';
do $$
begin
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.profiles'::regclass and conname = 'profiles_account_kind_chk') then
    alter table public.profiles
      add constraint profiles_account_kind_chk check (account_kind in ('student', 'alumni'));
  end if;
end $$;

-- ربط الخريج بالقسم والبرنامج من لائحة المنصة (معرّفات من data.ts)، مش نص حر.
alter table public.alumni_profiles add column if not exists dept_id text;
alter table public.alumni_profiles add column if not exists program_id text;

-- الاسم بالعربي والإنجليزي (اختياري): full_name يفضل الأساسي، والاتنين بيظهروا في الدليل.
alter table public.alumni_profiles add column if not exists full_name_ar text;
alter table public.alumni_profiles add column if not exists full_name_en text;


-- ----------------------------------------------------------------------
-- ٣) دوال مساعدة (المفتاح، الكلية من الحساب، صلاحيات الإنشاء/المراجعة)
-- ----------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.switch_on(p_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select enabled from public.site_switches where key = p_key), false)
$function$;

CREATE OR REPLACE FUNCTION public.my_faculty()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select nullif(trim(faculty), '') from public.profiles where id = auth.uid()
$function$;

CREATE OR REPLACE FUNCTION public.is_faculty_group_admin(p_faculty text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.is_super()
      or public.is_faculty_admin(p_faculty)
      or exists (select 1 from public.faculty_group_admins f
                  where f.faculty = p_faculty and f.profile_id = auth.uid())
$function$;

CREATE OR REPLACE FUNCTION public.can_create_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.can_review_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.can_own_content(p_faculty text, p_profile uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  /* المحتوى في التابات دي على مستوى الكلية، فالملكية محتاجة صلاحية إنشاء
     على مستوى الكلية نفسها (scope='faculty')، مش قسم أو دفعة. */
  select public.is_super() or exists (
    select 1 from public.profiles pr
    join public.admin_grants g on g.email = lower(pr.email)
    where pr.id = p_profile
      and g.faculty = p_faculty
      and g.scope = 'faculty'
      and coalesce(g.can_create, false)
  )
$function$;

CREATE OR REPLACE FUNCTION public.content_lifecycle_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      when 'draft'     then array['pending','published','archived']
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
end $function$
;

revoke all on function public.switch_on(text) from public, anon;
grant execute on function public.switch_on(text) to authenticated;

revoke all on function public.my_faculty() from public, anon;
grant execute on function public.my_faculty() to authenticated;

revoke all on function public.is_faculty_group_admin(text) from public, anon;
grant execute on function public.is_faculty_group_admin(text) to authenticated;

revoke all on function public.can_create_content(text, text, text, smallint) from public, anon;
grant execute on function public.can_create_content(text, text, text, smallint) to authenticated;

revoke all on function public.can_review_content(text, text, text, smallint) from public, anon;
grant execute on function public.can_review_content(text, text, text, smallint) to authenticated;

revoke all on function public.can_own_content(text, uuid) from public, anon;
grant execute on function public.can_own_content(text, uuid) to authenticated;

revoke all on function public.content_lifecycle_guard() from public, anon;
grant execute on function public.content_lifecycle_guard() to authenticated;


-- ----------------------------------------------------------------------
-- ٤) دوال الحساب والعدادات
-- ----------------------------------------------------------------------

-- الحساب الجديد بياخد نوعه من بيانات التسجيل.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v_kind text := coalesce(new.raw_user_meta_data->>'account_kind', 'student');
begin
  if v_kind not in ('student', 'alumni') then v_kind := 'student'; end if;
  insert into public.profiles (id, full_name, email, role, account_kind)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'student', v_kind);
  return new;
end $$;

-- العداد الخامس: الخريجون. والطلاب بقوا الطلاب بس.
create or replace function public.home_stats()
returns jsonb language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'faculties', (select count(distinct faculty) from public.academic_courses),
        'departments', (select count(distinct dept) from public.academic_courses),
        'programs', (select count(*) from public.program_settings),
        'students', (select count(*) from public.profiles where role = 'student' and account_kind = 'student'),
        'alumni', (select count(*) from public.alumni_profiles
                    where status = 'published' and deleted_at is null
                      and visibility in ('public','members') and public.switch_on('alumnidir'))
    );
$$;
grant execute on function public.home_stats() to anon, authenticated;


-- ----------------------------------------------------------------------
-- ٥) الفهارس (الـprimary/unique جوه الجداول نفسها فوق)
-- ----------------------------------------------------------------------

create index if not exists acr_inbox_idx ON public.alumni_contact_requests USING btree (alumni_id, created_at DESC);
create unique index if not exists acr_one_pending_idx ON public.alumni_contact_requests USING btree (alumni_id, from_profile_id) WHERE (status = 'pending'::text);
create index if not exists acr_rate_idx ON public.alumni_contact_requests USING btree (from_profile_id, created_at DESC);
create index if not exists activities_feed_idx ON public.activities USING btree (faculty, committee, starts_at DESC) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));
create index if not exists activities_owner_idx ON public.activities USING btree (owner_id, updated_at DESC);
create index if not exists activities_queue_idx ON public.activities USING btree (faculty, submitted_at) WHERE (status = 'pending'::text);
create unique index if not exists ajr_one_live_idx ON public.activity_join_requests USING btree (activity_id, profile_id) WHERE (status = ANY (ARRAY['pending'::text, 'approved'::text, 'waitlisted'::text]));
create index if not exists ajr_queue_idx ON public.activity_join_requests USING btree (activity_id, created_at) WHERE (status = 'pending'::text);
create index if not exists alumni_dir_idx ON public.alumni_profiles USING btree (faculty, grad_year DESC) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));
create index if not exists alumni_mentor_idx ON public.alumni_profiles USING btree (faculty) WHERE (open_to_mentoring AND (status = 'published'::text));
create unique index if not exists alumni_one_live_per_profile ON public.alumni_profiles USING btree (profile_id) WHERE ((profile_id IS NOT NULL) AND (deleted_at IS NULL));
create index if not exists cglh_group_idx ON public.community_group_link_history USING btree (group_id, changed_at DESC);
create index if not exists community_groups_pick_idx ON public.community_groups USING btree (faculty, kind, status, seq);


-- ----------------------------------------------------------------------
-- ٦) تفعيل RLS على الجداول الجديدة
-- ----------------------------------------------------------------------

alter table public.activity_committees enable row level security;
alter table public.activities enable row level security;
alter table public.activity_join_requests enable row level security;
alter table public.alumni_profiles enable row level security;
alter table public.alumni_contact_requests enable row level security;
alter table public.community_groups enable row level security;
alter table public.community_group_link_history enable row level security;
alter table public.faculty_group_admins enable row level security;


-- ----------------------------------------------------------------------
-- ٧) السياسات — قراءة بس، والكتابة كلها من الدوال (security definer)
-- ----------------------------------------------------------------------

drop policy if exists committees_read on public.activity_committees;
create policy committees_read on public.activity_committees for select to public
  using ((auth.uid() IS NOT NULL));

drop policy if exists committees_super on public.activity_committees;
create policy committees_super on public.activity_committees for all to public
  using (is_super())
  with check (is_super());

drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities for select to public
  using ((((status = 'published'::text) AND (deleted_at IS NULL) AND switch_on('activities'::text) AND (is_shared OR (faculty = my_faculty()))) OR is_faculty_admin(faculty) OR is_super()));

drop policy if exists ajr_read on public.activity_join_requests;
create policy ajr_read on public.activity_join_requests for select to public
  using (((profile_id = auth.uid()) OR is_super() OR (EXISTS ( SELECT 1 FROM activities a WHERE ((a.id = activity_join_requests.activity_id) AND is_faculty_admin(a.faculty))))));

drop policy if exists cg_read on public.community_groups;
create policy cg_read on public.community_groups for select to public
  using (is_faculty_group_admin(faculty));

drop policy if exists cglh_read on public.community_group_link_history;
create policy cglh_read on public.community_group_link_history for select to public
  using ((EXISTS ( SELECT 1 FROM community_groups g WHERE ((g.id = community_group_link_history.group_id) AND is_faculty_group_admin(g.faculty)))));

drop policy if exists alumni_read on public.alumni_profiles;
create policy alumni_read on public.alumni_profiles for select to public
  using (((profile_id = auth.uid()) OR is_faculty_admin(faculty) OR is_super()));

drop policy if exists acr_read on public.alumni_contact_requests;
create policy acr_read on public.alumni_contact_requests for select to public
  using (((from_profile_id = auth.uid()) OR (EXISTS ( SELECT 1 FROM alumni_profiles a WHERE ((a.id = alumni_contact_requests.alumni_id) AND ((a.profile_id = auth.uid()) OR is_faculty_admin(a.faculty))))) OR is_super()));

drop policy if exists fga_read on public.faculty_group_admins;
create policy fga_read on public.faculty_group_admins for select to public
  using ((profile_id = auth.uid()) OR is_super() OR is_faculty_admin(faculty));


-- ----------------------------------------------------------------------
-- ٨) دوال التابات (٢٥ دالة) — الأنشطة، المجتمع، الخريجين
-- ----------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.activity_save(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; a public.activities;
begin
  if v_id is null then
    if p_payload->>'faculty' is null
       or not public.can_create_content(p_payload->>'faculty') then
      raise exception 'create_forbidden' using errcode = '42501';
    end if;
    if nullif(p_payload->>'owner_id','') is not null
       and not public.can_own_content(p_payload->>'faculty', (p_payload->>'owner_id')::uuid) then
      raise exception 'owner_not_allowed' using errcode = '42501';
    end if;
    insert into public.activities (
      faculty, committee, title_en, title_ar, summary_en, summary_ar, body_en, body_ar,
      starts_at, ends_at, all_day, place, is_online, meeting_url, cover_path, seats,
      join_mode, join_url, contact_name, contact_email, owner_id, sort_order, is_shared)
    values (
      p_payload->>'faculty', p_payload->>'committee', p_payload->>'title_en',
      nullif(p_payload->>'title_ar',''), nullif(p_payload->>'summary_en',''),
      nullif(p_payload->>'summary_ar',''), nullif(p_payload->>'body_en',''),
      nullif(p_payload->>'body_ar',''),
      nullif(p_payload->>'starts_at','')::timestamptz, nullif(p_payload->>'ends_at','')::timestamptz,
      coalesce((p_payload->>'all_day')::boolean, false), nullif(p_payload->>'place',''),
      coalesce((p_payload->>'is_online')::boolean, false), nullif(p_payload->>'meeting_url',''),
      nullif(p_payload->>'cover_path',''), nullif(p_payload->>'seats','')::smallint,
      coalesce(nullif(p_payload->>'join_mode',''),'none'), nullif(p_payload->>'join_url',''),
      nullif(p_payload->>'contact_name',''), nullif(p_payload->>'contact_email',''),
      case when nullif(p_payload->>'owner_id','') is null then auth.uid()
           when public.can_own_content(p_payload->>'faculty', (p_payload->>'owner_id')::uuid)
             then (p_payload->>'owner_id')::uuid
           else null end,
      coalesce(nullif(p_payload->>'sort_order','')::int, 0),
      coalesce((p_payload->>'is_shared')::boolean, false))
    returning * into a;
    return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
  end if;

  select * into a from public.activities where id = v_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (public.can_create_content(a.faculty) or a.owner_id = auth.uid() or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if a.status = 'published' and not public.can_publish(a.faculty) then
    raise exception 'edit_published_forbidden' using errcode = '42501';
  end if;

  update public.activities set
    committee     = coalesce(nullif(p_payload->>'committee',''), committee),
    title_en      = coalesce(nullif(p_payload->>'title_en',''), title_en),
    title_ar      = case when p_payload ? 'title_ar' then nullif(p_payload->>'title_ar','') else title_ar end,
    summary_en    = case when p_payload ? 'summary_en' then nullif(p_payload->>'summary_en','') else summary_en end,
    summary_ar    = case when p_payload ? 'summary_ar' then nullif(p_payload->>'summary_ar','') else summary_ar end,
    body_en       = case when p_payload ? 'body_en' then nullif(p_payload->>'body_en','') else body_en end,
    body_ar       = case when p_payload ? 'body_ar' then nullif(p_payload->>'body_ar','') else body_ar end,
    starts_at     = case when p_payload ? 'starts_at' then nullif(p_payload->>'starts_at','')::timestamptz else starts_at end,
    ends_at       = case when p_payload ? 'ends_at' then nullif(p_payload->>'ends_at','')::timestamptz else ends_at end,
    place         = case when p_payload ? 'place' then nullif(p_payload->>'place','') else place end,
    all_day       = coalesce((p_payload->>'all_day')::boolean, all_day),
    is_online     = coalesce((p_payload->>'is_online')::boolean, is_online),
    meeting_url   = case when p_payload ? 'meeting_url' then nullif(p_payload->>'meeting_url','') else meeting_url end,
    cover_path    = case when p_payload ? 'cover_path' then nullif(p_payload->>'cover_path','') else cover_path end,
    seats         = case when p_payload ? 'seats' then nullif(p_payload->>'seats','')::smallint else seats end,
    join_mode     = coalesce(nullif(p_payload->>'join_mode',''), join_mode),
    join_url      = case when p_payload ? 'join_url' then nullif(p_payload->>'join_url','') else join_url end,
    contact_name  = case when p_payload ? 'contact_name' then nullif(p_payload->>'contact_name','') else contact_name end,
    contact_email = case when p_payload ? 'contact_email' then nullif(p_payload->>'contact_email','') else contact_email end,
    owner_id      = case when nullif(p_payload->>'owner_id','') is null then owner_id
                         when public.can_own_content(a.faculty, (p_payload->>'owner_id')::uuid)
                           then (p_payload->>'owner_id')::uuid
                         else owner_id end,
    sort_order    = coalesce(nullif(p_payload->>'sort_order','')::int, sort_order),
    is_shared     = coalesce((p_payload->>'is_shared')::boolean, is_shared),
    updated_at    = now(), updated_by = auth.uid()
  where id = v_id
  returning * into a;

  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $function$;

CREATE OR REPLACE FUNCTION public.activity_status(p_id bigint, p_status text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.activity_reorder(p_faculty text, p_committee text, p_ids bigint[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i int := 0; v_id bigint;
begin
  if not (public.is_faculty_admin(p_faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  foreach v_id in array p_ids loop
    update public.activities set sort_order = i, updated_at = now()
     where id = v_id and faculty = p_faculty and committee = p_committee;
    i := i + 1;
  end loop;
  return jsonb_build_object('ok', true, 'count', i);
end $function$;

CREATE OR REPLACE FUNCTION public.activity_join_request(p_activity_id bigint, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.activities; v_me public.profiles; v_live int; v_today int; v_id bigint;
begin
  select * into a from public.activities where id = p_activity_id;
  if not found or a.deleted_at is not null then raise exception 'not_found' using errcode='P0002'; end if;
  if a.status <> 'published' then raise exception 'activity_not_open' using errcode='22000'; end if;
  if a.join_mode <> 'request' then raise exception 'activity_no_requests' using errcode='22000'; end if;
  if a.starts_at is not null and a.starts_at < now() then raise exception 'activity_started' using errcode='22000'; end if;

  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  -- حد بسيط ضد الإغراق: ٣ طلبات في اليوم.
  select count(*) into v_today from public.activity_join_requests
   where profile_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 3 then raise exception 'too_many_requests' using errcode='22000'; end if;

  if a.seats is not null then
    /* قفل صف النشاط: طلبان في نفس اللحظة مبيعدّيوش السعة سوا. */
    perform 1 from public.activities where id = a.id for update;
    select count(*) into v_live from public.activity_join_requests
     where activity_id = a.id and status in ('approved','pending');
    if v_live >= a.seats then raise exception 'activity_full' using errcode='22000'; end if;
  end if;

  insert into public.activity_join_requests (activity_id, profile_id, note)
  values (a.id, auth.uid(), nullif(trim(coalesce(p_note,'')),''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending');
exception when unique_violation then
  raise exception 'already_requested' using errcode = '23505';
end $function$;

CREATE OR REPLACE FUNCTION public.activity_join_cancel(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.activity_join_requests;
begin
  select * into r from public.activity_join_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if r.profile_id <> auth.uid() then raise exception 'forbidden' using errcode='42501'; end if;
  if r.status not in ('pending','waitlisted') then
    raise exception 'cannot_cancel_after_decision' using errcode='22000';
  end if;
  update public.activity_join_requests set status = 'canceled', decided_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'canceled');
end $function$;

CREATE OR REPLACE FUNCTION public.activity_join_decide(p_id bigint, p_status text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.activity_join_requests; a public.activities; v_live int;
begin
  if p_status not in ('approved','rejected','waitlisted') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  select * into r from public.activity_join_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if r.status <> 'pending' then
    raise exception 'already_decided' using errcode='22000';
  end if;
  select * into a from public.activities where id = r.activity_id;
  if not (public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status = 'approved' and a.seats is not null then
    perform 1 from public.activities where id = a.id for update;
    select count(*) into v_live from public.activity_join_requests
     where activity_id = a.id and status = 'approved' and id <> r.id;
    if v_live >= a.seats then raise exception 'activity_full' using errcode='22000'; end if;
  end if;
  update public.activity_join_requests
     set status = p_status, decided_by = auth.uid(), decided_at = now(),
         decision_note = nullif(trim(coalesce(p_note,'')),'')
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $function$;

CREATE OR REPLACE FUNCTION public.activity_join_list(p_activity_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
    from (
      select r.id, r.profile_id, r.status, r.note, r.created_at,
             pr.full_name, pr.email, pr.faculty, pr.year
        from public.activity_join_requests r
        join public.activities a on a.id = r.activity_id
        left join public.profiles pr on pr.id = r.profile_id
       where r.activity_id = p_activity_id
         and (public.is_faculty_admin(a.faculty) or public.is_super())
    ) x
$function$;

CREATE OR REPLACE FUNCTION public.alumni_register(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint; v_token text;
begin
  if auth.uid() is null then raise exception 'signin_required' using errcode='42501'; end if;
  if coalesce(p_payload->>'consent','false') <> 'true' then
    raise exception 'consent_required' using errcode='22000';
  end if;
  if exists (select 1 from public.alumni_profiles where profile_id = auth.uid() and deleted_at is null) then
    raise exception 'already_registered' using errcode='23505';
  end if;

  /* توكن عشوائي ١٢٢ بت من مولّد UUID المدمج، من غير أي إضافة خارجية. */
  v_token := replace(gen_random_uuid()::text, '-', '');

  /* سجل قديم محذوف ناعم؟ بنرجّعه بدل ما نعمل صف تاني، عشان قيد الفريد ومنع التكرار. */
  update public.alumni_profiles set
    full_name = p_payload->>'full_name', faculty = p_payload->>'faculty',
    department = nullif(p_payload->>'department',''), grad_year = nullif(p_payload->>'grad_year','')::smallint,
    job_title = nullif(p_payload->>'job_title',''), employer = nullif(p_payload->>'employer',''),
    city = nullif(p_payload->>'city',''), country = coalesce(nullif(p_payload->>'country',''),'Egypt'),
    linkedin_url = nullif(p_payload->>'linkedin_url',''), portfolio_url = nullif(p_payload->>'portfolio_url',''),
    email = p_payload->>'email', phone = nullif(p_payload->>'phone',''),
    status = 'pending', deleted_at = null, deleted_by = null, deleted_prev_status = null,
    consent_at = now(), consent_version = coalesce(nullif(p_payload->>'consent_version',''),'v1'),
    verify_token_hash = md5(v_token), verify_sent_at = now(), verify_expires_at = now() + interval '7 days', email_verified_at = null,
    verification = 'unverified', updated_at = now(), updated_by = auth.uid()
   where profile_id = auth.uid() and deleted_at is not null
  returning id into v_id;
  if v_id is not null then
    return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending', 'verify_token', v_token);
  end if;
  insert into public.alumni_profiles (
    profile_id, full_name, faculty, department, grad_year, job_title, employer,
    city, country, linkedin_url, portfolio_url, email, phone, owner_id,
    consent_at, consent_version, verify_token_hash, verify_sent_at, verify_expires_at, status)
  values (
    auth.uid(), p_payload->>'full_name', p_payload->>'faculty',
    nullif(p_payload->>'department',''), nullif(p_payload->>'grad_year','')::smallint,
    nullif(p_payload->>'job_title',''), nullif(p_payload->>'employer',''),
    nullif(p_payload->>'city',''), coalesce(nullif(p_payload->>'country',''),'Egypt'),
    nullif(p_payload->>'linkedin_url',''), nullif(p_payload->>'portfolio_url',''),
    p_payload->>'email', nullif(p_payload->>'phone',''), auth.uid(),
    now(), coalesce(nullif(p_payload->>'consent_version',''),'v1'),
    md5(v_token), now(), now() + interval '7 days', 'pending')
  returning id into v_id;

  -- التوكن بيرجع مرة واحدة بس للواجهة اللي بتبعت الإيميل. مش بيتخزن صريح.
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending', 'verify_token', v_token);
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_verify(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint;
begin
  update public.alumni_profiles
     set email_verified_at = now(), verification = 'email', verify_token_hash = null,
         verify_expires_at = null, updated_at = now()
   where verify_token_hash = md5(p_token)
     and email_verified_at is null
     and verify_expires_at is not null
     and verify_expires_at > now()
   returning id into v_id;
  if v_id is null then
    raise exception 'invalid_token' using errcode='22000';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'verification', 'email');
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_save(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles
   where id = nullif(p_payload->>'id','')::bigint;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  update public.alumni_profiles set
    full_name    = coalesce(nullif(p_payload->>'full_name',''), full_name),
    department   = case when p_payload ? 'department' then nullif(p_payload->>'department','') else department end,
    grad_year    = case when p_payload ? 'grad_year' then nullif(p_payload->>'grad_year','')::smallint else grad_year end,
    job_title = case when p_payload ? 'job_title' then nullif(p_payload->>'job_title','') else job_title end,
    employer     = case when p_payload ? 'employer' then nullif(p_payload->>'employer','') else employer end,
    city         = case when p_payload ? 'city' then nullif(p_payload->>'city','') else city end,
    country      = coalesce(nullif(p_payload->>'country',''), country),
    linkedin_url = case when p_payload ? 'linkedin_url' then nullif(p_payload->>'linkedin_url','') else linkedin_url end,
    portfolio_url= case when p_payload ? 'portfolio_url' then nullif(p_payload->>'portfolio_url','') else portfolio_url end,
    phone        = case when p_payload ? 'phone' then nullif(p_payload->>'phone','') else phone end,
    visibility   = coalesce(nullif(p_payload->>'visibility',''), visibility),
    open_to_mentoring = coalesce((p_payload->>'open_to_mentoring')::boolean, open_to_mentoring),
    mentoring_topics  = case when p_payload ? 'mentoring_topics'
      then (select coalesce(array_agg(t), '{}'::text[])
              from jsonb_array_elements_text(p_payload->'mentoring_topics') t)
      else mentoring_topics end,
    open_to_contact   = coalesce((p_payload->>'open_to_contact')::boolean, open_to_contact),
    updated_at = now(), updated_by = auth.uid()
  where id = a.id;

  /* أي تعديل على حقول ظاهرة في سجل منشور من شخص مش عنده نشر: يرجع للمراجعة. */
  if a.status = 'published' and not public.can_publish(a.faculty)
     and (p_payload ? 'full_name' or p_payload ? 'department' or p_payload ? 'grad_year'
       or p_payload ? 'job_title' or p_payload ? 'employer' or p_payload ? 'city'
       or p_payload ? 'country' or p_payload ? 'linkedin_url' or p_payload ? 'portfolio_url'
       or p_payload ? 'visibility' or p_payload ? 'open_to_mentoring' or p_payload ? 'mentoring_topics') then
    update public.alumni_profiles set status = 'pending', updated_at = now() where id = a.id;
    return jsonb_build_object('ok', true, 'id', a.id, 'status', 'pending');
  end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_admin_review(p_id bigint, p_status text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.alumni_profiles;
begin
  if p_status not in ('draft','pending','published','rejected','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if p_status in ('published','archived','draft') then
    if not public.can_publish(a.faculty) then
      raise exception 'publish_forbidden' using errcode='42501';
    end if;
  elsif p_status = 'rejected' then
    if not public.can_review_content(a.faculty) then
      raise exception 'review_forbidden' using errcode='42501';
    end if;
  end if;
  update public.alumni_profiles
     set status = p_status,
         review_note = case when p_status = 'rejected'
           then nullif(trim(coalesce(p_note,'')),'') else review_note end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id
  returning * into a;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $function$;

create or replace function public.alumni_admin_add(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint;
        v_faculty text := nullif(p_payload->>'faculty','');
        v_email   text := nullif(p_payload->>'email','');
begin
  if not (public.is_faculty_admin(v_faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- مفيش إضافة من غير إقرار المشرف إن الخريج موافق على ظهور اسمه.
  if coalesce(p_payload->>'consent','false') <> 'true' then
    raise exception 'consent_required' using errcode = '22000';
  end if;
  if nullif(p_payload->>'full_name','') is null or v_email is null then
    raise exception 'name_and_email_required' using errcode = '22000';
  end if;
  if exists (select 1 from public.alumni_profiles where lower(email) = lower(v_email) and deleted_at is null) then
    raise exception 'already_exists' using errcode = '23505';
  end if;
  -- بيدخل مسودة دايماً: النشر من القائمة، وبيعدي على نفس حارس المحتوى.
  insert into public.alumni_profiles (
    full_name, faculty, department, grad_year, job_title, employer, city, country,
    linkedin_url, portfolio_url, email, phone, owner_id, status,
    consent_at, consent_version, visibility, open_to_mentoring, open_to_contact)
  values (
    p_payload->>'full_name', v_faculty, nullif(p_payload->>'department',''),
    nullif(p_payload->>'grad_year','')::smallint, nullif(p_payload->>'job_title',''),
    nullif(p_payload->>'employer',''), nullif(p_payload->>'city',''),
    coalesce(nullif(p_payload->>'country',''),'Egypt'), nullif(p_payload->>'linkedin_url',''),
    nullif(p_payload->>'portfolio_url',''), v_email, nullif(p_payload->>'phone',''),
    auth.uid(), 'draft', now(), 'admin-v1',
    coalesce(nullif(p_payload->>'visibility',''),'members'), false, false)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'draft');
end $$;

create or replace function public.alumni_set_links(p_id bigint, p_dept text, p_program text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if nullif(p_dept, '') is not null and not exists (
       select 1 from public.academic_courses where faculty = a.faculty and dept = p_dept) then
    raise exception 'dept_not_in_faculty' using errcode = '22000';
  end if;
  if nullif(p_program, '') is not null and not exists (
       select 1 from public.program_settings where program_id = p_program) then
    raise exception 'program_not_in_catalogue' using errcode = '22000';
  end if;
  update public.alumni_profiles
     set dept_id = nullif(p_dept, ''), program_id = nullif(p_program, ''),
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;

create or replace function public.alumni_set_names(p_id bigint, p_name_ar text, p_name_en text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.alumni_profiles
     set full_name_ar = nullif(p_name_ar, ''), full_name_en = nullif(p_name_en, ''),
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;

CREATE OR REPLACE FUNCTION public.alumni_contact_request(p_alumni_id bigint, p_purpose text, p_message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.alumni_profiles; v_today int; v_id bigint;
begin
  select * into a from public.alumni_profiles where id = p_alumni_id;
  if not found or a.status <> 'published' or a.deleted_at is not null then
    raise exception 'not_found' using errcode='P0002';
  end if;
  if not a.open_to_contact then raise exception 'not_open_to_contact' using errcode='22000'; end if;
  if a.profile_id = auth.uid() then raise exception 'self_request' using errcode='22000'; end if;

  select count(*) into v_today from public.alumni_contact_requests
   where from_profile_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 3 then raise exception 'too_many_requests' using errcode='22000'; end if;

  begin
    insert into public.alumni_contact_requests (alumni_id, from_profile_id, purpose, message)
    values (a.id, auth.uid(), p_purpose, trim(p_message))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'already_requested' using errcode='23505';
  end;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending',
                            'reaches_alumni_in_app', a.profile_id is not null);
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_contact_decide(p_id bigint, p_status text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.alumni_contact_requests; a public.alumni_profiles;
begin
  if p_status not in ('approved','declined') then raise exception 'bad_status' using errcode='22000'; end if;
  select * into r from public.alumni_contact_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  select * into a from public.alumni_profiles where id = r.alumni_id;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if r.status = 'pending' and r.expires_at < now() then
    update public.alumni_contact_requests set status = 'expired' where id = p_id;
    raise exception 'request_expired' using errcode='22000';
  end if;
  if r.status <> 'pending' then raise exception 'already_decided' using errcode='22000'; end if;
  update public.alumni_contact_requests
     set status = p_status, decided_at = now(), decided_by = auth.uid(),
         decision_note = nullif(trim(coalesce(p_note,'')),'')
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_contact_list(p_alumni_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
    from (
      select r.id, r.alumni_id, r.from_profile_id, r.purpose, r.message, r.status,
             r.decision_note as note, r.created_at, r.expires_at,
             pr.full_name, pr.email, pr.faculty, pr.year
        from public.alumni_contact_requests r
        join public.alumni_profiles a on a.id = r.alumni_id
        left join public.profiles pr on pr.id = r.from_profile_id
       where r.alumni_id = p_alumni_id
         and (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super())
    ) x
$function$;

CREATE OR REPLACE FUNCTION public.alumni_contacts_expire(p_secret text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n integer; v_hash text;
begin
  v_hash := (select ps.token_hash from public.push_secret ps where ps.id);
  /* sha256() المدمجة في pg_catalog — مش محتاجة امتداد ولا search_path خاص. */
  if p_secret is null or v_hash is null
     or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> v_hash then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.alumni_contact_requests
     set status = 'expired'
   where status = 'pending' and expires_at < now();
  get diagnostics n = row_count;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.alumni_post_opportunity(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    a public.alumni_profiles;
    v_id bigint;
    v_url text;
    v_section text;
begin
    if auth.uid() is null then raise exception 'signin_required' using errcode = '42501'; end if;
    select * into a from public.alumni_profiles where profile_id = auth.uid() and deleted_at is null;
    if a.id is null then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
    if a.status <> 'published' then raise exception 'not_verified' using errcode = '42501'; end if;

    v_url := nullif(trim(coalesce(p_payload->>'apply_url', '')), '');
    if v_url is null or v_url !~ '^https://[^\s]{4,250}$' then
        raise exception 'bad_url' using errcode = '23514';
    end if;
    v_section := coalesce(nullif(trim(coalesce(p_payload->>'section', '')), ''), 'jobs');
    if v_section not in ('jobs', 'career', 'scholarships_training') then
        raise exception 'bad_section' using errcode = '22000';
    end if;
    if char_length(trim(coalesce(p_payload->>'title', ''))) < 4
       or char_length(trim(coalesce(p_payload->>'org', ''))) < 2
       or char_length(trim(coalesce(p_payload->>'description', ''))) < 20 then
        raise exception 'too_short' using errcode = '22000';
    end if;

    insert into public.opportunities (
        section, title, org, kind, description, specialties, audience, conditions,
        opens_at, closes_at, apply_url, source_url, last_verified, status, alumni_id, created_by)
    values (
        v_section, trim(p_payload->>'title'), trim(p_payload->>'org'),
        nullif(trim(coalesce(p_payload->>'kind', '')), ''),
        trim(p_payload->>'description'),
        coalesce((select array_agg(t) from jsonb_array_elements_text(coalesce(p_payload->'specialties', '[]'::jsonb)) t), '{}'::text[]),
        nullif(trim(coalesce(p_payload->>'audience', '')), ''),
        nullif(trim(coalesce(p_payload->>'conditions', '')), ''),
        nullif(p_payload->>'opens_at', '')::date,
        nullif(p_payload->>'closes_at', '')::date,
        v_url, v_url, current_date, 'pending', a.id, auth.uid())
    returning id into v_id;

    return jsonb_build_object('ok', true, 'id', v_id, 'section', v_section, 'status', 'pending');
end $function$;

CREATE OR REPLACE FUNCTION public.community_my_link()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_me public.profiles; g public.community_groups; v_open int;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  select count(*) into v_open from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity;

  select * into g from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity
   order by seq
   limit 1;

  if g.id is null then
    return jsonb_build_object('ok', true, 'has_group', false, 'faculty', v_me.faculty,
                              'open_count', v_open);
  end if;
  return jsonb_build_object('ok', true, 'has_group', true, 'faculty', v_me.faculty,
    'label', g.label, 'seq', g.seq, 'invite_url', g.invite_url,
    'member_count', g.member_count, 'capacity', g.capacity, 'open_count', v_open);
end $function$;

CREATE OR REPLACE FUNCTION public.community_panel(p_faculty text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare j jsonb; k jsonb; p jsonb;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.kind, x.seq), '[]'::jsonb) into j
    from (select id, faculty, kind, seq, label, invite_url, capacity, member_count,
                 count_source, status, note, opened_at, updated_at
            from public.community_groups where faculty = p_faculty) x;
  select coalesce(jsonb_agg(to_jsonb(y)), '[]'::jsonb) into k
    from (select f.role, f.profile_id, pr.full_name, pr.email
            from public.faculty_group_admins f
            left join public.profiles pr on pr.id = f.profile_id
           where f.faculty = p_faculty) y;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.changed_at desc), '[]'::jsonb) into p
    from (select h.group_id, h.old_url, h.new_url, h.reason, h.changed_at
            from public.community_group_link_history h
            join public.community_groups g on g.id = h.group_id
           where g.faculty = p_faculty limit 50) z;
  return jsonb_build_object('faculty', p_faculty, 'groups', j, 'admins', k, 'link_history', p);
end $function$;

CREATE OR REPLACE FUNCTION public.community_create_group(p_faculty text, p_kind text, p_invite_url text, p_capacity smallint DEFAULT 1000, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_seq smallint; v_label text; v_id bigint; v_code text;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_kind not in ('students','admins') then raise exception 'bad_kind' using errcode='22000'; end if;
  -- قرار ٢ مفتوح: جروبات الطالبات مش بتتفتح غير لما المفتاح يتشغّل.
  if p_kind = 'students' and p_faculty like 'girls-%' and not public.switch_on('girls') then
    raise exception 'girls_groups_off' using errcode='22000';
  end if;

  if p_kind = 'admins'
     and exists (select 1 from public.community_groups
                  where faculty = p_faculty and kind = 'admins' and status <> 'archived') then
    raise exception 'admins_group_exists' using errcode = '22000';
  end if;

  select coalesce(max(seq), 0) + 1 into v_seq from public.community_groups
   where faculty = p_faculty and kind = p_kind;

  v_code := case p_faculty
    when 'boys-cairo' then 'SBC' when 'girls-cairo' then 'SGC'
    when 'boys-assiut' then 'SBA' else 'SGA' end;
  v_label := 'AZU-' || v_code || case when p_kind = 'admins' then '-ADMINS' else '-' || v_seq end;

  insert into public.community_groups
    (faculty, kind, seq, label, invite_url, capacity, note)
  values (p_faculty, p_kind, v_seq, v_label, p_invite_url, p_capacity,
          nullif(trim(coalesce(p_note,'')),''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'seq', v_seq, 'label', v_label);
end $function$;

CREATE OR REPLACE FUNCTION public.community_set_count(p_id bigint, p_count smallint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g public.community_groups; v_status text;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_count < 0 or p_count > g.capacity then raise exception 'bad_count' using errcode='22000'; end if;
  -- لما العدد ينزل تحت السعة، الجروب يرجع مفتوح تلقائيًا (لو مكانش موقوف).
  v_status := case when p_count >= g.capacity then 'full'
                   when g.status = 'full' then 'open'
                   else g.status end;
  update public.community_groups
     set member_count = p_count, status = v_status, count_source = 'manual',
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'member_count', p_count, 'status', v_status);
end $function$;

CREATE OR REPLACE FUNCTION public.community_group_status(p_id bigint, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g public.community_groups;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status not in ('open','full','paused','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if g.status = 'archived' and p_status <> 'archived' then
    raise exception 'archived_is_final' using errcode='22000';
  end if;
  update public.community_groups
     set status = p_status,
         archived_at = case when p_status = 'archived' then now() else archived_at end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $function$;

CREATE OR REPLACE FUNCTION public.community_rotate_link(p_id bigint, p_new_url text, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g public.community_groups;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_new_url = g.invite_url then raise exception 'same_url' using errcode='22000'; end if;
  insert into public.community_group_link_history (group_id, old_url, new_url, reason)
  values (g.id, g.invite_url, p_new_url, nullif(trim(coalesce(p_reason,'')),''));
  update public.community_groups
     set invite_url = p_new_url, updated_at = now(), updated_by = auth.uid(),
         status = case when status = 'full' then status else 'open' end
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.community_reorder(p_faculty text, p_kind text, p_ids bigint[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i smallint := 0; v_id bigint;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  foreach v_id in array p_ids loop
    i := i + 1;
    update public.community_groups set seq = i, updated_at = now()
     where id = v_id and faculty = p_faculty and kind = p_kind;
  end loop;
  return jsonb_build_object('ok', true, 'count', i);
end $function$;

CREATE OR REPLACE FUNCTION public.community_assign_admin(p_faculty text, p_profile_id uuid, p_role text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if p_role not in ('primary','backup') then raise exception 'bad_role' using errcode='22000'; end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;
  insert into public.faculty_group_admins (faculty, profile_id, role)
  values (p_faculty, p_profile_id, p_role)
  on conflict (faculty, role) do update
    set profile_id = excluded.profile_id, assigned_at = now(), assigned_by = auth.uid();
  return jsonb_build_object('ok', true, 'faculty', p_faculty, 'role', p_role);
end $function$;

CREATE OR REPLACE FUNCTION public.notif_activity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status = 'published' and coalesce(old.status,'') <> 'published' then
    perform public.notif_auto('activity.new', 'نشاط جديد: '||coalesce(new.title_ar, new.title_en, ''),
      '', '/activities', 'activities:'||new.id::text, new.faculty, null, null);
  end if;
  return new;
end $function$;

revoke all on function public.activity_save(jsonb) from public, anon;
grant execute on function public.activity_save(jsonb) to authenticated;

revoke all on function public.activity_status(bigint, text, text) from public, anon;
grant execute on function public.activity_status(bigint, text, text) to authenticated;

revoke all on function public.activity_reorder(text, text, bigint[]) from public, anon;
grant execute on function public.activity_reorder(text, text, bigint[]) to authenticated;

revoke all on function public.activity_join_request(bigint, text) from public, anon;
grant execute on function public.activity_join_request(bigint, text) to authenticated;

revoke all on function public.activity_join_cancel(bigint) from public, anon;
grant execute on function public.activity_join_cancel(bigint) to authenticated;

revoke all on function public.activity_join_decide(bigint, text, text) from public, anon;
grant execute on function public.activity_join_decide(bigint, text, text) to authenticated;

revoke all on function public.activity_join_list(bigint) from public, anon;
grant execute on function public.activity_join_list(bigint) to authenticated;

revoke all on function public.alumni_register(jsonb) from public, anon;
grant execute on function public.alumni_register(jsonb) to authenticated;

revoke all on function public.alumni_verify(text) from public, anon;
grant execute on function public.alumni_verify(text) to authenticated;

revoke all on function public.alumni_save(jsonb) from public, anon;
grant execute on function public.alumni_save(jsonb) to authenticated;

revoke all on function public.alumni_admin_review(bigint, text, text) from public, anon;
grant execute on function public.alumni_admin_review(bigint, text, text) to authenticated;

revoke all on function public.alumni_admin_add(jsonb) from public, anon;
grant execute on function public.alumni_admin_add(jsonb) to authenticated;

revoke all on function public.alumni_set_links(bigint, text, text) from public, anon;
grant execute on function public.alumni_set_links(bigint, text, text) to authenticated;

revoke all on function public.alumni_set_names(bigint, text, text) from public, anon;
grant execute on function public.alumni_set_names(bigint, text, text) to authenticated;

revoke all on function public.alumni_contact_request(bigint, text, text) from public, anon;
grant execute on function public.alumni_contact_request(bigint, text, text) to authenticated;

revoke all on function public.alumni_contact_decide(bigint, text, text) from public, anon;
grant execute on function public.alumni_contact_decide(bigint, text, text) to authenticated;

revoke all on function public.alumni_contact_list(bigint) from public, anon;
grant execute on function public.alumni_contact_list(bigint) to authenticated;

revoke all on function public.alumni_contacts_expire(text) from public, anon;
grant execute on function public.alumni_contacts_expire(text) to authenticated;

revoke all on function public.alumni_post_opportunity(jsonb) from public, anon;
grant execute on function public.alumni_post_opportunity(jsonb) to authenticated;

revoke all on function public.community_my_link() from public, anon;
grant execute on function public.community_my_link() to authenticated;

revoke all on function public.community_panel(text) from public, anon;
grant execute on function public.community_panel(text) to authenticated;

revoke all on function public.community_create_group(text, text, text, smallint, text) from public, anon;
grant execute on function public.community_create_group(text, text, text, smallint, text) to authenticated;

revoke all on function public.community_set_count(bigint, smallint) from public, anon;
grant execute on function public.community_set_count(bigint, smallint) to authenticated;

revoke all on function public.community_group_status(bigint, text) from public, anon;
grant execute on function public.community_group_status(bigint, text) to authenticated;

revoke all on function public.community_rotate_link(bigint, text, text) from public, anon;
grant execute on function public.community_rotate_link(bigint, text, text) to authenticated;

revoke all on function public.community_reorder(text, text, bigint[]) from public, anon;
grant execute on function public.community_reorder(text, text, bigint[]) to authenticated;

revoke all on function public.community_assign_admin(text, uuid, text) from public, anon;
grant execute on function public.community_assign_admin(text, uuid, text) to authenticated;

revoke all on function public.notif_activity() from public, anon;


-- ----------------------------------------------------------------------
-- ٩) دوال التابات (تكملة) — إشعار شخصي للخريج وللإدارة
-- ----------------------------------------------------------------------

-- إشعار شخصي لصاحب الملف لما حد يطلب يتواصل معاه.
-- نفس دالة alumni_contact_request بالحرف، وبس بتضيف إشعار لصاحب الملف بعد الحفظ.
-- notif_user موجودة على الحي من هجرة ٢٠٢٦-١٢-٠٩ (سقف ٢٠ إشعار شخصي في اليوم للمستخدم).
CREATE OR REPLACE FUNCTION public.alumni_contact_request(p_alumni_id bigint, p_purpose text, p_message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.alumni_profiles; v_today int; v_id bigint;
begin
  select * into a from public.alumni_profiles where id = p_alumni_id;
  if not found or a.status <> 'published' or a.deleted_at is not null then
    raise exception 'not_found' using errcode='P0002';
  end if;
  if not a.open_to_contact then raise exception 'not_open_to_contact' using errcode='22000'; end if;
  if a.profile_id = auth.uid() then raise exception 'self_request' using errcode='22000'; end if;

  select count(*) into v_today from public.alumni_contact_requests
   where from_profile_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 3 then raise exception 'too_many_requests' using errcode='22000'; end if;

  begin
    insert into public.alumni_contact_requests (alumni_id, from_profile_id, purpose, message)
    values (a.id, auth.uid(), p_purpose, trim(p_message))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'already_requested' using errcode='23505';
  end;

  /* صاحب الملف بس هو اللي بيوصله إشعار، ومفيش اسم الطالب في نص الإشعار. */
  if a.profile_id is not null then
    perform public.notif_user(a.profile_id, 'alumni.contact',
      'طلب تواصل جديد', 'حد طلب يتواصل معاك من دليل الخريجين. افتح تاب الخريجين ووافق أو ارفض.',
      '/alumni', 'alumni.contact:' || v_id::text);
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending',
                            'reaches_alumni_in_app', a.profile_id is not null);
end $function$;

revoke all on function public.alumni_contact_request(bigint, text, text) from public, anon;
grant execute on function public.alumni_contact_request(bigint, text, text) to authenticated;

-- خريج جديد سجّل: إشعار لكل مشرف كليته (scope=faculty, perms=full) ولكل السوبر أدمن.
-- المسودات اللي المشرف بضيفها بنفسه مش بتنبّه حد.
create or replace function public.notif_alumni_new()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record;
begin
  if new.status <> 'pending' then return new; end if;
  for r in
    select p.id from public.profiles p
     where p.role = 'admin'
        or exists (select 1 from public.admin_grants g
                    where lower(g.email) = lower(p.email)
                      and g.faculty = new.faculty
                      and g.scope = 'faculty' and g.perms = 'full')
  loop
    perform public.notif_user(r.id, 'alumni.signup', 'خريج جديد مستني الموافقة',
      coalesce(new.full_name, '') || ' سجّل في دليل الخريجين ومستني المراجعة.',
      '/admin', 'alumni.signup:' || new.id::text || ':' || r.id::text);
  end loop;
  return new;
end $$;

drop trigger if exists alumni_notify_admins on public.alumni_profiles;
create trigger alumni_notify_admins after insert on public.alumni_profiles
  for each row execute function public.notif_alumni_new();

revoke all on function public.notif_alumni_new() from public, anon;


-- ----------------------------------------------------------------------
-- ١٠) المشغّلات — دورة حياة المحتوى، الإشعار، الوقت، والسجل
-- ----------------------------------------------------------------------

drop trigger if exists activities_lifecycle on public.activities;
CREATE TRIGGER activities_lifecycle BEFORE INSERT OR UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION content_lifecycle_guard();
drop trigger if exists activities_notify on public.activities;
CREATE TRIGGER activities_notify AFTER UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION notif_activity();
drop trigger if exists activities_touch on public.activities;
CREATE TRIGGER activities_touch BEFORE UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION content_touch();
drop trigger if exists hist_activities on public.activities;
CREATE TRIGGER hist_activities AFTER INSERT OR DELETE OR UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION content_hist_trg();
drop trigger if exists alumni_lifecycle on public.alumni_profiles;
CREATE TRIGGER alumni_lifecycle BEFORE INSERT OR UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION content_lifecycle_guard();
drop trigger if exists alumni_touch on public.alumni_profiles;
CREATE TRIGGER alumni_touch BEFORE UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION content_touch();
drop trigger if exists hist_alumni on public.alumni_profiles;
CREATE TRIGGER hist_alumni AFTER INSERT OR DELETE OR UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION content_hist_trg();


-- ----------------------------------------------------------------------
-- ١١) العروض
-- ----------------------------------------------------------------------

create or replace view public.v_alumni_public as
SELECT id,
    full_name,
    faculty,
    department,
    grad_year,
    job_title,
    employer,
    city,
    country,
    linkedin_url,
    portfolio_url,
    open_to_mentoring,
    mentoring_topics,
    verification,
    visibility,
    dept_id,
    program_id,
    full_name_ar,
    full_name_en
   FROM alumni_profiles a
  WHERE status = 'published'::text AND deleted_at IS NULL AND (visibility = ANY (ARRAY['public'::text, 'members'::text])) AND switch_on('alumnidir'::text);

create or replace view public.v_alumni_opportunities as
SELECT o.id,
    o.title,
    o.org,
    o.kind,
    o.section,
    o.description,
    o.specialties,
    o.opens_at,
    o.closes_at,
    o.apply_url,
    o.source_url,
    o.last_verified,
    o.created_at,
    o.alumni_id,
    ap.full_name AS posted_by,
    o.status
   FROM opportunities o
     LEFT JOIN alumni_profiles ap ON ap.id = o.alumni_id
  WHERE o.alumni_id IS NOT NULL AND o.deleted_at IS NULL AND (o.status = ANY (ARRAY['published'::text, 'pending'::text])) AND (o.section = ANY (ARRAY['jobs'::text, 'career'::text, 'scholarships_training'::text])) AND (o.closes_at IS NULL OR o.closes_at >= CURRENT_DATE) AND switch_on('alumni'::text);

-- الحي عنده العرض ده بـ٢٢ عمود بالترتيب؛ إضافة alumni_id بتحشر عمود،
-- و create or replace مش بيسمح بكده. فبنمسحه ونعمله من الأول ونرجع نمنحه.
-- الأعمدة مكتوبة بالاسم مش o.*، عشان أي عمود جديد على opportunities بعد كده
-- مايغيّرش شكل العرض ولا ترتيبه من غير ما حد ياخد باله.
drop view if exists public.opportunities_live;

create view public.opportunities_live
with (security_invoker = on) as
select
    id, created_at, updated_at, created_by, section, title, org, kind, description,
    specialties, audience, conditions, opens_at, closes_at, apply_url, source_url,
    last_verified, status, deleted_at, deleted_by,
    o.alumni_id,
    public.opp_state(o.opens_at, o.closes_at) as state,
    (o.closes_at - ((now() at time zone 'Africa/Cairo')::date)) as days_left
from public.opportunities o
where o.status = 'published' and o.deleted_at is null;
grant select on public.opportunities_live to anon, authenticated;


-- ----------------------------------------------------------------------
-- ١٢) الصلاحيات على التابات والعروض (مفيش قراءة للزوار)
-- ----------------------------------------------------------------------

revoke all on public.activity_committees from anon;
revoke all on public.activity_committees from public;
grant select on public.activity_committees to authenticated;

revoke all on public.activities from anon;
revoke all on public.activities from public;
grant select on public.activities to authenticated;

revoke all on public.activity_join_requests from anon;
revoke all on public.activity_join_requests from public;
grant select on public.activity_join_requests to authenticated;

revoke all on public.alumni_profiles from anon;
revoke all on public.alumni_profiles from public;
grant select on public.alumni_profiles to authenticated;

revoke all on public.alumni_contact_requests from anon;
revoke all on public.alumni_contact_requests from public;
grant select on public.alumni_contact_requests to authenticated;

revoke all on public.community_groups from anon;
revoke all on public.community_groups from public;
grant select on public.community_groups to authenticated;

revoke all on public.community_group_link_history from anon;
revoke all on public.community_group_link_history from public;
grant select on public.community_group_link_history to authenticated;

revoke all on public.faculty_group_admins from anon;
revoke all on public.faculty_group_admins from public;
grant select on public.faculty_group_admins to authenticated;

revoke all on public.v_alumni_public from public;
grant select on public.v_alumni_public to anon, authenticated;

revoke all on public.v_alumni_opportunities from anon;
revoke all on public.v_alumni_opportunities from public;
grant select on public.v_alumni_opportunities to authenticated;


-- ----------------------------------------------------------------------
-- ١٣) مفاتيح تشغيل الأقسام
-- ----------------------------------------------------------------------

insert into public.site_switches (key, enabled, updated_at)
values ('activities', true, now()),
       ('community',  true, now()),
       ('alumni',     true, now()),
       ('alumnidir',  false, now()),
       ('girls',      true, now())
on conflict (key) do nothing;


-- ----------------------------------------------------------------------
-- ١٤) تحقق بعد التنفيذ
-- ----------------------------------------------------------------------

select
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and c.relname in ('activity_committees','activities','activity_join_requests','alumni_profiles',
                        'alumni_contact_requests','community_groups','community_group_link_history','faculty_group_admins')) as tables_8,
  (select count(*) from pg_views where schemaname = 'public'
      and viewname in ('v_alumni_public','v_alumni_opportunities','opportunities_live')) as views_3,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('switch_on','my_faculty','is_faculty_group_admin','can_create_content',
                        'can_review_content','can_own_content','activity_save','activity_status','activity_reorder',
                        'activity_join_request','activity_join_cancel','activity_join_decide','activity_join_list',
                        'alumni_register','alumni_verify','alumni_save','alumni_admin_review','alumni_contact_request',
                        'alumni_contact_decide','alumni_contact_list','alumni_contacts_expire','alumni_post_opportunity',
                        'community_my_link','community_panel','community_create_group','community_set_count',
                        'community_group_status','community_rotate_link','community_reorder','community_assign_admin',
                        'notif_activity','content_lifecycle_guard','alumni_admin_add','alumni_set_links','alumni_set_names','notif_alumni_new',
                        'home_stats','handle_new_user')) as functions_38,
  (select count(*) from pg_policies where schemaname = 'public'
      and tablename in ('activity_committees','activities','activity_join_requests','alumni_profiles',
                        'alumni_contact_requests','community_groups','community_group_link_history','faculty_group_admins')) as policies_9,
  (select count(*) from public.site_switches where key in ('activities','community','alumni','alumnidir','girls')) as switches_5,
  (select count(*) from pg_trigger t where not t.tgisinternal
      and t.tgrelid in (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                        where n.nspname = 'public' and c.relname in ('activities','alumni_profiles'))) as triggers_8,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'account_kind') as account_kind_col;


commit;


-- ======================================================================
-- ملحق ما قبل الإطلاق (١٥ ديسمبر) — إصلاحان لازم ينفذوا بعد المايغريشن
-- مصدرهم: 2026-12-15-prelive-fixes.sql من صاحب التصميم
-- ١) الزائر يقدر يقرا دليل الخريجين: grant execute على switch_on للـanon
-- ٢) زرار الرفض في تاب الخريجين: draft → rejected بقى مسموح
-- ======================================================================

-- Pre-launch fixes, 15 Dec 2026
-- 1) The alumni directory has to open for a visitor who is not signed in.
--    v_alumni_public calls switch_on('alumnidir'); the view is granted to anon
--    but the function was revoked from anon, so an anonymous read failed with
--    42501 permission denied for function switch_on. switch_on only reads a
--    boolean from site_switches, so anon may execute it.
-- 2) The Reject button on a draft graduate row did nothing but show an error:
--    the lifecycle guard allowed draft -> pending/published/archived only, so
--    draft -> rejected raised bad_transition and the row stayed in the review
--    queue. A draft can now be rejected, which is what the button offers.

begin;

grant execute on function public.switch_on(text) to anon;

do $fix$
declare d text;
begin
  d := pg_get_functiondef('public.content_lifecycle_guard()'::regprocedure);
  if position('''pending'',''published'',''archived''' in d) > 0 then
    d := replace(d,
      '''pending'',''published'',''archived''',
      '''pending'',''published'',''rejected'',''archived''');
    execute d;
  end if;
end $fix$;

commit;

-- verification (run separately)
-- select has_function_privilege('anon','public.switch_on(text)','EXECUTE') as anon_can_read_switch;
-- select pg_get_functiondef('public.content_lifecycle_guard()'::regprocedure) like '%''pending'',''published'',''rejected'',''archived''%' as draft_can_be_rejected;

-- ======================================================================
-- ملحق ١٨ (١٥ ديسمبر، مساءً) — بلاغ لينك جروب الواتساب
-- مصدره: 2026-12-15-community-report-link.sql من صاحب التصميم
-- زرار «اللينك مش شغال» بقى بلاغ على الجروب نفسه. ٣ بلاغات من ٣ حسابات
-- مختلفة في ٢٤ ساعة تقفل الجروب (status = full) واللي بعده يظهر للطلبة،
-- ومشرفي جروبات الكلية بيوصلهم إشعار.
-- لازم يتنفذ بعد المايغريشن: بيعتمد على community_groups و
-- is_faculty_group_admin اللي بيتعملوا فوق.
-- ======================================================================

-- Community: a report tied to one WhatsApp group.
-- One report per account per group per day. Three reports from three different
-- accounts within 24 hours close the group (status = full), which makes the next
-- open group show to students automatically, and notify the faculty group admins.
-- Everything is free and in-platform: the site never talks to WhatsApp, so the
-- member count stays what the faculty supervisor types.

begin;

create table if not exists public.community_group_reports (
    id bigint generated always as identity primary key,
    group_id bigint not null references public.community_groups(id) on delete cascade,
    reporter_id uuid not null,
    faculty text not null,
    note text,
    report_day date not null default (now() at time zone 'utc')::date,
    created_at timestamp with time zone not null default now()
);

create unique index if not exists cgr_one_per_day
    on public.community_group_reports (group_id, reporter_id, report_day);
create index if not exists cgr_group_time_idx
    on public.community_group_reports (group_id, created_at desc);

alter table public.community_group_reports enable row level security;

drop policy if exists cgr_read on public.community_group_reports;
create policy cgr_read on public.community_group_reports for select to authenticated
  using (public.is_faculty_group_admin(faculty) or public.is_super());

create or replace function public.community_report_link(p_id bigint, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_me public.profiles; g public.community_groups; n int; v_closed boolean := false;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if g.faculty is distinct from v_me.faculty then raise exception 'forbidden' using errcode='42501'; end if;
  if g.status <> 'open' then
    return jsonb_build_object('ok', true, 'already_closed', true, 'reports', 0, 'closed', false);
  end if;

  insert into public.community_group_reports (group_id, reporter_id, faculty, note)
  values (p_id, v_me.id, g.faculty, nullif(btrim(coalesce(p_note, '')), ''))
  on conflict (group_id, reporter_id, report_day) do nothing;
  if not found then
    raise exception 'already_reported_today' using errcode='23505';
  end if;

  select count(distinct reporter_id) into n
    from public.community_group_reports
   where group_id = p_id and created_at > now() - interval '24 hours';

  if n >= 3 then
    update public.community_groups
       set status = 'full', updated_at = now(), updated_by = auth.uid()
     where id = p_id and status = 'open';
    if found then
      v_closed := true;
      perform public.notif_user(
        f.profile_id,
        'group_full',
        'جروب واتساب اتملى',
        'الجروب ' || g.label || ' اتقفل بعد ' || n::text || ' بلاغات من حسابات مختلفة في ٢٤ ساعة. الطلبة بيشوفوا الجروب اللي بعده دلوقتي.',
        '/admin',
        'group_full:' || p_id::text || ':' || f.profile_id::text
      )
      from public.faculty_group_admins f
      where f.faculty = g.faculty;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'reports', n, 'closed', v_closed, 'already_closed', false);
end $fn$;

-- The student page needs the group id to report that one group.
create or replace function public.community_my_link()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_me public.profiles; g public.community_groups; v_open int;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  select count(*) into v_open from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity;

  select * into g from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity
   order by seq
   limit 1;

  if g.id is null then
    return jsonb_build_object('ok', true, 'has_group', false, 'faculty', v_me.faculty,
                              'open_count', v_open);
  end if;
  return jsonb_build_object('ok', true, 'has_group', true, 'faculty', v_me.faculty,
    'id', g.id, 'label', g.label, 'seq', g.seq, 'invite_url', g.invite_url,
    'member_count', g.member_count, 'capacity', g.capacity, 'open_count', v_open);
end $fn$;

revoke all on function public.community_my_link() from public, anon;
grant execute on function public.community_my_link() to authenticated;

revoke all on function public.community_report_link(bigint, text) from public, anon;
grant execute on function public.community_report_link(bigint, text) to authenticated;

commit;

-- ======================================================================
-- ملحق ١٩ (١٥ ديسمبر، آخر الليل) — تشغيل الجروب بيرجّعه مفتوح لوحده
-- مصدره: 2026-12-15-community-report-reopen.sql من صاحب التصميم
-- بيعيد تعريف community_group_status (تشغيل الجروب بيمسح بلاغات اليوم، ولو
-- العدد واقف على السعة بينزّله واحد عشان الطلبة يشوفوه تاني) وcommunity_panel
-- (كل جروب بقى جاي معاه عدد بلاغات الـ٢٤ ساعة).
-- لازم يتنفذ بعد ملحق ١٨: بيمسح من community_group_reports.
-- ======================================================================

-- Community, follow-up to 2026-12-15-community-report-link.sql
-- 1) Reopening a group works on its own: it clears today's reports and, when the
--    member count sits at the capacity, lowers it one below so students see the
--    group again straight away. The answer says what it changed.
-- 2) The panel shows how many reports a group has in the last 24 hours.

begin;

create or replace function public.community_group_status(p_id bigint, p_status text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare g public.community_groups; v_count smallint; v_cleared int := 0; v_lowered boolean := false;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status not in ('open','full','paused','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if g.status = 'archived' and p_status <> 'archived' then
    raise exception 'archived_is_final' using errcode='22000';
  end if;

  if p_status = 'open' then
    /* A group that comes back is not shielded by the reports that closed it. */
    delete from public.community_group_reports r
     where r.group_id = p_id and r.report_day = (now() at time zone 'utc')::date;
    get diagnostics v_cleared = row_count;
    v_count := g.member_count;
    if v_count >= g.capacity then
      v_count := greatest(g.capacity - 1, 0)::smallint;
      v_lowered := true;
    end if;
    update public.community_groups
       set status = 'open', member_count = v_count,
           updated_at = now(), updated_by = auth.uid()
     where id = p_id;
    return jsonb_build_object('ok', true, 'id', p_id, 'status', 'open',
                              'member_count', v_count, 'count_lowered', v_lowered,
                              'reports_cleared', v_cleared);
  end if;

  update public.community_groups
     set status = p_status,
         archived_at = case when p_status = 'archived' then now() else archived_at end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status,
                            'member_count', g.member_count, 'count_lowered', false,
                            'reports_cleared', 0);
end $fn$;

create or replace function public.community_panel(p_faculty text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare j jsonb; k jsonb; p jsonb;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.kind, x.seq), '[]'::jsonb) into j
    from (select g.id, g.faculty, g.kind, g.seq, g.label, g.invite_url, g.capacity,
                 g.member_count, g.count_source, g.status, g.note, g.opened_at, g.updated_at,
                 (select count(distinct r.reporter_id) from public.community_group_reports r
                   where r.group_id = g.id and r.created_at > now() - interval '24 hours') as report_count
            from public.community_groups g where g.faculty = p_faculty) x;
  select coalesce(jsonb_agg(to_jsonb(y)), '[]'::jsonb) into k
    from (select f.role, f.profile_id, pr.full_name, pr.email
            from public.faculty_group_admins f
            left join public.profiles pr on pr.id = f.profile_id
           where f.faculty = p_faculty) y;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.changed_at desc), '[]'::jsonb) into p
    from (select h.group_id, h.old_url, h.new_url, h.reason, h.changed_at
            from public.community_group_link_history h
            join public.community_groups g on g.id = h.group_id
           where g.faculty = p_faculty limit 50) z;
  return jsonb_build_object('faculty', p_faculty, 'groups', j, 'admins', k, 'link_history', p);
end $fn$;

revoke all on function public.community_group_status(bigint, text) from public, anon;
grant execute on function public.community_group_status(bigint, text) to authenticated;

revoke all on function public.community_panel(text) from public, anon;
grant execute on function public.community_panel(text) to authenticated;

commit;

-- ======================================================================
-- ملحق ٢٤ — حفظ عروض الطلاب في الحساب (مخزن deck-assets + جدولين)
-- مصدره: 2026-12-16-deck-assets.sql من شغل الأدوات
-- مخزن خاص (صور بس، ٣ ميجا للملف، ٢٠ صورة للطالب)، جدولين decks/deck_assets
-- بـRLS على صاحب الصف، وسقف ٢٥٦ ك.ب لبيانات العرض و٢٠٠ حرف للعنوان.
-- مستقل عن المايغريشن: محتاج بس profiles وstorage، فترتيبه معاهم مش مهم.
-- ======================================================================

-- =====================================================================
-- AZU Science — حفظ عروض الطلبة في الحساب: مخزن خاص + جدولين
-- Student deck saving: private storage bucket + two tables.
-- ---------------------------------------------------------------------
-- إضافي وآمن لإعادة التنفيذ: كل خطوة إما create ... if not exists أو
-- drop ... if exists قبل الإنشاء. مفيش أي لمس لجدول موجود ولا لأي مصفوفة
-- صلاحيات، ومفيش أي قراءة عامة: المخزن خاص والوصول للمالك بس.
--
-- سقف الصور (٢٠ صورة لكل طالب) مفروض في مكانين:
--   ١) trigger على جدول الصور — بيمنع الصف رقم ٢١.
--   ٢) سياسة الرفع على المخزن نفسه — بتمنع الملف رقم ٢١ حتى لو العميل رفع
--      ملفات من غير ما يكتب صفوف. الاتنين بيقروا نفس الرقم.
-- وسقف حجم بيانات العرض الواحد في الجدول ٢٥٦ كيلوبايت (العرض من غير صور
-- بيبقى عشرات الكيلوبايت، فالسقف واسع ومش بيضايق حد).
--
-- التراجع الكامل: db/2026-12-16-deck-assets-ROLLBACK.sql
-- =====================================================================

begin;

-- ----------------------------------------------------------------------
-- ١) المخزن — خاص (public = false)، حد ٣ ميجا للملف، صور بس
-- ----------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deck-assets', 'deck-assets', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------
-- ٢) عدّاد ملفات الطالب في المخزن — security definer عشان يقرا كل ملفات
--    المجلد من غير ما يدخل في سياسة القراءة نفسها (منعًا للدوران)
-- ----------------------------------------------------------------------
create or replace function public.deck_storage_used() returns integer
language sql
stable
security definer
set search_path = public, storage
as $$
    select count(*)::int
      from storage.objects o
     where o.bucket_id = 'deck-assets'
       and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;

revoke all on function public.deck_storage_used() from public;
grant execute on function public.deck_storage_used() to authenticated;

-- ----------------------------------------------------------------------
-- ٣) سياسات المخزن — كل طالب يقرا ويكتب جوه مجلد <معرّفه> وبس،
--    والرفع ممنوع بعد ٢٠ ملف
--    المسار: <user_id>/<deck_id>/<asset_id>.jpg
-- ----------------------------------------------------------------------
drop policy if exists deck_obj_read on storage.objects;
create policy deck_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists deck_obj_insert on storage.objects;
create policy deck_obj_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'deck-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.deck_storage_used() < 20
  );

drop policy if exists deck_obj_update on storage.objects;
create policy deck_obj_update on storage.objects for update to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists deck_obj_delete on storage.objects;
create policy deck_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------
-- ٤) جدول العروض — العرض نفسه (الإعدادات والشرائح) كـ jsonb
-- ----------------------------------------------------------------------
create table if not exists public.decks (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    title text not null default '',
    data jsonb not null,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    constraint decks_title_len check (char_length(title) <= 200),
    constraint decks_data_size check (length(data::text) <= 262144)
);

create index if not exists decks_user_updated_idx on public.decks (user_id, updated_at desc);

-- ----------------------------------------------------------------------
-- ٥) جدول صور العروض — مرجع لكل صورة في المخزن (بلا محتوى في الداتابيز)
-- ----------------------------------------------------------------------
create table if not exists public.deck_assets (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    deck_id uuid references public.decks(id) on delete cascade,
    path text not null unique,
    bytes integer not null default 0 check (bytes >= 0),
    created_at timestamp with time zone not null default now()
);

create index if not exists deck_assets_user_idx on public.deck_assets (user_id);

-- ----------------------------------------------------------------------
-- ٦) الحد: ٢٠ صورة لكل طالب (تُحسب على الصفوف، والقراءة محصورة بالـRLS
--    على صفوف المستخدم نفسه، فالعدّ صحيح مهما كان العميل)
-- ----------------------------------------------------------------------
create or replace function public.deck_asset_cap() returns trigger
language plpgsql
set search_path = public
as $$
declare n integer;
begin
    select count(*) into n from public.deck_assets where user_id = new.user_id;
    if n >= 20 then
        raise exception 'deck_asset_cap' using errcode = 'check_violation';
    end if;
    return new;
end $$;

drop trigger if exists deck_assets_cap on public.deck_assets;
create trigger deck_assets_cap before insert on public.deck_assets
  for each row execute function public.deck_asset_cap();

-- ----------------------------------------------------------------------
-- ٧) updated_at بيتحدّث لوحده مع أي تعديل على العرض
-- ----------------------------------------------------------------------
create or replace function public.decks_touch() returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end $$;

drop trigger if exists decks_touch on public.decks;
create trigger decks_touch before update on public.decks
  for each row execute function public.decks_touch();

-- ----------------------------------------------------------------------
-- ٨) الصلاحيات — للمسجلين بس، ومفيش أي وصول لغير المسجلين
-- ----------------------------------------------------------------------
revoke all on public.decks from anon;
revoke all on public.deck_assets from anon;
grant select, insert, update, delete on public.decks to authenticated;
grant select, insert, update, delete on public.deck_assets to authenticated;

-- ----------------------------------------------------------------------
-- ٩) RLS — كل طالب بيشوف ويعدّل صفوفه هو بس
-- ----------------------------------------------------------------------
alter table public.decks enable row level security;
alter table public.deck_assets enable row level security;

drop policy if exists decks_own on public.decks;
create policy decks_own on public.decks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists deck_assets_own on public.deck_assets;
create policy deck_assets_own on public.deck_assets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

commit;

-- إعادة التنفيذ الآمنة: القيود دي جوّه create table، فلو الجدول موجود بالفعل
-- مش بتتضاف. البلوك ده بيضيفها لو ناقصة (نفس اللي اتعمل على التجريبي).
begin;
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.decks'::regclass and conname='decks_title_len') then
    alter table public.decks add constraint decks_title_len check (char_length(title) <= 200);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.decks'::regclass and conname='decks_data_size') then
    alter table public.decks add constraint decks_data_size check (length(data::text) <= 262144);
  end if;
end $$;
commit;

