-- رجوع تقوية إرسال الموبايل 2026-12-09
-- بيرجّع push_pending و push_done لنسخة 9 ديسمبر الصباح (بدون إعادة محاولة).
-- ملاحظة: عمود push_attempts بيفضل موجود (قيمته مش بتأثر على النسخة القديمة).
BEGIN;

create or replace function public.push_pending(p_secret text, p_limit integer default 20)
returns table (id bigint, title text, body text, link text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden';
  end if;
  return query
    select n.id, n.title, n.body, n.link
    from public.notifications n
    where n.status = 'live' and n.pushed_at is null
    order by n.id
    limit greatest(1, least(coalesce(p_limit, 20), 100));
end $$;

drop function if exists public.push_done(text, bigint, bigint[], bigint[], bigint[]);

create or replace function public.push_done(
  p_secret text, p_notification_id bigint,
  p_ok bigint[] default '{}'::bigint[], p_dead bigint[] default '{}'::bigint[]
) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden';
  end if;
  update public.notifications set pushed_at = now() where notifications.id = p_notification_id and notifications.pushed_at is null;
  update public.push_subscriptions set last_ok_at = now(), failed_count = 0 where push_subscriptions.id = any(coalesce(p_ok, '{}'::bigint[]));
  update public.push_subscriptions set failed_count = push_subscriptions.failed_count + 1 where push_subscriptions.id = any(coalesce(p_dead, '{}'::bigint[]));
  delete from public.push_subscriptions where push_subscriptions.failed_count >= 5;
end $$;

revoke all on function public.push_done(text, bigint, bigint[], bigint[]) from public;
grant execute on function public.push_done(text, bigint, bigint[], bigint[]) to anon, authenticated;

COMMIT;
