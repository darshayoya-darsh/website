-- ٣١ ديسمبر ٢٠٢٦: نافذة التقاط الإشعار الأسبوعي بقت ٣ ساعات بدل ٣٠ دقيقة.
--
-- السبب: لو الداتابيز كانت نايمة وقت المعاد (حصل فعلًا ٢٤ ديسمبر: مفيش تشغيل للـcron
-- بين 15:00 و18:16 UTC والمعاد كان 17:00 UTC) الأسبوع كله كان يضيع. إشعار متأخر أنفع
-- من إشعار مش موجود، والـdedupe_key بيمنع أي تكرار.
--
-- مُطبَّق على التجريبي (jmasuuflxbpomzodiyqo) الأول، وبعدين على الحي (nhufspxzwbtvmamukpoa).
-- قراءة فقط غير الدالة دي؛ الإعداد (weekly_notice) ما بيتلمسش.
create or replace function public.notif_weekly_run()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $f$
declare
  s public.weekly_notice; ln timestamp; d date; due_l timestamp; due_at timestamptz; n int := 0;
begin
  select * into s from public.weekly_notice where id = true;
  if not found or not s.enabled or btrim(coalesce(s.title,'')) = '' then return 0; end if;
  ln := now() at time zone s.tz;
  d := ln::date - ((extract(isodow from ln)::int - s.weekday + 7) % 7);
  due_l := d + s.at_time;
  if due_l > ln then return 0; end if;
  due_at := due_l at time zone s.tz;
  if due_at < s.first_at then return 0; end if;
  if ln >= due_l + interval '3 hours' then return 0; end if;
  insert into public.notifications (source, event_key, title, body, link, dedupe_key, status)
  values ('manual','weekly.fixed', s.title, s.body, null, 'weekly:' || to_char(due_l,'YYYY-MM-DD'), 'live')
  on conflict (dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $f$;
