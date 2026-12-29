-- ٢٩ ديسمبر ٢٠٢٦ — القياس الداخلي (البند ٥ من برنامج التطوير).
-- آمن يتنفّذ أكتر من مرة. مفيش أي بيانات شخصية: لا IP ولا إيميل، ومن غير Google.
--
-- الحجم: مش صف لكل فتحة صفحة. صف واحد لكل (يوم + مسار) فيه عدّاد، وصف واحد لكل
-- (يوم + جلسة) للزوار الفريدين. القياس الفعلي: ~٢٠٠–٢٩٠ بايت لصف اليوميات و~١١٥
-- بايت لصف الجلسة. عند ١٠ آلاف طالب × ٢٠ صفحة في اليوم: ~٢٥ ميجا لليوميات (سقف ١٨٠
-- يوم) + ~٨ ميجا للجلسات (سقف ٧ أيام) = أقل من ٣٥ ميجا وبيقف عند كده.
-- لو خزّنّا صف لكل فتحة كان هيبقى ~٣٠ ميجا في اليوم الواحد.

begin;

create table if not exists public.usage_daily (
  d date not null,
  path text not null check (length(path) between 1 and 80),
  section text not null check (length(section) between 1 and 30),
  views bigint not null default 0,
  signed_in_views bigint not null default 0,
  primary key (d, path)
);
create table if not exists public.usage_sessions (
  d date not null,
  session_id text not null check (length(session_id) between 8 and 40),
  signed_in boolean not null default false,
  primary key (d, session_id)
);

alter table public.usage_daily enable row level security;
alter table public.usage_sessions enable row level security;
revoke all on public.usage_daily from anon, authenticated;
revoke all on public.usage_sessions from anon, authenticated;

-- الكتابة عن طريق الدالة بس: الزائر والطالب يقدروا يحسبوا فتحة، ومحدش يقدر يقرأ الجداول.
create or replace function public.usage_hit(p_path text, p_section text, p_signed_in boolean, p_session text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_path text := left(regexp_replace(coalesce(p_path,''), '[?#].*$', ''), 80);
        v_sec  text := left(coalesce(nullif(p_section,''),'home'), 30);
        v_sess text := left(coalesce(p_session,''), 40);
        v_day  date := (now() at time zone 'Africa/Cairo')::date;
begin
  if length(v_path) < 1 or length(v_sess) < 8 then return; end if;
  insert into public.usage_daily (d, path, section, views, signed_in_views)
  values (v_day, v_path, v_sec, 1, case when p_signed_in then 1 else 0 end)
  on conflict (d, path) do update
    set views = public.usage_daily.views + 1,
        signed_in_views = public.usage_daily.signed_in_views + case when p_signed_in then 1 else 0 end;
  insert into public.usage_sessions (d, session_id, signed_in)
  values (v_day, v_sess, coalesce(p_signed_in,false))
  on conflict (d, session_id) do nothing;
end $fn$;
grant execute on function public.usage_hit(text, text, boolean, text) to anon, authenticated;

-- القراءة للسوبر أدمن/الأدمن بس.
create or replace function public.usage_report(p_days integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $fn$
declare v_days integer := greatest(1, least(coalesce(p_days, 14), 120));
        since date := ((now() at time zone 'Africa/Cairo')::date - v_days + 1);
        known text[] := array['home','academic','tools','research','activities','community','alumni','scholarships','experiences','opportunities','news','about','contact','report','account','notifications','signin','privacy','terms','notes','admin'];
begin
  if not (public.is_super() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', v_days,
    'total_views', (select coalesce(sum(views),0) from public.usage_daily where d >= since),
    'signed_in_views', (select coalesce(sum(signed_in_views),0) from public.usage_daily where d >= since),
    'unique_visitors', (select count(distinct session_id) from public.usage_sessions where d >= since),
    'by_section', (select coalesce(jsonb_agg(jsonb_build_object('section', section, 'views', views) order by views desc), '[]'::jsonb)
                   from (select section, sum(views) views from public.usage_daily where d >= since group by section) s),
    'unused_sections', (select coalesce(jsonb_agg(k order by k), '[]'::jsonb) from unnest(known) k
                        where k not in (select distinct section from public.usage_daily where d >= since)),
    'by_day', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'views', views, 'visitors', visitors) order by d), '[]'::jsonb)
               from (select u.d, sum(u.views) views, (select count(*) from public.usage_sessions s where s.d = u.d) visitors
                     from public.usage_daily u where u.d >= since group by u.d) x),
    'top_paths', (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'views', views) order by views desc), '[]'::jsonb)
                  from (select path, sum(views) views from public.usage_daily where d >= since group by path order by sum(views) desc limit 15) p)
  );
end $fn$;
revoke all on function public.usage_report(integer) from anon;
grant execute on function public.usage_report(integer) to authenticated;

-- التنظيف اليومي: اليوميات ١٨٠ يوم، الجلسات ٧ أيام.
create or replace function public.usage_cleanup()
returns void language sql security definer set search_path to 'public' as $fn$
  delete from public.usage_daily where d < ((now() at time zone 'Africa/Cairo')::date - 179);
  delete from public.usage_sessions where d < ((now() at time zone 'Africa/Cairo')::date - 6);
$fn$;
revoke all on function public.usage_cleanup() from anon, authenticated;

commit;

-- pg_cron: يوميًا 02:25 بتوقيت القاهرة. (لو الكرون مش متاح، الدالة بتتنادى من أي مجدول.)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where command ilike '%usage_cleanup%') then
      perform cron.schedule('usage-rollup-clean', '25 2 * * *', 'select public.usage_cleanup()');
    end if;
  end if;
end $$;
