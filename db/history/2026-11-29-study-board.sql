-- Study race: opt-in leaderboard of tracked Pomodoro minutes. New tables only; no admin tables touched.
-- All access goes through the functions below (RLS on, no direct table grants).
create table if not exists public.study_board (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 20),
  joined_at timestamptz not null default now()
);
create unique index if not exists study_board_nick_uq on public.study_board (lower(nickname));
create table if not exists public.study_active (
  user_id uuid primary key references public.study_board(user_id) on delete cascade,
  started_at timestamptz not null default now(),
  planned_seconds int not null check (planned_seconds between 60 and 7200)
);
create table if not exists public.study_daily (
  user_id uuid not null references public.study_board(user_id) on delete cascade,
  day date not null,
  seconds int not null default 0 check (seconds >= 0),
  primary key (user_id, day)
);
create index if not exists study_daily_day_idx on public.study_daily (day);
alter table public.study_board enable row level security;
alter table public.study_active enable row level security;
alter table public.study_daily enable row level security;
revoke all on public.study_board, public.study_active, public.study_daily from anon, authenticated;

create or replace function public.study_join(p_nick text) returns text language plpgsql security definer set search_path to 'public' as $$
declare n text := btrim(coalesce(p_nick, ''));
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if n = '' then n := 'طالب ' || lpad((floor(random()*10000))::int::text, 4, '0'); end if;
  if char_length(n) < 2 or char_length(n) > 20 then raise exception 'الاسم المستعار من 2 إلى 20 حرف'; end if;
  if n ~ '[@<>/\\]' or n ~* 'https?:|www\.' then raise exception 'الاسم المستعار لا يقبل روابط أو رموز خاصة'; end if;
  begin
    insert into public.study_board(user_id, nickname) values (auth.uid(), n)
    on conflict (user_id) do update set nickname = excluded.nickname;
  exception when unique_violation then raise exception 'الاسم ده مستخدم، اختار اسم تاني';
  end;
  return n;
end $$;

create or replace function public.study_leave() returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  delete from public.study_board where user_id = auth.uid(); -- cascades to active + daily
end $$;

create or replace function public.study_start(p_seconds int) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.study_board where user_id = auth.uid()) then raise exception 'انضم للسباق الأول' using errcode = '42501'; end if;
  insert into public.study_active(user_id, started_at, planned_seconds) values (auth.uid(), now(), least(7200, greatest(60, coalesce(p_seconds, 1500))))
  on conflict (user_id) do update set started_at = now(), planned_seconds = excluded.planned_seconds; -- an unfinished segment earns nothing
end $$;

-- Credits server-measured elapsed time, capped by the planned length and 16 h per Cairo day.
create or replace function public.study_stop() returns int language plpgsql security definer set search_path to 'public' as $$
declare a public.study_active; secs int; d date := (now() at time zone 'Africa/Cairo')::date; have int; room int;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  delete from public.study_active where user_id = auth.uid() returning * into a;
  if a.user_id is null then return 0; end if;
  secs := least(a.planned_seconds, floor(extract(epoch from (now() - a.started_at)))::int);
  select coalesce(seconds, 0) into have from public.study_daily where user_id = auth.uid() and day = d;
  room := greatest(0, 57600 - coalesce(have, 0));
  secs := least(secs, room);
  if secs <= 0 then return 0; end if;
  insert into public.study_daily(user_id, day, seconds) values (auth.uid(), d, secs)
  on conflict (user_id, day) do update set seconds = public.study_daily.seconds + excluded.seconds;
  return secs;
end $$;

-- Week starts on Saturday (Cairo). Top 20 plus the caller's own row.
create or replace function public.study_leaderboard(p_period text) returns table(rank bigint, nickname text, minutes bigint, is_me boolean)
language plpgsql stable security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  return query
  with t as (
    select b.user_id, b.nickname, coalesce(sum(d.seconds) filter (where p_period = 'all' or d.day >= wk), 0) / 60 as m
    from public.study_board b left join public.study_daily d on d.user_id = b.user_id group by b.user_id, b.nickname
  ), r as (select t.user_id, t.nickname, t.m, rank() over (order by t.m desc) rk from t where t.m > 0 or t.user_id = auth.uid())
  select r.rk, r.nickname, r.m::bigint, (r.user_id = auth.uid()) from r where r.rk <= 20 or r.user_id = auth.uid() order by r.rk, r.nickname;
end $$;

create or replace function public.study_me() returns table(joined boolean, nickname text, week_minutes bigint, total_minutes bigint)
language plpgsql stable security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date; nk text;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  select b.nickname into nk from public.study_board b where b.user_id = auth.uid();
  return query select nk is not null, nk,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid() and day >= wk), 0) / 60,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid()), 0) / 60;
end $$;

revoke all on function public.study_join(text), public.study_leave(), public.study_start(int), public.study_stop(), public.study_leaderboard(text), public.study_me() from public, anon;
grant execute on function public.study_join(text), public.study_leave(), public.study_start(int), public.study_stop(), public.study_leaderboard(text), public.study_me() to authenticated;
