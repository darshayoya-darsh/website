-- Weekly fixed-message notification for every user, through the in-app bell.
-- One shared row per week (unique dedupe key), so it never repeats per login or per device.
-- Created lazily by the first bell/feed call after the scheduled time. No cron, no push.
-- Ships DISABLED (enabled = false). Nothing is delivered until the super admin turns it on.
begin;

create table if not exists public.weekly_notice (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  weekday smallint not null default 4 check (weekday between 1 and 7),   -- ISO: 1 Monday ... 4 Thursday ... 7 Sunday
  at_time time not null default '19:00',
  tz text not null default 'Africa/Cairo',
  first_at timestamptz not null default '2026-12-10 19:00:00+02',
  title text not null check (char_length(title) between 2 and 140),
  body text not null default '' check (char_length(body) <= 600),
  updated_at timestamptz not null default now()
);

insert into public.weekly_notice (id, enabled, title, body) values (true, false,
$t$🌿 وشمسُ الخميسِ إذ تغيب، زِدْ في الصلاةِ على الحبيب ﷺ.$t$,
$b$اللهم صلِّ وسلم وبارك على سيدنا محمد، صلاةً تملأ بها قلوبنا نورًا، وتشرح بها صدورنا، وترزقنا بها شفاعته يوم القيامة. 🤍$b$)
on conflict (id) do nothing;

alter table public.weekly_notice enable row level security;
revoke all on public.weekly_notice from anon, authenticated, public;
drop policy if exists wn_super_select on public.weekly_notice;
create policy wn_super_select on public.weekly_notice for select to authenticated using (public.is_super());
drop policy if exists wn_super_update on public.weekly_notice;
create policy wn_super_update on public.weekly_notice for update to authenticated using (public.is_super()) with check (public.is_super());
grant select on public.weekly_notice to authenticated;
grant update (enabled, weekday, at_time, first_at, title, body) on public.weekly_notice to authenticated;

-- Creates this week's shared notification once, when it is due. Only the latest due
-- occurrence is ever created, so a missed Thursday is never followed by a double send.
create or replace function public.notif_weekly_ensure() returns void
language plpgsql security definer set search_path to 'public' as $$
declare s public.weekly_notice; ln timestamp; d date; due_l timestamp; due_at timestamptz;
begin
  select * into s from public.weekly_notice where id;
  if s.id is null or not s.enabled then return; end if;
  ln := now() at time zone s.tz;
  d := ln::date - ((extract(isodow from ln)::int - s.weekday + 7) % 7);
  due_l := d + s.at_time;
  if due_l > ln then due_l := due_l - interval '7 days'; end if;
  due_at := due_l at time zone s.tz;
  if due_at < s.first_at then return; end if;
  insert into public.notifications (source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by, created_at, pushed_at)
  values ('manual', 'weekly.fixed', s.title, s.body, null, null, null, null,
          'weekly:' || to_char(due_l, 'YYYY-MM-DD'), null, due_at, now())
  on conflict (dedupe_key) do nothing;
end $$;
revoke all on function public.notif_weekly_ensure() from public, anon, authenticated;

-- The bell and the feed ask for the weekly row before they read.
create or replace function public.notif_unread() returns integer
language plpgsql security definer set search_path to 'public' as $$
declare c int;
begin
  if auth.uid() is null then return 0; end if;
  perform public.notif_weekly_ensure();
  select count(*) into c from public.notifications n
   where n.status = 'live' and public.notif_matches(n)
     and not exists (select 1 from public.notification_reads r where r.notification_id = n.id and r.user_id = auth.uid());
  return c;
end $$;

create or replace function public.notif_feed(p_limit integer default 50)
returns table(id bigint, created_at timestamptz, source text, event_key text, title text, body text, link text, is_read boolean)
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  perform public.notif_digest_ensure();
  perform public.notif_weekly_ensure();
  return query
    select n.id, n.created_at, n.source, n.event_key, n.title, n.body, n.link,
           (r.user_id is not null) as is_read
    from public.notifications n
    left join public.notification_reads r on r.notification_id = n.id and r.user_id = auth.uid()
    where n.status = 'live' and public.notif_matches(n)
    order by n.created_at desc, n.id desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

commit;
