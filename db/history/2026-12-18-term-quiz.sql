/* إشعار المصطلح + لوحة الصدارة — أساس قاعدة البيانات (التجريبي أولًا).
   المصدر: site_dict (المعجم الموجود). مفيش بنك أسئلة جديد: السؤال بيتولّد من صف المعجم نفسه.
   التكرار المتباعد: مفيش نظام SRS في المشروع، فبنبني أبسط واحد كفاية:
   ١ ← ٣ ← ٧ ← ٢١ ← ٤٥ يوم، وأي إجابة غلط بترجّع المرحلة لصفر.
   الإشعار بيمر من notif_auto، فبيتحسب من ضمن حد الـ٥ إشعارات اليومي، مش فوقه. */

create table if not exists public.term_srs (
    user_id uuid not null references auth.users(id) on delete cascade,
    term_id integer not null,
    stage smallint not null default 0,
    due_on date not null default current_date,
    asked integer not null default 0,
    correct integer not null default 0,
    answered_at timestamptz,
    created_at timestamptz not null default now(),
    primary key (user_id, term_id)
);

create table if not exists public.term_answers (
    id bigserial primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    term_id integer not null,
    correct boolean not null,
    points smallint not null default 0,
    answered_at timestamptz not null default now()
);
create index if not exists term_answers_user_idx on public.term_answers(user_id, answered_at desc);
create index if not exists term_answers_week_idx on public.term_answers(answered_at desc);

alter table public.term_srs enable row level security;
alter table public.term_answers enable row level security;

/* الطالب بيقرأ صفوفه بس؛ الكتابة كلها من الدوال (SECURITY DEFINER). */
drop policy if exists term_srs_own on public.term_srs;
create policy term_srs_own on public.term_srs for select using (user_id = auth.uid());
drop policy if exists term_answers_own on public.term_answers;
create policy term_answers_own on public.term_answers for select using (user_id = auth.uid());

/* ---------- اختيار السؤال ---------- */
/* بيختار مصطلح مستحق للمراجعة للطالب: الأقدم استحقاقًا، وبيفضّل اللي لسه ماتسألش.
   الفلترة على مادة/مجال قسم الطالب لو فيه تطابق، وإلا من كل المعجم. */
create or replace function public.term_question_next()
returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
declare me public.profiles; row public.site_dict; alt jsonb;
begin
    if auth.uid() is null then raise exception 'auth_required'; end if;
    select * into me from public.profiles where id = auth.uid();
    if me.id is null then raise exception 'profile_required'; end if;

    /* الأولوية لمصطلحات مجال/مادة قسم الطالب، ولو مفيش تطابق نرجع للمعجم كله. */
    select d.* into row
      from public.site_dict d
      left join public.term_srs s on s.term_id = d.id and s.user_id = me.id
     where coalesce(s.due_on, current_date) <= current_date
       and (d.area ilike '%' || coalesce(me.department,'') || '%' or d.subject ilike '%' || coalesce(me.department,'') || '%')
     order by coalesce(s.asked, 0) asc, coalesce(s.due_on, current_date) asc, d.pos asc
     limit 1;
    if row.id is null then
        select d.* into row
          from public.site_dict d
          left join public.term_srs s on s.term_id = d.id and s.user_id = me.id
         where coalesce(s.due_on, current_date) <= current_date
         order by coalesce(s.asked, 0) asc, coalesce(s.due_on, current_date) asc, d.pos asc
         limit 1;
    end if;
    if row.id is null then return null; end if;

    /* ثلاثة اختيارات: المصطلح الصح + اتنين من نفس المجال لو أمكن. */
    select jsonb_agg(x) into alt from (
        select jsonb_build_object('id', o.id, 'ar', o.ar, 'en', o.en) as x
          from public.site_dict o
         where o.id <> row.id
         order by (o.area = row.area) desc, o.pos asc
         limit 2
    ) q;

    insert into public.term_srs(user_id, term_id, stage, due_on, asked)
    values (me.id, row.id, 0, current_date, 0)
    on conflict (user_id, term_id) do nothing;

    return jsonb_build_object(
        'term_id', row.id, 'en', row.en, 'ar', row.ar, 'def', row.def,
        'subject', row.subject, 'area', row.area, 'options', coalesce(alt, '[]'::jsonb));
end $fn$;

/* ---------- تسجيل الإجابة ---------- */
create or replace function public.term_answer(p_term integer, p_choice integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
declare me uuid := auth.uid(); ok boolean; st smallint; nxt date; pts smallint := 0;
begin
    if me is null then raise exception 'auth_required'; end if;
    ok := (p_choice = p_term);
    select stage into st from public.term_srs where user_id = me and term_id = p_term;
    st := coalesce(st, 0);
    /* ١٠ نقط صح، ٢ نقط لو حاول وغلط — النقط ماتضيعش أبدًا. */
    pts := case when ok then 10 else 2 end;
    st := case when ok then least(st + 1, 4) else 0 end;
    nxt := current_date + (array[1,3,7,21,45])[st + 1];
    insert into public.term_srs(user_id, term_id, stage, due_on, asked, correct, answered_at)
    values (me, p_term, st, nxt, 1, case when ok then 1 else 0 end, now())
    on conflict (user_id, term_id) do update
       set stage = excluded.stage, due_on = excluded.due_on,
           asked = public.term_srs.asked + 1,
           correct = public.term_srs.correct + excluded.correct,
           answered_at = now();
    insert into public.term_answers(user_id, term_id, correct, points) values (me, p_term, ok, pts);
    return jsonb_build_object('correct', ok, 'points', pts,
        'total', (select coalesce(sum(points),0) from public.term_answers where user_id = me));
end $fn$;

/* ---------- نقط الطالب ---------- */
create or replace function public.term_points_me()
returns jsonb language sql security definer set search_path to 'public' as $fn$
    select jsonb_build_object(
        'total', coalesce(sum(points), 0),
        'answered', count(*),
        'correct', count(*) filter (where correct),
        'week', coalesce(sum(points) filter (where answered_at >= date_trunc('week', now())), 0))
      from public.term_answers where user_id = auth.uid();
$fn$;

/* ---------- لوحة الصدارة على مستوى المنصة ---------- */
/* ترتيبين في نفس اللوحة: أسبوعي (بيبدأ من الصفر كل أسبوع) وكلي. الأسماء الحقيقية
   زي سباق المذاكرة: بنعرض full_name زي ما هو مكتوب في البروفايل. */
create or replace function public.term_board(p_period text default 'week', p_limit integer default 20)
returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
declare me uuid := auth.uid(); wk timestamptz := date_trunc('week', now());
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

/* ---------- مين يستحق إشعار ---------- */
/* شرط البداية: جاوب سؤال قبل كده. واللي استلم أول سؤال وماردش عليه مايتبعتلهوش تاني. */
create or replace function public.term_notify_due(p_max integer default 200)
returns table (user_id uuid, term_id integer, title text, body text)
language sql security definer set search_path to 'public' as $fn$
    with eligible as (
        /* بدأ فعلًا: جاوب سؤال قبل كده */
        select distinct a.user_id from public.term_answers a
    ), silent as (
        /* استلم سؤال وماردش عليه خالص → مايتبعتلهوش تاني */
        select distinct s.user_id from public.term_srs s
         where s.asked > 0 and s.answered_at is null
    )
    select e.user_id, s.term_id, null::text, null::text
      from eligible e
      join public.term_srs s on s.user_id = e.user_id and s.due_on <= current_date
     where e.user_id not in (select user_id from silent)
     order by s.due_on asc
     limit greatest(1, least(coalesce(p_max, 200), 1000));
$fn$;

grant execute on function public.term_question_next() to authenticated;
grant execute on function public.term_answer(integer, integer) to authenticated;
grant execute on function public.term_points_me() to authenticated;
grant execute on function public.term_board(text, integer) to authenticated;
revoke all on function public.term_notify_due(integer) from anon, authenticated;
