-- 2026-12-30 — نسخة signin_health المخصصة للـWorker (سر مشترك بدل جلسة سوبر أدمن)
-- نفس الحساب بالظبط، لكن الحماية بترويسة x-azu-rl زي error_log_add و login_guard_hit،
-- عشان الكرون اليومي يقدر يقراها من غير جلسة مستخدم. مفيش أي وصول من المتصفح.
-- الرجوع: drop function public.signin_health_svc(integer);
create or replace function public.signin_health_svc(p_hours integer default 24)
returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions'
as $$
declare
    v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
    v_sec text;
    h integer := least(greatest(coalesce(p_hours, 24), 1), 720);
    total int; oks int; captchas int; creds int; locks int; others int;
    cap_share numeric; cred_share numeric; abnormal boolean; why text := '';
begin
    select token_hash into v_sec from public.rate_secret where id = 1;
    if v_hdr is null or v_sec is null
       or encode(extensions.digest(v_hdr, 'sha256'), 'hex') is distinct from v_sec then
        raise exception 'forbidden' using errcode = '42501';
    end if;
    select count(*),
      count(*) filter (where code = 'ok'),
      count(*) filter (where code = 'captcha_failed'),
      count(*) filter (where code in ('invalid_credentials','locked_after_fail')),
      count(*) filter (where code in ('locked','locked_ip','locked_hook')),
      count(*) filter (where code not in ('ok','captcha_failed','invalid_credentials','locked_after_fail','locked','locked_ip','locked_hook'))
    into total, oks, captchas, creds, locks, others
    from public.signin_events where ts > now() - make_interval(hours => h);
    cap_share  := case when total > 0 then round(captchas::numeric * 100 / total, 1) else 0 end;
    cred_share := case when total > 0 then round(creds::numeric * 100 / total, 1) else 0 end;
    if total >= 5 and cap_share > 20 then abnormal := true; why := why || 'كابتشا مرفوضة ' || cap_share || '٪. '; end if;
    if total >= 10 and cred_share > 50 then abnormal := true; why := why || 'بيانات غلط ' || cred_share || '٪. '; end if;
    if total >= 5 and oks = 0 then abnormal := true; why := why || 'مفيش أي دخول ناجح. '; end if;
    return jsonb_build_object('hours', h, 'total', total, 'ok', oks, 'captcha_failed', captchas,
        'bad_credentials', creds, 'locked', locks, 'other', others,
        'captcha_share', cap_share, 'bad_credentials_share', cred_share,
        'abnormal', coalesce(abnormal, false), 'why', nullif(btrim(why), ''));
end $$;
revoke all on function public.signin_health_svc(integer) from public, authenticated;
grant execute on function public.signin_health_svc(integer) to anon;
