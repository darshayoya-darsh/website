-- تراجع كامل عن تغييرات 2026-12-18 على قاعدة الحي.
-- كل التغييرات إضافية، فالتراجع = إسقاط ما أُضيف فقط، بترتيب معاكس للتنفيذ. مفيش صفوف قديمة اتلمست.
-- ملاحظات:
--  * profiles.account_type فيه باك-فيل (كل الصفوف بقت 'student'). التراجع بيسقط العمود، فالباك-فيل بيروح معاه.
--  * الجوبين بيتشالوا بالاسم من cron.job قبل إسقاط الدالتين، وإلا الجوب يفضل شغال ويضرب خطأ كل يوم.
--  * bucket sample-suggestions بيتشال بس لو فاضي؛ لو فيه ملفات امسحها من اللوحة الأول.

-- ١٧ و١٦) وقف جوبات الـcron بالاسم
do $$
begin
  if exists (select 1 from cron.job where jobname = 'azu-scholarship-reminders') then
    perform cron.unschedule('azu-scholarship-reminders');
  end if;
  if exists (select 1 from cron.job where jobname = 'azu-exam-reminders') then
    perform cron.unschedule('azu-exam-reminders');
  end if;
end $$;

-- ١٥ و١٤) دوال التذكيرات
drop function if exists public.auto_scholarship_reminders();
drop function if exists public.auto_exam_reminders();

-- ١٣) عمود المنح
alter table public.scholarships drop column if exists deadline_on;

-- ١٢) student_activity
drop table if exists public.student_activity cascade;

-- ١١) classmate_notes + classmates()
drop function if exists public.classmates();
drop table if exists public.classmate_notes cascade;

-- ١٠) dict_set_linkable
drop function if exists public.dict_set_linkable(bigint, boolean);

-- ٩) admin_file_move
drop function if exists public.admin_file_move(bigint, text, text, smallint);

-- ٨) دوال وجدول مشاركة الملفات
drop function if exists public.file_share_revoke(text);
drop function if exists public.file_share_open(text);
drop function if exists public.file_share_create(bigint, int);
drop table if exists public.file_share_links cascade;

-- ٧) search_misses
drop table if exists public.search_misses cascade;

-- ٦) grade_scale
drop table if exists public.grade_scale cascade;

-- ٥) has_section
drop function if exists public.has_section(text, text);

-- ٤) admin_grants: إرجاع الشرط القديم قبل إسقاط العمودين
alter table public.admin_grants drop constraint if exists admin_grants_scope_check;
alter table public.admin_grants add constraint admin_grants_scope_check
  check (scope in ('super', 'faculty', 'track', 'cohort'));
alter table public.admin_grants drop column if exists item;
alter table public.admin_grants drop column if exists section;

-- ٣) sample_suggestions + bucket
drop table if exists public.sample_suggestions cascade;
delete from storage.buckets b
 where b.id = 'sample-suggestions'
   and not exists (select 1 from storage.objects o where o.bucket_id = 'sample-suggestions');

-- ٢) site_dict.linkable
alter table public.site_dict drop column if exists linkable;

-- ١) profiles.account_type
alter table public.profiles drop constraint if exists profiles_account_type_check;
alter table public.profiles drop column if exists account_type;
