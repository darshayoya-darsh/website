-- تراجع كامل عن تغييرات 2026-12-18 على قاعدة الحي.
-- كل التغييرات إضافية، فالتراجع = إسقاط ما أُضيف فقط. مفيش صفوف قديمة اتلمست.
-- ملاحظة: profiles.account_type فيه باك-فيل (كل الصفوف بقت 'student') — التراجع بيسقط العمود فقط.

drop table if exists public.student_activity cascade;
drop table if exists public.classmate_notes cascade;
drop function if exists public.classmates();
drop function if exists public.dict_set_linkable(bigint, boolean);
drop function if exists public.admin_file_move(bigint, text, text, smallint);
drop function if exists public.file_share_open(text);
drop function if exists public.file_share_revoke(text);
drop function if exists public.file_share_list(bigint);
drop function if exists public.file_share_create(bigint, int);
drop table if exists public.file_share_links cascade;
drop table if exists public.search_misses cascade;
drop table if exists public.grade_scale cascade;
drop function if exists public.has_section(text, text);
alter table public.admin_grants drop constraint if exists admin_grants_scope_check;
alter table public.admin_grants add constraint admin_grants_scope_check
  check (scope in ('super', 'faculty', 'track', 'cohort'));
alter table public.admin_grants drop column if exists item;
alter table public.admin_grants drop column if exists section;
alter table public.site_dict drop column if exists linkable;
alter table public.profiles drop column if exists account_type;
