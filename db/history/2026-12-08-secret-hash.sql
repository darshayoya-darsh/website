-- 2026-12-08 · بند الأمان 7: السر الداخلي مابقاش قيمة عادية في القاعدة
-- الفكرة: القاعدة تخزن hash بس (sha256)، والقيمة نفسها تفضل في Cloudflare Secrets.
-- التطبيق لازم يكون مع تدوير السر في نفس الوقت: سكربت db/apply-secret-hash.sh
BEGIN;
create extension if not exists pgcrypto;
alter table public.push_secret add column if not exists token_hash text;
alter table public.rate_secret add column if not exists token_hash text;
-- الحشو من القيمة الحالية (نفس السر الموجود في Cloudflare)
-- السر بيتدوّر وقت التطبيق: القيمة الجديدة تتكتب في Cloudflare، والـhash بتاعها بس هو اللي يدخل القاعدة
update public.push_secret set token_hash = :'push_hash';
update public.rate_secret  set token_hash = :'rate_hash';
CREATE OR REPLACE FUNCTION public.notif_digest_run(p_secret text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s public.notify_settings; wk text; n integer := 0;
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  select * into s from public.notify_settings where notify_settings.id;
  if not coalesce(s.digest_enabled, false) then return 0; end if;
  wk := to_char(date_trunc('week', now()), 'IYYY-IW');
  insert into public.notifications(source, event_key, title, body, link, faculty, department, year, dedupe_key)
  select 'digest', 'digest.weekly', 'ملخص الأسبوع',
         'نزل ' || count(*) || ' تحديث في أسبوعك: ' || left(string_agg(title, ' · '), 300),
         '/notifications', faculty, department, year,
         'digest:' || wk || ':' || coalesce(faculty,'') || ':' || coalesce(department,'') || ':' || coalesce(year::text,'')
  from (
    select distinct title, faculty, department, year
    from public.notifications
    where source = 'auto' and status = 'live'
      and created_at >= date_trunc('week', now()) - interval '7 days'
      and created_at < date_trunc('week', now())
  ) x
  group by faculty, department, year
  on conflict (dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $function$
;
CREATE OR REPLACE FUNCTION public.push_done(p_secret text, p_notification_id bigint, p_ok bigint[] DEFAULT '{}'::bigint[], p_dead bigint[] DEFAULT '{}'::bigint[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  update public.notifications set pushed_at = now() where notifications.id = p_notification_id and notifications.pushed_at is null;
  update public.push_subscriptions set last_ok_at = now(), failed_count = 0 where push_subscriptions.id = any(coalesce(p_ok, '{}'));
  update public.push_subscriptions set failed_count = push_subscriptions.failed_count + 1 where push_subscriptions.id = any(coalesce(p_dead, '{}'));
  delete from public.push_subscriptions where push_subscriptions.failed_count >= 5;
end $function$
;
CREATE OR REPLACE FUNCTION public.push_pending(p_secret text, p_limit integer DEFAULT 20)
 RETURNS TABLE(id bigint, title text, body text, link text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  return query
    select n.id, n.title, n.body, n.link
    from public.notifications n
    where n.status = 'live' and n.pushed_at is null
    order by n.id
    limit greatest(1, least(coalesce(p_limit, 20), 100));
end $function$
;
CREATE OR REPLACE FUNCTION public.push_targets(p_secret text, p_notification_id bigint)
 RETURNS TABLE(sub_id bigint, endpoint text, p256dh text, auth_key text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  return query
    select s.id, s.endpoint, s.p256dh, s.auth_key
    from public.push_subscriptions s
    join public.profiles pr on pr.id = s.user_id
    join public.notifications n on n.id = p_notification_id
    where n.status = 'live'
      and (n.faculty is null or pr.faculty = n.faculty)
      and (n.department is null or pr.department = n.department)
      and (n.year is null or pr.year = n.year)
      and (n.track is null or pr.track = n.track)
      and s.failed_count < 5;
end $function$
;
CREATE OR REPLACE FUNCTION public.rate_hit(p_key text, p_cap integer, p_window_ms integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_now timestamptz := now();
  v_hits timestamptz[];
  v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json->>'x-azu-rl';
begin
  if v_hdr is null or encode(digest(v_hdr,'sha256'),'hex') <> (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_cap < 1 or p_cap > 100000 or p_window_ms < 1000 or p_window_ms > 86400000 or length(p_key) > 200 then
    raise exception 'bad args';
  end if;
  insert into rate_buckets(key, hits) values (p_key, '{}') on conflict (key) do nothing;
  select hits into v_hits from rate_buckets where key = p_key for update;
  v_hits := array(select h from unnest(coalesce(v_hits, '{}')) as h where v_now - h < (p_window_ms || ' milliseconds')::interval);
  if coalesce(array_length(v_hits, 1), 0) >= p_cap then
    update rate_buckets set hits = v_hits where key = p_key;
    return true;
  end if;
  update rate_buckets set hits = v_hits || v_now where key = p_key;
  return false;
end $function$
;
alter table public.push_secret alter column token drop not null;
alter table public.rate_secret  alter column v drop not null;
update public.push_secret set token = null;
update public.rate_secret  set v = null;
COMMIT;
