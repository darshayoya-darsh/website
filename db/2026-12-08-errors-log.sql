-- 2026-12-08 · بند الأمان 2: جدول تسجيل الأخطاء الداخلية
-- الهدف: نعرف الغلط قبل ما الطالب يقولنا. مفيش بيانات شخصية: المسار + رقم المستخدم + نص الخطأ.
-- ملاحظة: الجدول عليه RLS من غير أي سياسة، يعني مفيش وصول مباشر لأي دور؛ الوصول بدوال SECURITY DEFINER بس.
BEGIN;

create table if not exists public.error_logs (
  id      bigserial primary key,
  ts      timestamptz not null default now(),
  route   text,
  status  integer,
  user_id uuid,
  msg     text,
  ua      text
);
create index if not exists error_logs_ts_idx on public.error_logs (ts desc);
alter table public.error_logs enable row level security;
revoke all on public.error_logs from anon, authenticated;

-- إضافة سجل خطأ (بينده الـWorker بمفتاح anon): حد أقصى 120 سجل في الدقيقة لكل مسار + تقليم تلقائي بعد 30 يوم
create or replace function public.error_log_add(
  p_route text, p_status integer default 500, p_msg text default null,
  p_user uuid default null, p_ua text default null
) returns void language plpgsql security definer set search_path to 'public' as $$
declare v_route text := left(coalesce(p_route,'?'),120);
begin
  if (select count(*) from public.error_logs where ts > now() - interval '1 minute' and route = v_route) > 120 then
    return;
  end if;
  insert into public.error_logs(route, status, user_id, msg, ua)
  values (v_route, coalesce(p_status,500), p_user, left(coalesce(p_msg,''),900), left(coalesce(p_ua,''),200));
  if random() < 0.02 then
    delete from public.error_logs where ts < now() - interval '30 days';
  end if;
end $$;
revoke execute on function public.error_log_add(text,integer,text,uuid,text) from public;
grant execute on function public.error_log_add(text,integer,text,uuid,text) to anon, authenticated, service_role;

-- قراءة الأخطاء: للمدير الأعلى بس
create or replace function public.error_logs_list(p_limit integer default 200)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare items jsonb;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id, 'ts', e.ts, 'route', e.route, 'status', e.status,
    'user', e.user_id, 'msg', e.msg, 'ua', e.ua
  ) order by e.ts desc), '[]'::jsonb) into items
  from (select * from public.error_logs order by ts desc limit greatest(1, least(coalesce(p_limit,200), 500))) e;
  return items;
end $$;
revoke execute on function public.error_logs_list(integer) from public, anon;
grant execute on function public.error_logs_list(integer) to authenticated, service_role;

-- حذف الأخطاء القديمة (بينده الـWorker في المجدول الأسبوعي)
create or replace function public.error_logs_trim(p_days integer default 30)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare n integer;
begin
  delete from public.error_logs where ts < now() - (greatest(7, least(coalesce(p_days,30), 365)) || ' days')::interval;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.error_logs_trim(integer) from public;
grant execute on function public.error_logs_trim(integer) to anon, authenticated, service_role;

COMMIT;
