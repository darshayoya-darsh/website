/* إشعار المصطلح: توليد الإشعارات نفسها (الجزء التاني من 2026-12-18-term-quiz.sql).
   القواعد اللي جاية من الطلب حرفيًا:
   - ٢–٣ إشعارات في الأسبوع للطالب بالكتير: فاصل ٤٨ ساعة + سقف ٣ في آخر ٧ أيام.
   - بيبدأ للطالب اللي جاوب سؤال قبل كده بس (term_answers فيها صف ليه).
   - اللي استلم إشعار وماردّش عليه بيخرج: الشرط إن آخر إجابة أحدث من آخر إشعار.
   - الإشعار بيتحسب جوه حد الخمسة في اليوم اللي الطالب شايفه فعلًا (مش فوقه).
   - الإشعار شخصي (user_id)، فالحد اليومي بيتقاس على الإشعارات اللي هو شايفها فعلًا:
     الشخصية بتاعته + إشعارات دفعته/قسمه/سنته.
   الحماية زي notif_digest_run: هاش السر، والدالة ممنوعة على anon/authenticated
   إلا بالسر. */

create or replace function public.term_notify_run(p_secret text, p_max integer default 500)
returns integer language plpgsql security definer set search_path to 'public' as $fn$
declare cap int; sent int := 0; r record; today_cnt int;
begin
    /* sha256() من pg_catalog: مش محتاجين امتداد pgcrypto، وموجود في كل نسخ Postgres. */
    if p_secret is null or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
        raise exception 'forbidden';
    end if;
    select daily_cap into cap from public.notify_settings where id;
    cap := coalesce(cap, 5);

    for r in
        with cand as (
            select a.user_id,
                   max(a.answered_at) as last_answer,
                   (select max(n.created_at) from public.notifications n
                     where n.user_id = a.user_id and n.event_key = 'term.review') as last_sent,
                   (select count(*) from public.notifications n
                     where n.user_id = a.user_id and n.event_key = 'term.review'
                       and n.created_at >= now() - interval '7 days') as week_sent
              from public.term_answers a
             group by a.user_id
        )
        select c.user_id, c.last_answer, c.last_sent, c.week_sent, p.faculty, p.department, p.year
          from cand c
          join public.profiles p on p.id = c.user_id
         /* اللي تجاهل آخر إشعار مالوش إشعار تاني */
         where (c.last_sent is null or c.last_answer > c.last_sent)
           /* ٣ في الأسبوع بالكتير، وبفاصل ٤٨ ساعة على الأقل */
           and c.week_sent < 3
           and (c.last_sent is null or c.last_sent < now() - interval '48 hours')
           /* لازم يكون فيه حاجة نسأله عنها: مصطلح مستحق أو مصطلح لسه ماشافهوش */
           and (exists (select 1 from public.term_srs s
                         where s.user_id = c.user_id and s.due_on <= current_date)
                or exists (select 1 from public.site_dict d
                            where d.status = 'live'
                              and not exists (select 1 from public.term_srs s2
                                               where s2.user_id = c.user_id and s2.term_id = d.id)))
         order by c.last_answer asc
         limit greatest(1, least(coalesce(p_max, 500), 2000))
    loop
        select count(*) into today_cnt
          from public.notifications n
         where n.status = 'live'
           and n.created_at >= date_trunc('day', now())
           and (n.user_id = r.user_id
                or (n.user_id is null
                    and coalesce(n.faculty, r.faculty) = r.faculty
                    and (n.department is null or n.department = r.department)
                    and (n.year is null or n.year = r.year)));
        continue when today_cnt >= cap;

        insert into public.notifications(source, event_key, title, body, link, user_id, dedupe_key, created_by)
        values ('auto', 'term.review',
                'سؤال مصطلح مستني إجابتك · A term question is waiting',
                'جاوب سؤال النهاردة من معجم المنصة واكسب ١٠ نقط · Answer today''s term question and earn 10 points',
                '/review', r.user_id,
                'term:' || r.user_id::text || ':' || to_char(now(), 'IYYY-IW') || ':' || r.week_sent,
                null)
        on conflict (dedupe_key) do nothing;
        if found then sent := sent + 1; end if;
    end loop;
    return sent;
end $fn$;

revoke all on function public.term_notify_run(text, integer) from public;
grant execute on function public.term_notify_run(text, integer) to anon, authenticated;

/* الدالة القديمة اللي كانت بتختار المرشحين بس، اتشالت: term_notify_run بقت بتعمل
   الاختيار والإرسال مع بعض، ومفيش داعي لنسختين من نفس الشرط. */
drop function if exists public.term_notify_due(integer);

/* ---------- تصحيح الأسبوع ---------- */
/* لوحة الصدارة الأسبوعية لازم تبدأ السبت ١٢ بالليل بتوقيت القاهرة، زي سباق المذاكرة،
   مش الاثنين UTC (اللي كان بيخلي الأسبوع يبدأ السبت ٢ص في مصر). */
create or replace function public.term_week_start() returns timestamptz
language sql stable as $fn$
    select ((date_trunc('week', (now() at time zone 'Africa/Cairo') - interval '2 days') + interval '2 days')
            at time zone 'Africa/Cairo');
$fn$;

create or replace function public.term_points_me()
returns jsonb language sql security definer set search_path to 'public' as $fn$
    select jsonb_build_object(
        'total', coalesce(sum(points), 0),
        'answered', count(*),
        'correct', count(*) filter (where correct),
        'week', coalesce(sum(points) filter (where answered_at >= public.term_week_start()), 0))
      from public.term_answers where user_id = auth.uid();
$fn$;

create or replace function public.term_board(p_period text default 'week', p_limit integer default 20)
returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
declare me uuid := auth.uid(); wk timestamptz := public.term_week_start();
begin
    if me is null then raise exception 'auth_required'; end if;
    return coalesce((
        select jsonb_agg(jsonb_build_object('name', x.name, 'points', x.points, 'me', x.id = me) order by x.points desc, x.name)
          from (
            select p.id, coalesce(nullif(trim(p.full_name), ''), '—') as name,
                   coalesce(sum(a.points) filter (where p_period <> 'week' or a.answered_at >= wk), 0)::int as points
              from public.term_answers a
              join public.profiles p on p.id = a.user_id
             where (p_period <> 'week' or a.answered_at >= wk)
             group by p.id, p.full_name
             having coalesce(sum(a.points) filter (where p_period <> 'week' or a.answered_at >= wk), 0) > 0
             order by points desc, name
             limit greatest(1, least(coalesce(p_limit, 20), 100))
          ) x
    ), '[]'::jsonb);
end $fn$;

grant execute on function public.term_points_me() to authenticated;
grant execute on function public.term_board(text, integer) to authenticated;
grant execute on function public.term_week_start() to authenticated, anon;
