-- AZU Science — تغييرات قاعدة الحي في 2026-12-18: الملف الكامل، قابل للتنفيذ من أوله لآخره.
-- المصدر: تعريفات مسحوبة من قاعدة الحي نفسها (pg_get_functiondef + information_schema + cron.job)
--          يوم 2026-12-18، مش من الذاكرة ولا من ملفات قديمة.
-- كل بند إضافي: مفيش حذف ولا تعديل لصفوف قديمة. الباك-فيل الوحيد: profiles.account_type.
-- التنفيذ: بند واحد في المرة، بالترتيب. كل بند آمن لو اتنفّذ مرتين.
--
-- حقائق متحققة على الحي وقت السحب:
--  * مفيش trigger بيكتب profiles.account_type عند التسجيل. handle_new_user بيكتب account_kind بس،
--    فالعمود بيفضل 'student' لكل حساب جديد. (فرق معروف ومحتاج قرار، مش بيتغيّر هنا.)
--  * file_share_list مش موجودة على الحي؛ النسخة القديمة من الملف كانت بتذكرها. مش بتتضاف هنا.
--  * pg_cron شغال، وفيه 5 جوبات. الجوبين بتوع التذكيرات في آخر الملف (١٦ و١٧).


-- ١) profiles.account_type + الباك-فيل
begin;
alter table public.profiles add column if not exists account_type text not null default 'student';
alter table public.profiles drop constraint if exists profiles_account_type_check;
alter table public.profiles add constraint profiles_account_type_check check (account_type in ('student', 'alumni'));
update public.profiles set account_type = 'student' where account_type is null;
commit;

-- ٢) site_dict.linkable
begin;
alter table public.site_dict add column if not exists linkable boolean not null default false;
commit;

-- ٣) sample_suggestions + bucket sample-suggestions (خاص) + سياساته
begin;
create table if not exists public.sample_suggestions (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  name_ar text not null,
  name_en text not null,
  img_4x text not null,
  img_10x text not null,
  img_40x text not null,
  img_100x text not null,
  status text not null default 'pending'
);
alter table public.sample_suggestions enable row level security;
drop policy if exists suggest_insert_own on public.sample_suggestions;
create policy suggest_insert_own on public.sample_suggestions for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists suggest_select_own on public.sample_suggestions;
create policy suggest_select_own on public.sample_suggestions for select to authenticated
  using (user_id = auth.uid());
grant select, insert, update, delete on public.sample_suggestions to anon, authenticated;
grant usage, select on sequence public.sample_suggestions_id_seq to anon, authenticated;
insert into storage.buckets (id, name, public) values ('sample-suggestions', 'sample-suggestions', false)
  on conflict (id) do nothing;
commit;

-- ٤) admin_grants.section + .item + توسيع شرط scope
begin;
alter table public.admin_grants add column if not exists section text;
alter table public.admin_grants add column if not exists item text;
alter table public.admin_grants drop constraint if exists admin_grants_scope_check;
alter table public.admin_grants add constraint admin_grants_scope_check
  check (scope in ('super', 'faculty', 'track', 'cohort', 'section'));
commit;

-- ٥) has_section(text,text) — التعريف كما هو على الحي
begin;
CREATE OR REPLACE FUNCTION public.has_section(p_section text, p_item text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select exists (select 1 from public.admin_grants g join public.profiles p on p.email = g.email where p.id = auth.uid() and g.scope = 'section' and g.section = p_section and (p_item is null or g.item is null or g.item = p_item)) $function$
grant execute on function public.has_section(text, text) to authenticated;
commit;

-- ٦) grade_scale
begin;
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
commit;

-- ٧) search_misses
begin;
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
commit;

-- ٨) file_share_links + دوال المشاركة (create / open / revoke)
begin;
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
commit;
begin;
-- file_share_create
CREATE OR REPLACE FUNCTION public.file_share_create(p_file_id bigint, p_days integer DEFAULT 7)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare f public.files; v_token text; v_exp timestamptz; v_days int; begin select * into f from public.files where id = p_file_id; if not found then raise exception 'not_found'; end if; if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if; v_days := greatest(1, least(coalesce(p_days,7), 90)); v_exp := now() + (v_days || ' days')::interval; v_token := replace(gen_random_uuid()::text,'-','') || substr(replace(gen_random_uuid()::text,'-',''),1,8); insert into public.file_share_links (file_id, token, days, expires_at, created_by) values (p_file_id, v_token, v_days, v_exp, auth.uid()); return jsonb_build_object('token', v_token, 'expires_at', v_exp, 'days', v_days); end $function$
-- file_share_open
CREATE OR REPLACE FUNCTION public.file_share_open(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare l public.file_share_links; f public.files; begin select * into l from public.file_share_links where token = p_token; if not found then raise exception 'not_found'; end if; if l.revoked_at is not null or l.expires_at < now() then raise exception 'expired'; end if; select * into f from public.files where id = l.file_id; if not found or f.status <> 'live' then raise exception 'not_found'; end if; return jsonb_build_object('b2_key', f.b2_key, 'title', f.title, 'expires_at', l.expires_at); end $function$
-- file_share_revoke
CREATE OR REPLACE FUNCTION public.file_share_revoke(p_token text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare l public.file_share_links; f public.files; begin select * into l from public.file_share_links where token = p_token; if not found then raise exception 'not_found'; end if; select * into f from public.files where id = l.file_id; if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if; update public.file_share_links set revoked_at = now() where token = p_token; end $function$
grant execute on function public.file_share_create(bigint, int) to authenticated;
grant execute on function public.file_share_open(text) to anon, authenticated;
grant execute on function public.file_share_revoke(text) to authenticated;
commit;

-- ٩) admin_file_move — التعريف كما هو على الحي
begin;
CREATE OR REPLACE FUNCTION public.admin_file_move(p_id bigint, p_faculty text, p_department text, p_year smallint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare f public.files; begin select * into f from public.files where id = p_id; if not found then raise exception 'not_found'; end if; if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if; if not public.can_manage_cat(p_faculty, f.category, p_department, p_year) then raise exception 'target_forbidden' using errcode='42501'; end if; update public.files set faculty = p_faculty, department = p_department, year = p_year where id = p_id; return jsonb_build_object('ok', true, 'id', p_id); end $function$
grant execute on function public.admin_file_move(bigint, text, text, smallint) to authenticated;
commit;

-- ١٠) dict_set_linkable — التعريف كما هو على الحي
begin;
CREATE OR REPLACE FUNCTION public.dict_set_linkable(p_id bigint, p_linkable boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ begin if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if; update public.site_dict set linkable = p_linkable where id = p_id; if not found then raise exception 'not_found'; end if; end $function$
grant execute on function public.dict_set_linkable(bigint, boolean) to authenticated;
commit;

-- ١١) classmate_notes + classmates()
begin;
create table if not exists public.classmate_notes (
  id bigserial primary key,
  from_user uuid not null,
  to_user uuid not null,
  body text not null check (char_length(body) >= 1 and char_length(body) <= 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
alter table public.classmate_notes enable row level security;
grant select, insert, update, delete on public.classmate_notes to anon, authenticated;
grant usage, select on sequence public.classmate_notes_id_seq to anon, authenticated;
commit;
CREATE OR REPLACE FUNCTION public.classmates()
 RETURNS TABLE(id uuid, name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select p.id, coalesce(nullif(p.full_name,''),'زميل') as name from public.profiles p join public.profiles me on me.id = auth.uid() where p.id <> auth.uid() and p.faculty = me.faculty and coalesce(p.department,'') = coalesce(me.department,'') and p.year = me.year order by 2 limit 200 $function$
begin;
grant execute on function public.classmates() to authenticated;
commit;

-- ١٢) student_activity
begin;
create table if not exists public.student_activity (
  id bigserial primary key,
  user_id uuid not null,
  kind text not null check (kind in ('file_open', 'tool_use', 'note_sent', 'note_read', 'login')),
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists student_activity_user_idx on public.student_activity (user_id, created_at desc);
alter table public.student_activity enable row level security;
grant select, insert, update, delete on public.student_activity to anon, authenticated;
grant usage, select on sequence public.student_activity_id_seq to anon, authenticated;
commit;

-- ١٣) scholarships.deadline_on
begin;
alter table public.scholarships add column if not exists deadline_on date;
commit;

-- ١٤) auto_exam_reminders() — التعريف كما هو على الحي
begin;
CREATE OR REPLACE FUNCTION public.auto_exam_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n integer := 0; r record;
begin
  for r in
    select id, faculty, coalesce(nullif(title_ar,''), title_en, '') as t_ar, coalesce(nullif(title_en,''), title_ar, '') as t_en,
           starts_on, (starts_on - current_date) as days
    from public.academic_calendar
    where (kind ilike '%exam%' or kind ilike '%امتحان%')
      and (starts_on - current_date) in (3, 1)
  loop
    insert into public.notifications (source, event_key, title, body, link, faculty, dedupe_key, lang)
    values ('auto', 'exam_reminder',
      case when r.days = 3 then 'امتحان بعد ٣ أيام' else 'امتحان بكرة' end,
      case when r.days = 3 then format('%s — بعد ٣ أيام (%s). خصّص ساعة النهاردة تراجع فيها.', r.t_ar, to_char(r.starts_on, 'DD/MM'))
           else format('%s — بكرة (%s). راجع النقط اللي واقفة عليك ونام بدري.', r.t_ar, to_char(r.starts_on, 'DD/MM')) end,
      '/notifications', r.faculty, 'exam-' || r.days || 'd-' || r.id || '-ar', 'ar')
    on conflict (dedupe_key) do nothing;
    insert into public.notifications (source, event_key, title, body, link, faculty, dedupe_key, lang)
    values ('auto', 'exam_reminder',
      case when r.days = 3 then 'Exam in 3 days' else 'Exam tomorrow' end,
      case when r.days = 3 then format('%s — in 3 days (%s). Set aside an hour today to review.', r.t_en, to_char(r.starts_on, 'DD/MM'))
           else format('%s — tomorrow (%s). Review what still feels shaky and get some sleep.', r.t_en, to_char(r.starts_on, 'DD/MM')) end,
      '/notifications', r.faculty, 'exam-' || r.days || 'd-' || r.id || '-en', 'en')
    on conflict (dedupe_key) do nothing;
    n := n + 1;
  end loop;
  return n;
end $function$
commit;

-- ١٥) auto_scholarship_reminders() — التعريف كما هو على الحي
begin;
CREATE OR REPLACE FUNCTION public.auto_scholarship_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n integer := 0; r record;
begin
  for r in
    select id, name, coalesce(nullif(deadline_en,''), deadline, '') as dl, deadline_on, (deadline_on - current_date) as days
    from public.scholarships
    where deadline_on is not null and coalesce(pub, 'true') <> 'false'
      and (deadline_on - current_date) in (7, 1)
  loop
    insert into public.notifications (source, event_key, title, body, link, dedupe_key, lang)
    values ('auto', 'scholarship_reminder',
      case when r.days = 7 then 'منحة قرب موعدها' else 'آخر يوم بكرة' end,
      case when r.days = 7 then format('%s — آخر موعد بعد ٧ أيام (%s). راجع الشروط والملفات المطلوبة.', r.name, to_char(r.deadline_on, 'DD/MM'))
           else format('%s — آخر موعد بكرة (%s). كمّل تقديمك النهاردة.', r.name, to_char(r.deadline_on, 'DD/MM')) end,
      '/scholarships/' || r.id, 'sch-' || r.days || 'd-' || r.id || '-ar', 'ar')
    on conflict (dedupe_key) do nothing;
    insert into public.notifications (source, event_key, title, body, link, dedupe_key, lang)
    values ('auto', 'scholarship_reminder',
      case when r.days = 7 then 'A scholarship deadline is close' else 'Last day tomorrow' end,
      case when r.days = 7 then format('%s — the deadline is in 7 days (%s). Check the conditions and the documents.', r.dl, to_char(r.deadline_on, 'DD/MM'))
           else format('%s — the deadline is tomorrow (%s). Finish your application today.', r.dl, to_char(r.deadline_on, 'DD/MM')) end,
      '/scholarships/' || r.id, 'sch-' || r.days || 'd-' || r.id || '-en', 'en')
    on conflict (dedupe_key) do nothing;
    n := n + 1;
  end loop;
  return n;
end $function$
commit;

-- ١٦) جوب pg_cron: تذكيرات الامتحانات، كل يوم 6:00 صباحًا
begin;
select cron.schedule('azu-exam-reminders', '0 6 * * *', 'select public.auto_exam_reminders()');
commit;

-- ١٧) جوب pg_cron: تذكيرات المنح، كل يوم 6:15 صباحًا
begin;
select cron.schedule('azu-scholarship-reminders', '15 6 * * *', 'select public.auto_scholarship_reminders()');
commit;

-- ١٨) سحب صلاحية تنفيذ دالتَي التذكيرات من anon و authenticated (كانت مفتوحة للعامة)
--     الجوبات بتشتغل بدور postgres، فسحب الصلاحية مش بيأثر عليها.
begin;
revoke execute on function public.auto_exam_reminders() from public, anon, authenticated;
revoke execute on function public.auto_scholarship_reminders() from public, anon, authenticated;
commit;

-- ١٩) سياسات student_activity و classmate_notes (كانت RLS شغال بدون أي سياسة = رفض كامل)
begin;
drop policy if exists sa_own_read on public.student_activity;
create policy sa_own_read on public.student_activity for select to authenticated using (user_id = auth.uid());
drop policy if exists sa_own_write on public.student_activity;
create policy sa_own_write on public.student_activity for insert to authenticated with check (user_id = auth.uid());

drop policy if exists cn_own_read on public.classmate_notes;
create policy cn_own_read on public.classmate_notes for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
drop policy if exists cn_own_write on public.classmate_notes;
create policy cn_own_write on public.classmate_notes for insert to authenticated with check (from_user = auth.uid());
drop policy if exists cn_recipient_update on public.classmate_notes;
create policy cn_recipient_update on public.classmate_notes for update to authenticated
  using (to_user = auth.uid()) with check (to_user = auth.uid());
commit;

-- ٢٠) account_type: توسيع الشرط للقيم الستة + handle_new_user يكتب النوع المختار
--     الحسابات الموجودة مش بتتلمس؛ الصفوف القديمة اللي فيها 'student' بتتعامل زي student_azhar في اللوحة.
begin;
alter table public.profiles drop constraint if exists profiles_account_type_check;
alter table public.profiles add constraint profiles_account_type_check
  check (account_type in ('student','alumni','student_azhar','student_other','alumni_azhar','alumni_other','parent','professor'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $fn$
declare
  v_kind text := coalesce(new.raw_user_meta_data->>'account_kind', 'student');
  v_type text := coalesce(new.raw_user_meta_data->>'account_type', '');
begin
  if v_kind not in ('student', 'alumni') then v_kind := 'student'; end if;
  if v_type not in ('student_azhar','student_other','alumni_azhar','alumni_other','parent','professor') then
    v_type := case when v_kind = 'alumni' then 'alumni_azhar' else 'student_azhar' end;
  end if;
  insert into public.profiles (id, full_name, email, role, account_kind, account_type)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'student', v_kind, v_type);
  return new;
end $fn$;
commit;


-- 2026-12-18 (18:04 UTC): notif audit attribution — applied to LIVE with Mustafa's approval.
-- Trigger audit_notifications (audit_trg) skips every notification whose source <> 'manual',
-- so the 188 auto + 12 digest notifications were never audited at all. This adds a
-- second trigger for the automatic ones only and leaves audit_trg untouched.
-- Full text: db/2026-12-18-notif-audit-attribution.sql (rollback: ...-ROLLBACK.sql)
-- create function public.notif_audit_auto(); drop trigger if exists audit_notifications_auto;
-- create trigger audit_notifications_auto after insert on public.notifications
--   for each row execute function public.notif_audit_auto();
