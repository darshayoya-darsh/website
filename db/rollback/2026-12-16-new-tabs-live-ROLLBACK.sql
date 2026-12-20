-- =====================================================================
-- AZU Science — تراجع هجرة تابات: الأنشطة · المجتمع · الخريجين
-- ROLLBACK for db/2026-12-16-new-tabs-live.sql
-- ---------------------------------------------------------------------
-- بيمسح كل حاجة الهجرة دي ضافتها، وبيرجّع opportunities_live لتعريفه القديم
-- وحارس حالة opportunities لـ (published, hidden). مش بيلمس أي حاجة قديمة
-- تانية: لا admin_grants صلاحيات، ولا سياسات، ولا جداول موجودة.
--
-- تحذير واحد مقصود: بوستات الخريجين اللي لسه pending بتتمسح، لأنها الحاجة
-- الوحيدة اللي مش ممكن تعيش بعد ما عمود alumni_id يتمسح.
-- =====================================================================

begin;


-- ----------------------------------------------------------------------
-- ١) العروض — نمسح التلاتة، وopportunities_live يرجع في الآخر
-- ----------------------------------------------------------------------

drop view if exists public.v_alumni_opportunities;
drop view if exists public.v_alumni_public;
drop view if exists public.opportunities_live;


-- ----------------------------------------------------------------------
-- ٢) opportunities — نمسح بوستات الخريجين المعلّقة ونرجّع الحارس القديم
-- ----------------------------------------------------------------------

delete from public.opportunities where status = 'pending' and alumni_id is not null;

alter table public.opportunities drop column if exists alumni_id;
alter table public.alumni_profiles drop column if exists dept_id;
alter table public.alumni_profiles drop column if exists program_id;
alter table public.alumni_profiles drop column if exists full_name_ar;
alter table public.alumni_profiles drop column if exists full_name_en;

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
  add constraint opportunities_status_check check (status in ('published', 'hidden'));

create or replace view public.opportunities_live
with (security_invoker = on) as
select
    id, created_at, updated_at, created_by, section, title, org, kind, description,
    specialties, audience, conditions, opens_at, closes_at, apply_url, source_url,
    last_verified, status, deleted_at, deleted_by,
    public.opp_state(opens_at, closes_at) as state,
    (closes_at - ((now() at time zone 'Africa/Cairo')::date)) as days_left
from public.opportunities o
where o.status = 'published' and o.deleted_at is null;
grant select, insert, update, delete on public.opportunities_live to anon, authenticated;


-- ----------------------------------------------------------------------
-- ٣) الجداول — ٨ جداول (السياسات والفهارس بتروح معاها)
-- ----------------------------------------------------------------------

drop table if exists public.activity_join_requests;
drop table if exists public.activities;
drop table if exists public.activity_committees;
drop table if exists public.alumni_contact_requests;
drop table if exists public.alumni_profiles;
drop table if exists public.community_group_link_history;
drop table if exists public.community_groups;
drop table if exists public.faculty_group_admins;


-- ----------------------------------------------------------------------
-- ٤) الدوال — ٣٢ دالة
-- ----------------------------------------------------------------------

drop function if exists public.activity_save(jsonb);
drop function if exists public.activity_status(bigint, text, text);
drop function if exists public.activity_reorder(text, text, bigint[]);
drop function if exists public.activity_join_request(bigint, text);
drop function if exists public.activity_join_cancel(bigint);
drop function if exists public.activity_join_decide(bigint, text, text);
drop function if exists public.activity_join_list(bigint);
drop function if exists public.alumni_register(jsonb);
drop function if exists public.alumni_verify(text);
drop function if exists public.alumni_save(jsonb);
drop function if exists public.alumni_admin_review(bigint, text, text);
drop function if exists public.alumni_admin_add(jsonb);
drop function if exists public.alumni_set_links(bigint, text, text);
drop function if exists public.alumni_set_names(bigint, text, text);
drop function if exists public.alumni_contact_request(bigint, text, text);
drop function if exists public.alumni_contact_decide(bigint, text, text);
drop function if exists public.alumni_contact_list(bigint);
drop function if exists public.alumni_contacts_expire(text);
drop function if exists public.alumni_post_opportunity(jsonb);
drop function if exists public.community_my_link();
drop function if exists public.community_panel(text);
drop function if exists public.community_create_group(text, text, text, smallint, text);
drop function if exists public.community_set_count(bigint, smallint);
drop function if exists public.community_group_status(bigint, text);
drop function if exists public.community_rotate_link(bigint, text, text);
drop function if exists public.community_reorder(text, text, bigint[]);
drop function if exists public.community_assign_admin(text, uuid, text);
drop function if exists public.notif_activity();
drop function if exists public.content_lifecycle_guard();
drop function if exists public.can_own_content(text, uuid);
drop function if exists public.can_review_content(text, text, text, smallint);
drop function if exists public.can_create_content(text, text, text, smallint);
drop function if exists public.is_faculty_group_admin(text);
drop function if exists public.my_faculty();
drop function if exists public.switch_on(text);
drop function if exists public.notif_alumni_new();

-- الإشعارات اللي الهجرة دي ولّدتها
delete from public.notifications where event_key in ('alumni.contact','alumni.signup');


-- ----------------------------------------------------------------------
-- ٥) profiles — نشيل نوع الحساب ونرجّع الدوال القديمة
-- ----------------------------------------------------------------------

create or replace function public.home_stats()
returns jsonb language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'faculties', (select count(distinct faculty) from public.academic_courses),
        'departments', (select count(distinct dept) from public.academic_courses),
        'programs', (select count(*) from public.program_settings),
        'students', (select count(*) from public.profiles where role = 'student')
    );
$$;
grant execute on function public.home_stats() to anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'student');
  return new;
end $$;

alter table public.profiles drop constraint if exists profiles_account_kind_chk;
alter table public.profiles drop column if exists account_kind;


-- ----------------------------------------------------------------------
-- ٦) admin_grants — نشيل العمودين اللي الهجرة ضافتها
-- ----------------------------------------------------------------------

alter table public.admin_grants drop column if exists can_create;
alter table public.admin_grants drop column if exists can_review;


-- ----------------------------------------------------------------------
-- ٧) مفاتيح التشغيل اللي الهجرة ضافتها (بس اللي محدش غيّرها بعد كده)
-- ----------------------------------------------------------------------

delete from public.site_switches
 where key in ('activities','community','alumni','alumnidir','girls')
   and updated_by is null;


-- ----------------------------------------------------------------------
-- ٨) تحقق بعد التراجع
-- ----------------------------------------------------------------------

select
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and c.relname in ('activity_committees','activities','activity_join_requests','alumni_profiles',
                        'alumni_contact_requests','community_groups','community_group_link_history','faculty_group_admins')) as tables_0,
  (select count(*) from pg_views where schemaname = 'public'
      and viewname in ('v_alumni_public','v_alumni_opportunities')) as views_0,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('switch_on','my_faculty','is_faculty_group_admin','can_create_content','can_review_content',
                        'can_own_content','activity_save','activity_status','activity_reorder','activity_join_request',
                        'activity_join_cancel','activity_join_decide','activity_join_list','alumni_register','alumni_verify',
                        'alumni_save','alumni_admin_review','alumni_contact_request','alumni_contact_decide',
                        'alumni_contact_list','alumni_contacts_expire','alumni_post_opportunity','community_my_link',
                        'community_panel','community_create_group','community_set_count','community_group_status',
                        'community_rotate_link','community_reorder','community_assign_admin','notif_activity','content_lifecycle_guard',
                        'alumni_admin_add','alumni_set_links','alumni_set_names','notif_alumni_new')) as functions_0,
  (select count(*) from information_schema.columns where table_schema = 'public'
      and table_name = 'admin_grants' and column_name in ('can_create','can_review')) as admin_grant_cols_0,
  (select count(*) from information_schema.columns where table_schema = 'public'
      and table_name = 'opportunities' and column_name = 'alumni_id') as opp_alumni_id_0;


commit;


-- ======================================================================
-- ملحق تراجع إصلاحات ما قبل الإطلاق — ينفذ مع الـROLLBACK
-- ======================================================================

-- Rollback of 2026-12-15-prelive-fixes.sql
begin;
revoke execute on function public.switch_on(text) from anon;
do $fix$
declare d text;
begin
  d := pg_get_functiondef('public.content_lifecycle_guard()'::regprocedure);
  if position('''pending'',''published'',''rejected'',''archived''' in d) > 0 then
    d := replace(d,
      '''pending'',''published'',''rejected'',''archived''',
      '''pending'',''published'',''archived''');
    execute d;
  end if;
end $fix$;
commit;

-- ======================================================================
-- تراجع ملحق ١٨ — ينفذ مع الـROLLBACK
-- ======================================================================
begin;
drop function if exists public.community_report_link(bigint, text);
drop table if exists public.community_group_reports;
commit;

-- ======================================================================
-- تراجع ملحق ١٩ — مفيش أوامر هنا بقصد (زي ملف المصمم): مفيش حاجة بتتشال،
-- والـROLLBACK الكامل بيرجّع الدالتين لأصلهما لأنه بيوقع الدوال كلها.
-- ======================================================================

-- ======================================================================
-- تراجع ملحق ٢٤ — مخزن العروض وجداولها
-- ======================================================================
-- =====================================================================
-- تراجع كامل عن db/2026-12-16-deck-assets.sql
-- بيمسح الجدولين وسياسات المخزن، وبيمسح المخزن نفسه لو فاضي.
-- لو فيه صور مرفوعة، المخزن بيتقفل للمستخدمين وبيفضل موجود لحد ما يتفش
-- من لوحة التخزين — مش بنمسح ملفات طلبة تلقائيًا.
-- =====================================================================

begin;

drop policy if exists deck_assets_own on public.deck_assets;
drop policy if exists decks_own on public.decks;

drop trigger if exists deck_assets_cap on public.deck_assets;
drop trigger if exists decks_touch on public.decks;
drop function if exists public.deck_asset_cap();
drop function if exists public.deck_storage_used();
drop function if exists public.decks_touch();

drop table if exists public.deck_assets;
drop table if exists public.decks;

drop policy if exists deck_obj_read on storage.objects;
drop policy if exists deck_obj_insert on storage.objects;
drop policy if exists deck_obj_update on storage.objects;
drop policy if exists deck_obj_delete on storage.objects;

delete from storage.buckets b
 where b.id = 'deck-assets'
   and not exists (select 1 from storage.objects o where o.bucket_id = 'deck-assets');

commit;
