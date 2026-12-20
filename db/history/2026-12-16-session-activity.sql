-- 2026-12-16 — عمر الجلسة على السيرفر (بدل إعدادات Supabase المدفوعة)
--
-- المشكلة: خطة Supabase المجانية ما بتسمحش بـ session timebox ولا inactivity timeout،
-- يعني refresh token بيفضل صالح للأبد. أي توكن مسروق يفضل شغال.
-- الحل: الـWorker هو اللي بيجدّد التوكن (‎/auth/refresh)، وبيعرف رقم الجلسة من التوكن
-- الجديد (claim اسمه session_id)، ويسجّل آخر استخدام في الجدول ده. لو الجلسة عدّت
-- 30 يوم خمول أو 90 يوم من أول استخدام، الـWorker بيرفض يرجّع التوكنات، والجلسة بتخلص.
--
-- الطالب النشط: بيتجدّد له التوكن كل ساعة، وlast_seen بيتحدّث، فمش بيحس بحاجة.
--
-- التطبيق: الحي والتجريبي. الرجوع: 2026-12-16-session-activity-ROLLBACK.sql

create table if not exists public.session_activity (
    session_id uuid primary key,
    user_id    uuid not null,
    first_seen timestamptz not null default now(),
    last_seen  timestamptz not null default now()
);

comment on table public.session_activity is
    'آخر استخدام لكل جلسة دخول. يكتبها الـWorker فقط عند تجديد التوكن.';

alter table public.session_activity enable row level security;
revoke all on public.session_activity from anon, authenticated;

create index if not exists session_activity_last_seen_idx on public.session_activity (last_seen);

-- يرجّع: ok | idle | max
create or replace function public.session_touch(
    p_session uuid, p_user uuid, p_idle_days integer, p_max_days integer
) returns text
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_row public.session_activity;
    v_now timestamptz := now();
    v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
    if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
        raise exception 'forbidden' using errcode = '42501';
    end if;
    if p_session is null or p_user is null then return 'ok'; end if;
    if p_idle_days < 1 or p_idle_days > 365 or p_max_days < 1 or p_max_days > 3650 then
        raise exception 'bad args';
    end if;

    -- تنظيف قديم رخيص
    delete from public.session_activity where last_seen < v_now - interval '400 days';

    select * into v_row from public.session_activity where session_id = p_session;
    if not found then
        insert into public.session_activity(session_id, user_id) values (p_session, p_user)
        on conflict (session_id) do nothing;
        return 'ok';
    end if;

    if v_now - v_row.last_seen > make_interval(days => p_idle_days) then
        delete from public.session_activity where session_id = p_session;
        return 'idle';
    end if;

    if v_now - v_row.first_seen > make_interval(days => p_max_days) then
        delete from public.session_activity where session_id = p_session;
        return 'max';
    end if;

    update public.session_activity set last_seen = v_now, user_id = p_user where session_id = p_session;
    return 'ok';
end $$;

grant execute on function public.session_touch(uuid, uuid, integer, integer) to anon;
