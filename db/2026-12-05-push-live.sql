-- إشعارات الموبايل: تشغيل فعلي + مجدول الملخص الأسبوعي.
-- يطبّق جدول الاشتراكات، ويضيف بوابة سرّية للـ Worker (مفيش وصول مباشر للجداول).
begin;

create table if not exists public.push_subscriptions (
    id bigserial primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    endpoint text not null,
    p256dh text not null,
    auth_key text not null,
    user_agent text,
    created_at timestamptz not null default now(),
    last_ok_at timestamptz,
    failed_count smallint not null default 0,
    unique (endpoint)
);
alter table public.push_subscriptions alter column user_id set default auth.uid();
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
drop policy if exists ps_own_all on public.push_subscriptions;
create policy ps_own_all on public.push_subscriptions
    for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.notifications add column if not exists pushed_at timestamptz;
create index if not exists notifications_pending_idx on public.notifications (id) where pushed_at is null;

create table if not exists public.push_secret (
    id boolean primary key default true check (id),
    token text not null
);
alter table public.push_secret enable row level security;
revoke all on public.push_secret from anon, authenticated;
insert into public.push_secret(id, token) values (true, 'r7cpeOg6tK8MsFp7nH7rCiGg2876') on conflict (id) do update set token = excluded.token;

-- 1) الإشعارات المستحقة للإرسال
create or replace function public.push_pending(p_secret text, p_limit integer default 20)
returns table (id bigint, title text, body text, link text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or p_secret <> (select token from public.push_secret where id) then
    raise exception 'forbidden';
  end if;
  return query
    select n.id, n.title, n.body, n.link
    from public.notifications n
    where n.status = 'live' and n.pushed_at is null
    order by n.id
    limit greatest(1, least(coalesce(p_limit, 20), 100));
end $$;
revoke all on function public.push_pending(text, integer) from public;
grant execute on function public.push_pending(text, integer) to anon, authenticated;

-- 2) اشتراكات مستهدفة لإشعار واحد
create or replace function public.push_targets(p_secret text, p_notification_id bigint)
returns table (sub_id bigint, endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or p_secret <> (select token from public.push_secret where id) then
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
end $$;
revoke all on function public.push_targets(text, bigint) from public;
grant execute on function public.push_targets(text, bigint) to anon, authenticated;

-- 3) تعليم إشعار كمُرسل + تنظيف الاشتراكات الميتة
create or replace function public.push_done(p_secret text, p_notification_id bigint, p_ok bigint[] default '{}', p_dead bigint[] default '{}')
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or p_secret <> (select token from public.push_secret where id) then
    raise exception 'forbidden';
  end if;
  update public.notifications set pushed_at = now() where id = p_notification_id and pushed_at is null;
  update public.push_subscriptions set last_ok_at = now(), failed_count = 0 where id = any(coalesce(p_ok, '{}'));
  update public.push_subscriptions set failed_count = failed_count + 1 where id = any(coalesce(p_dead, '{}'));
  delete from public.push_subscriptions where failed_count >= 5;
end $$;
revoke all on function public.push_done(text, bigint, bigint[], bigint[]) from public;
grant execute on function public.push_done(text, bigint, bigint[], bigint[]) to anon, authenticated;

-- 4) الملخص الأسبوعي: يعمل لكل الطلبة مرة واحدة أسبوعيًا (مش مربوط بحساب داخل)
create or replace function public.notif_digest_run(p_secret text)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare s public.notify_settings; wk text; n integer := 0;
begin
  if p_secret is null or p_secret <> (select ps.token from public.push_secret ps where ps.id) then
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
end $$;
revoke all on function public.notif_digest_run(text) from public;
grant execute on function public.notif_digest_run(text) to anon, authenticated;

commit;
