-- 2026-12-16 — قفل محاولات تسجيل الدخول على السيرفر (Worker + Supabase Auth Hook)
--
-- إضافي بالكامل: جدول جديد ودوال جديدة، ومفيش أي تغيير على جدول أو دالة موجودة.
-- التطبيق: الحي (nhufspxzwbtvmamukpoa) والتجريبي (jmasuuflxbpomzodiyqo).
-- الرجوع: 2026-12-16-login-guard-ROLLBACK.sql
--
-- ليه: عدّاد المحاولات الغلط كان في الـWorker بس (KV)، واللي يعرف عنوان Supabase
-- ينده على /auth/v1/token مباشرة ويلف على الـWorker خالص. العدّاد هنا بقى في القاعدة،
-- ودالة الـHook بتخلي خدمة الدخول نفسها (GoTrue) ترفض المحاولة — يعني النداء المباشر
-- كمان بيتقفل.
--
-- المفاتيح المستخدمة:
--   e:<email>   محاولات فاشلة على إيميل (من الـWorker)
--   i:<ip>      محاولات فاشلة من عنوان (من الـWorker)
--   u:<user id> محاولات فاشلة على حساب (من Auth Hook — بيشوف الحساب مش الإيميل)

create table if not exists public.login_guard (
    key          text primary key,
    fails        integer not null default 0,
    window_start timestamptz not null default now(),
    locked_until timestamptz
);

comment on table public.login_guard is
    'عدّاد محاولات الدخول الفاشلة وقفلها المؤقت. لا يُقرأ من المتصفح: الدوال فقط.';

alter table public.login_guard enable row level security;
revoke all on public.login_guard from anon, authenticated;

-- ---------------------------------------------------------------------------
-- داخلي: محاولة فاشلة واحدة، ويرجّع ثواني القفل (0 = مفيش قفل)
-- ---------------------------------------------------------------------------
create or replace function public.login_guard_bump(
    p_key text, p_cap integer, p_window_s integer, p_lock_s integer
) returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_now timestamptz := now();
    v_row public.login_guard;
begin
    if p_key is null or length(p_key) > 200 then return 0; end if;

    -- تنظيف قديم رخيص: صفوف ساكنة من أكتر من أسبوع
    delete from public.login_guard
     where window_start < v_now - interval '7 days'
       and (locked_until is null or locked_until < v_now);

    insert into public.login_guard(key) values (p_key) on conflict (key) do nothing;
    select * into v_row from public.login_guard where key = p_key for update;

    -- مقفول دلوقتي؟ رجّع المتبقي وما تزوّدش
    if v_row.locked_until is not null and v_row.locked_until > v_now then
        return ceil(extract(epoch from (v_row.locked_until - v_now)))::int;
    end if;

    -- النافذة خلصت: ابدأ واحدة جديدة
    if v_row.window_start < v_now - make_interval(secs => p_window_s) then
        v_row.fails := 0;
        v_row.window_start := v_now;
    end if;

    v_row.fails := v_row.fails + 1;

    if v_row.fails >= p_cap then
        update public.login_guard
           set fails = 0, window_start = v_now,
               locked_until = v_now + make_interval(secs => p_lock_s)
         where key = p_key;
        return p_lock_s;
    end if;

    update public.login_guard
       set fails = v_row.fails, window_start = v_row.window_start, locked_until = null
     where key = p_key;
    return 0;
end $$;

revoke all on function public.login_guard_bump(text, integer, integer, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- للقراءة فقط: كام ثانية فاضلة على القفل (مفيش سر، ومفيش أي بيانات تانية)
-- ---------------------------------------------------------------------------
create or replace function public.login_guard_wait(p_key text)
returns integer
language sql
security definer
set search_path to 'public'
as $$
    select coalesce(max(greatest(0, ceil(extract(epoch from (locked_until - now())))::int)), 0)
      from public.login_guard
     where key = p_key and locked_until is not null and locked_until > now();
$$;

grant execute on function public.login_guard_wait(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- نقاط الـWorker (سر مشترك، نفس ترويسة rate_hit)
-- ملاحظة: pgcrypto في schema اسمه extensions، فالنداء لازم يكون extensions.digest
-- (اتصلحت بعد أول تطبيق على الحي: digest غير المؤهَّل بيرمي 42883)
-- ---------------------------------------------------------------------------
create or replace function public.login_guard_hit(
    p_key text, p_cap integer, p_window_s integer, p_lock_s integer
) returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
    if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
        raise exception 'forbidden' using errcode = '42501';
    end if;
    if p_cap < 1 or p_cap > 1000
       or p_window_s < 60 or p_window_s > 86400
       or p_lock_s < 1 or p_lock_s > 86400 then
        raise exception 'bad args';
    end if;
    return public.login_guard_bump(p_key, p_cap, p_window_s, p_lock_s);
end $$;

grant execute on function public.login_guard_hit(text, integer, integer, integer) to anon;

create or replace function public.login_guard_clear(p_key text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
    if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
        raise exception 'forbidden' using errcode = '42501';
    end if;
    delete from public.login_guard where key = p_key;
end $$;

grant execute on function public.login_guard_clear(text) to anon;

-- ---------------------------------------------------------------------------
-- Supabase Auth Hook: Password Verification Attempt
-- بيتنادى جوه خدمة الدخول نفسها على كل محاولة كلمة سر — بما فيها النداء المباشر
-- على /auth/v1/token. التفعيل: Authentication → Hooks في لوحة Supabase،
-- واختيار الدالة دي. القفل هنا 5 محاولات غلط في 15 دقيقة = 15 دقيقة قفل.
-- ---------------------------------------------------------------------------
create or replace function public.hook_password_verification_attempt(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_uid   text := coalesce(event ->> 'user_id', '');
    v_valid boolean := coalesce((event ->> 'valid')::boolean, false);
    v_wait  integer;
begin
    if v_uid = '' then
        return jsonb_build_object('decision', 'continue');
    end if;

    if v_valid then
        delete from public.login_guard where key = 'u:' || v_uid;
        return jsonb_build_object('decision', 'continue');
    end if;

    v_wait := public.login_guard_bump('u:' || v_uid, 5, 900, 900);

    if v_wait > 0 then
        return jsonb_build_object(
            'decision', 'reject',
            'message', 'عدد محاولات كلمة السر الغلط كبير. استنى ١٥ دقيقة وجرّب تاني.',
            'should_logout_user', false
        );
    end if;

    return jsonb_build_object('decision', 'continue');
end $$;

revoke all on function public.hook_password_verification_attempt(jsonb) from public, anon, authenticated;
grant execute on function public.hook_password_verification_attempt(jsonb) to supabase_auth_admin;

-- لازم الدالة تكون مقروءة من دور خدمة الدخول
grant usage on schema public to supabase_auth_admin;
