-- AZU Science — تغييرات قاعدة الحي (12 بندًا)، بالترتيب ومتجرّبة على التجريبي.
-- كل بند إضافي: مفيش حذف ولا تعديل لصفوف قديمة. الباك-فيل الوحيد: profiles.account_type.
-- التشغيل: بند واحد في المرة، وبعد كل بند تحقّق من pg_proc / information_schema.

-- ١) profiles.account_type + trigger + backfill
alter table public.profiles add column if not exists account_type text not null default 'student'
  check (account_type in ('student', 'alumni'));
update public.profiles set account_type = 'student' where account_type is null;
-- (الـtrigger اللي بيضبط النوع عند التسجيل موجود في ملف 01-profiles-account-type.sql)

-- ٢) site_dict.linkable
alter table public.site_dict add column if not exists linkable boolean not null default false;

-- ٣) sample_suggestions + bucket + سياساتها  (راجع 03-sample-suggestions.sql)

-- ٤) admin_grants.section + .item + توسيع شرط scope
alter table public.admin_grants add column if not exists section text;
alter table public.admin_grants add column if not exists item text;
alter table public.admin_grants drop constraint if exists admin_grants_scope_check;
alter table public.admin_grants add constraint admin_grants_scope_check
  check (scope in ('super', 'faculty', 'track', 'cohort', 'section'));

-- ٥) has_section(text,text)
create or replace function public.has_section(p_section text, p_item text default null)
returns boolean language sql stable security definer set search_path to 'public' as $body$
  select exists (
    select 1 from public.admin_grants g
    where g.email = (select email from public.profiles where id = auth.uid())
      and g.scope = 'section'
      and g.section = p_section
      and (p_item is null or g.item is null or g.item = p_item)
  )
$body$;
grant execute on function public.has_section(text, text) to authenticated;

-- ٦) grade_scale
create table if not exists public.grade_scale (
  id bigserial primary key,
  letter text not null unique,
  points numeric(3,1) not null,
  min_percent numeric(5,2) not null,
  max_percent numeric(5,2) not null,
  label_en text,
  label_ar text
);
alter table public.grade_scale enable row level security;
drop policy if exists gs_read on public.grade_scale;
create policy gs_read on public.grade_scale for select using (true);
drop policy if exists gs_write on public.grade_scale;
create policy gs_write on public.grade_scale for all using (public.is_super()) with check (public.is_super());
grant select on public.grade_scale to anon, authenticated;
grant insert, update, delete on public.grade_scale to authenticated;
grant usage, select on sequence public.grade_scale_id_seq to authenticated;

-- ٧) search_misses
create table if not exists public.search_misses (
  id bigserial primary key,
  term text not null,
  lang text,
  faculty text,
  created_at timestamptz not null default now()
);
alter table public.search_misses enable row level security;
drop policy if exists sm_ins on public.search_misses;
create policy sm_ins on public.search_misses for insert to anon, authenticated with check (true);
drop policy if exists sm_read on public.search_misses;
create policy sm_read on public.search_misses for select using (public.is_super());
grant insert on public.search_misses to anon, authenticated;
grant select on public.search_misses to authenticated;
grant usage, select on sequence public.search_misses_id_seq to authenticated;

-- ٨) file_share_links + دواله
create table if not exists public.file_share_links (
  id bigserial primary key,
  file_id bigint not null references public.files(id) on delete cascade,
  token text not null unique,
  days int not null default 7,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists file_share_links_file_idx on public.file_share_links (file_id);
alter table public.file_share_links enable row level security;
drop policy if exists fsl_read on public.file_share_links;
create policy fsl_read on public.file_share_links for select using (public.is_super());
-- الدوال: file_share_create / file_share_list / file_share_revoke / file_share_open
-- (نفس تعريفات التجريبي، بما فيها بديل gen_random_uuid بدل gen_random_bytes)

-- ٩) admin_file_move
-- ١٠) dict_set_linkable
-- ١١) classmate_notes + classmates()
-- ١٢) student_activity
-- (التعريفات الكاملة لهذه الأربعة موجودة في ملفات 09..12 وسألصقها بندًا بندًا عند التنفيذ)
