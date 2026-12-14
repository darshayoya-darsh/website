-- تنبيه تلقائي قبل الامتحان: رسالة في جرس الإشعارات قبل الامتحان بـ٣ أيام وباليوم السابق.
--
-- Same lazy pattern as the weekly notice and the scheduled notifications: no cron and no
-- worker change. The row is created by the first bell/feed call that happens at or after the
-- reminder moment, and only once (dedupe key exam:<schedule id>:d3 / :d1), so a student who
-- opens the app late still gets it, and a student who opens it twice does not get two copies.
--
-- Audience comes from the exam's own row (faculty, department, year, track), so only the
-- cohort that actually sits that exam sees it. The reminder moment is Cairo's 09:00 on the
-- due day; the hour and the on/off switch live in notif_exam_settings (super admin only).
-- Rollback: db/2026-12-15-exam-reminders-ROLLBACK.sql
begin;

create table if not exists public.notif_exam_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  due_hour time not null default '09:00',
  updated_at timestamptz not null default now()
);
insert into public.notif_exam_settings (id) values (true) on conflict (id) do nothing;

alter table public.notif_exam_settings enable row level security;
revoke all on public.notif_exam_settings from anon, public;
grant select on public.notif_exam_settings to authenticated;
grant update (enabled, due_hour) on public.notif_exam_settings to authenticated;
drop policy if exists nes_super_select on public.notif_exam_settings;
create policy nes_super_select on public.notif_exam_settings for select to authenticated using (public.is_super());
drop policy if exists nes_super_update on public.notif_exam_settings;
create policy nes_super_update on public.notif_exam_settings for update to authenticated using (public.is_super()) with check (public.is_super());

create or replace function public.notif_exam_ensure() returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  today_c date := (now() at time zone 'Africa/Cairo')::date;
  cfg public.notif_exam_settings;
  r record;
  days int;
  due_at timestamptz;
  ttl text;
  bdy text;
begin
  select * into cfg from public.notif_exam_settings where id;
  if cfg.id is null or not cfg.enabled then return; end if;
  for r in
    select s.id, s.faculty, s.department, s.year, s.track, s.course, s.exam_date, s.start_time, s.room
      from public.schedules s
     where s.sched_type = 'exam' and s.exam_date is not null
       and s.exam_date between today_c and today_c + 3
  loop
    days := r.exam_date - today_c;
    if days not in (1, 3) then continue; end if;
    due_at := ((r.exam_date - days)::timestamp + cfg.due_hour) at time zone 'Africa/Cairo';
    if now() < due_at then continue; end if;
    if days = 3 then
      ttl := 'امتحانك بعد ٣ أيام · Exam in 3 days';
      bdy := 'امتحان ' || r.course || ' يوم ' || to_char(r.exam_date, 'DD/MM/YYYY') || ' الساعة ' || substr(r.start_time::text, 1, 5)
             || coalesce(' في ' || r.room, '') || '. راجع من صفحة المادة.' || chr(10) || chr(10)
             || r.course || ' exam in 3 days — ' || to_char(r.exam_date, 'DD/MM/YYYY') || ' at ' || substr(r.start_time::text, 1, 5)
             || coalesce(', ' || r.room, '') || '. Review from the course page.';
    else
      ttl := 'امتحانك بكرة · Exam tomorrow';
      bdy := 'امتحان ' || r.course || ' بكرة ' || to_char(r.exam_date, 'DD/MM/YYYY') || ' الساعة ' || substr(r.start_time::text, 1, 5)
             || coalesce(' في ' || r.room, '') || '. راجع من صفحة المادة.' || chr(10) || chr(10)
             || r.course || ' exam tomorrow — ' || to_char(r.exam_date, 'DD/MM/YYYY') || ' at ' || substr(r.start_time::text, 1, 5)
             || coalesce(', ' || r.room, '') || '. Review from the course page.';
    end if;
    insert into public.notifications (source, event_key, title, body, link, faculty, department, year, track, dedupe_key, created_by, created_at, pushed_at)
    values ('auto', 'exam', ttl, bdy, '/tools/schedule', r.faculty, r.department, r.year, r.track,
            'exam:' || r.id || ':d' || days, null, due_at, now())
    on conflict (dedupe_key) do nothing;
  end loop;
end $$;
revoke all on function public.notif_exam_ensure() from public, anon, authenticated;

-- The bell and the feed ask for exam reminders before they read.
create or replace function public.notif_feed(p_limit integer default 50)
returns table(id bigint, created_at timestamptz, source text, event_key text, title text, body text, link text, is_read boolean)
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  perform public.notif_digest_ensure();
  perform public.notif_weekly_ensure();
  perform public.notif_scheduled_ensure();
  perform public.notif_exam_ensure();
  return query
    select n.id, n.created_at, n.source, n.event_key, n.title, n.body, n.link,
           (r.user_id is not null) as is_read
    from public.notifications n
    left join public.notification_reads r on r.notification_id = n.id and r.user_id = auth.uid()
    where n.status = 'live' and public.notif_matches(n)
    order by n.created_at desc, n.id desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

create or replace function public.notif_unread()
returns integer language plpgsql security definer set search_path to 'public' as $$
declare c int;
begin
  if auth.uid() is null then return 0; end if;
  perform public.notif_weekly_ensure();
  perform public.notif_scheduled_ensure();
  perform public.notif_exam_ensure();
  select count(*) into c from public.notifications n
   where n.status = 'live' and public.notif_matches(n)
     and not exists (select 1 from public.notification_reads r where r.notification_id = n.id and r.user_id = auth.uid());
  return c;
end $$;

commit;
