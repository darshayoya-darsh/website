-- الإشعار الأسبوعي: يتعلّم "اتبعت" بعد نجاح الإرسال فقط، مش وقت الإنشاء.
create or replace function public.notif_weekly_ensure() returns void
language plpgsql security definer set search_path to 'public' as $f$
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
  insert into public.notifications (source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by, created_at)
  values ('manual', 'weekly.fixed', s.title, s.body, null, null, null, null,
          'weekly:' || to_char(due_l, 'YYYY-MM-DD'), null, due_at)
  on conflict (dedupe_key) do nothing;
end $f$;
