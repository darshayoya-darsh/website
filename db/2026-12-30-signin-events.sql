-- 2026-12-30 — سجل محاولات الدخول (signin_events)
--
-- إضافي بالكامل: جدول جديد ودوال جديدة، ومفيش أي تغيير على جدول أو دالة موجودة.
-- التطبيق: الحي (nhufspxzwbtvmamukpoa) والتجريبي (jmasuuflxbpomzodiyqo).
--
-- ليه: قبل كده مكانش فيه أي سجل دائم لمحاولات الدخول الفاشلة.
--   • auth.audit_log_entries عند Supabase مابيسجّلش فشل دخول أصلًا (بيسجّل login بس).
--   • login_guard بيمسح صفوفه بعد ما النافذة تخلص (دقايق).
--   • error_logs مفيهاش أي صف من مسارات الدخول.
-- فصاحب المنصة ماكانش يقدر يجاوب «كام واحد فشل، إمتى، وبأي سبب».
--
-- الخصوصية: الإيميل والسبب والحالة، والأيبيه متشفّر (sha256 مع السر المشترك)،
-- والاحتفاظ ٩٠ يوم (نفس مدة سجل دخول الإدارة)، والقراءة للسوبر أدمن بس.

create table if not exists public.signin_events (
    id      bigserial primary key,
    ts      timestamptz not null default now(),
    email   text,
    code    text,
    status  integer,
    ip_hash text,
    ua      text
);

create index if not exists signin_events_ts_idx on public.signin_events (ts desc);
create index if not exists signin_events_email_idx on public.signin_events (email, ts desc);

comment on table public.signin_events is
    'محاولات الدخول: نجاح/فشل/سبب. الأيبيه متشفّر، والاحتفاظ ٩٠ يوم. تُكتب من الـWorker فقط.';

alter table public.signin_events enable row level security;
revoke all on public.signin_events from anon, authenticated;

-- ---------------------------------------------------------------------------
-- كتابة صف واحد من الـWorker (سر مشترك، نفس نمط error_log_add و login_guard_hit)
-- ---------------------------------------------------------------------------
create or replace function public.signin_event_add(
    p_email text,
    p_code text,
    p_status integer default null,
    p_ip text default null,
    p_ua text default null
) returns void
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare
    v_hdr  text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
    v_sec  text;
    v_hash text;
begin
    select token_hash into v_sec from public.rate_secret where id = 1;
    if v_hdr is null or v_sec is null
       or encode(extensions.digest(v_hdr, 'sha256'), 'hex') is distinct from v_sec then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    if p_ip is not null and length(p_ip) > 0 then
        v_hash := left(encode(extensions.digest(p_ip || v_sec, 'sha256'), 'hex'), 32);
    end if;

    insert into public.signin_events (email, code, status, ip_hash, ua)
    values (
        left(lower(coalesce(p_email, '')), 160),
        left(coalesce(p_code, ''), 40),
        p_status,
        v_hash,
        left(coalesce(p_ua, ''), 160)
    );

    -- تنضيف رخيص أحيانًا بدل مهمة مجدولة
    if random() < 0.02 then
        delete from public.signin_events where ts < now() - interval '90 days';
    end if;
end $$;

revoke all on function public.signin_event_add(text, text, integer, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- قراءة للسوبر أدمن من لوحة الإدارة
-- ---------------------------------------------------------------------------
create or replace function public.signin_events_recent(p_limit integer default 100)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    u uuid := auth.uid();
    n integer := least(greatest(coalesce(p_limit, 100), 1), 500);
begin
    if u is null or not public.yt_is_super() then
        raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501';
    end if;
    return coalesce((
        select jsonb_agg(to_jsonb(t) order by t.ts desc)
          from (select ts, email, code, status, ua from public.signin_events order by ts desc limit n) t
    ), '[]'::jsonb);
end $$;

revoke all on function public.signin_events_recent(integer) from public, anon;
grant execute on function public.signin_events_recent(integer) to authenticated;

-- ملخص بالأيام والأسباب: «كام محاولة فشلت كل يوم، وبأي سبب»
create or replace function public.signin_events_summary(p_days integer default 7)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    u uuid := auth.uid();
    d integer := least(greatest(coalesce(p_days, 7), 1), 90);
begin
    if u is null or not public.yt_is_super() then
        raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501';
    end if;
    return coalesce((
        select jsonb_agg(to_jsonb(t) order by t.day desc, t.n desc)
          from (
            select date_trunc('day', ts)::date as day, code, count(*) as n
              from public.signin_events
             where ts > now() - make_interval(days => d)
             group by 1, 2
          ) t
    ), '[]'::jsonb);
end $$;

revoke all on function public.signin_events_summary(integer) from public, anon;
grant execute on function public.signin_events_summary(integer) to authenticated;
