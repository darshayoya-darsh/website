-- 2026-12-30 — صحة الدخول في أرقام (بدل الشكاوى)
-- دالة واحدة تقرا signin_events وترجّع ملخص آخر ن ساعة + هل النسبة غير طبيعية.
-- الاستخدام: select public.signin_health(24);
-- "غير طبيعي" = محاولات كابتشا مرفوضة أكتر من ٢٠٪ من إجمالي محاولات الدخول
--              أو محاولات دخول فاشلة (بيانات غلط) أكتر من ٥٠٪ وفوق ١٠ محاولات،
--              أو صفر دخول ناجح مع وجود محاولات.
create or replace function public.signin_health(p_hours integer default 24)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    u uuid := auth.uid();
    h integer := least(greatest(coalesce(p_hours, 24), 1), 720);
    total int; oks int; captchas int; creds int; locks int; others int;
    cap_share numeric; cred_share numeric; abnormal boolean; why text := '';
begin
    if u is null or not public.yt_is_super() then
        raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501';
    end if;

    select
      count(*),
      count(*) filter (where code = 'ok'),
      count(*) filter (where code = 'captcha_failed'),
      count(*) filter (where code in ('invalid_credentials','locked_after_fail')),
      count(*) filter (where code in ('locked','locked_ip','locked_hook')),
      count(*) filter (where code not in ('ok','captcha_failed','invalid_credentials','locked_after_fail','locked','locked_ip','locked_hook'))
    into total, oks, captchas, creds, locks, others
    from public.signin_events
    where ts > now() - make_interval(hours => h);

    cap_share  := case when total > 0 then round(captchas::numeric * 100 / total, 1) else 0 end;
    cred_share := case when total > 0 then round(creds::numeric * 100 / total, 1) else 0 end;

    if total >= 5 and cap_share > 20 then
        abnormal := true; why := why || 'كابتشا مرفوضة ' || cap_share || '٪ من المحاولات. ';
    end if;
    if total >= 10 and cred_share > 50 then
        abnormal := true; why := why || 'بيانات دخول غلط ' || cred_share || '٪ من المحاولات. ';
    end if;
    if total >= 5 and oks = 0 then
        abnormal := true; why := why || 'مفيش أي دخول ناجح في الفترة. ';
    end if;

    return jsonb_build_object(
        'hours', h, 'total', total, 'ok', oks, 'captcha_failed', captchas,
        'bad_credentials', creds, 'locked', locks, 'other', others,
        'captcha_share', cap_share, 'bad_credentials_share', cred_share,
        'abnormal', coalesce(abnormal, false), 'why', nullif(btrim(why), '')
    );
end $$;

revoke all on function public.signin_health(integer) from public, anon;
grant execute on function public.signin_health(integer) to authenticated;
