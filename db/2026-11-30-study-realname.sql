-- Study race shows the account's real name (profiles.full_name) instead of a chosen nickname.
-- Registered users only (every function needs auth.uid(); anon has no execute). Table was empty when applied.
alter table public.study_board drop constraint if exists study_board_nickname_check;
alter table public.study_board add constraint study_board_nickname_check check (char_length(nickname) between 2 and 100);
drop index if exists public.study_board_nick_uq; -- two students can share a name

create or replace function public.study_name_of(p_user uuid) returns text language sql stable security definer set search_path to 'public' as $$
  select nullif(left(btrim(regexp_replace(coalesce(p.full_name, ''), '\s+', ' ', 'g')), 100), '') from public.profiles p where p.id = p_user
$$;
revoke all on function public.study_name_of(uuid) from public, anon, authenticated;

-- The argument is ignored (kept so a cached old page does not break).
create or replace function public.study_join(p_nick text default null) returns text language plpgsql security definer set search_path to 'public' as $$
declare n text;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  n := public.study_name_of(auth.uid());
  if n is null or char_length(n) < 2 then raise exception 'اكتب اسمك الكامل في صفحة حسابك أولًا ثم انضم للسباق'; end if;
  if n ~ '[@<>/\\]' or n ~* 'https?:|www\.' then raise exception 'اسم حسابك فيه رموز أو روابط غير مقبولة. عدّله من صفحة حسابك ثم انضم'; end if;
  insert into public.study_board(user_id, nickname) values (auth.uid(), n)
  on conflict (user_id) do update set nickname = excluded.nickname;
  return n;
end $$;

create or replace function public.study_leaderboard(p_period text) returns table(rank bigint, nickname text, minutes bigint, is_me boolean)
language plpgsql stable security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  return query
  with t as (
    select b.user_id, coalesce(public.study_name_of(b.user_id), b.nickname) as nm, coalesce(sum(d.seconds) filter (where p_period = 'all' or d.day >= wk), 0) / 60 as m
    from public.study_board b left join public.study_daily d on d.user_id = b.user_id group by b.user_id, b.nickname
  ), r as (select t.user_id, t.nm, t.m, rank() over (order by t.m desc) rk from t where t.m > 0 or t.user_id = auth.uid())
  select r.rk, r.nm, r.m::bigint, (r.user_id = auth.uid()) from r where r.rk <= 20 or r.user_id = auth.uid() order by r.rk, r.nm;
end $$;

create or replace function public.study_me() returns table(joined boolean, nickname text, week_minutes bigint, total_minutes bigint)
language plpgsql stable security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date; nk text;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  select coalesce(public.study_name_of(b.user_id), b.nickname) into nk from public.study_board b where b.user_id = auth.uid();
  return query select nk is not null, nk,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid() and day >= wk), 0) / 60,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid()), 0) / 60;
end $$;

-- Moderation by account (names can repeat now). Root admin only; checked inside.
create or replace function public.study_admin_board() returns table(user_id uuid, name text, total_minutes bigint)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select b.user_id, coalesce(public.study_name_of(b.user_id), b.nickname), coalesce((select sum(d.seconds) from public.study_daily d where d.user_id = b.user_id), 0) / 60
    from public.study_board b order by 3 desc, 2 limit 500;
end $$;
create or replace function public.study_admin_remove_user(p_user uuid) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  delete from public.study_board where user_id = p_user;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.study_admin_board(), public.study_admin_remove_user(uuid) from public, anon;
grant execute on function public.study_admin_board(), public.study_admin_remove_user(uuid) to authenticated;
