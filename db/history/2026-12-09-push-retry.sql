-- 2026-12-09 · تقوية إرسال إشعارات الموبايل (بند التقوية بعد عطل 9 ديسمبر)
-- 1) push_done ما يعلّمش الإشعار "اتبعت" لو كل المحاولات فشلت: الإشعار يفضل مستني ويتعاد في الدورة اللي بعدها.
-- 2) عمود push_attempts: بعد 5 محاولات فاشلة الإشعار يتقفل بدل ما يفضل يعيد للأبد.
-- 3) الاشتراك الميت (404/410 من جوجل) يتشال فورًا، مش بعد 5 محاولات.
-- الترتيب: القاعدة الأول، وبعدها نشر الـWorker. النسخة القديمة من الـWorker (4 وسائط) لسه شغالة بعد التطبيق.
BEGIN;

alter table public.notifications add column if not exists push_attempts integer not null default 0;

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
    where n.status = 'live' and n.pushed_at is null and n.push_attempts < 5
    order by n.id
    limit greatest(1, least(coalesce(p_limit, 20), 100));
end $$;

drop function if exists public.push_done(text, bigint, bigint[], bigint[]);

create or replace function public.push_done(
  p_secret text,
  p_notification_id bigint,
  p_ok bigint[] default '{}'::bigint[],
  p_dead bigint[] default '{}'::bigint[],
  p_gone bigint[] default '{}'::bigint[]
) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden';
  end if;

  -- نجاح (حتى لو جزئي): الإشعار اتبعت خلاص
  update public.notifications
     set pushed_at = now(), push_attempts = push_attempts + 1
   where notifications.id = p_notification_id and notifications.pushed_at is null
     and coalesce(array_length(p_ok, 1), 0) > 0;

  -- فشل مؤقت: عدّاد محاولة بس، والإشعار يفضل مستني الدورة الجاية
  update public.notifications
     set push_attempts = push_attempts + 1
   where notifications.id = p_notification_id and notifications.pushed_at is null;

  -- بعد 5 محاولات فاشلة: يتقفل بدل ما يفضل في الطابور للأبد
  update public.notifications
     set pushed_at = now()
   where notifications.id = p_notification_id and notifications.pushed_at is null and notifications.push_attempts >= 5;

  -- اشتراك ميت (404/410): يتشال فورًا
  delete from public.push_subscriptions where push_subscriptions.id = any(coalesce(p_gone, '{}'::bigint[]));

  -- فشل مؤقت على الاشتراك: عدّاد، ويتشال لو وصل 5
  update public.push_subscriptions set failed_count = push_subscriptions.failed_count + 1
   where push_subscriptions.id = any(coalesce(p_dead, '{}'::bigint[]));
  delete from public.push_subscriptions where push_subscriptions.failed_count >= 5;

  -- نجاح: تصفير عدّاد الفشل
  update public.push_subscriptions set last_ok_at = now(), failed_count = 0
   where push_subscriptions.id = any(coalesce(p_ok, '{}'::bigint[]));
end $$;

revoke all on function public.push_done(text, bigint, bigint[], bigint[], bigint[]) from public;
grant execute on function public.push_done(text, bigint, bigint[], bigint[], bigint[]) to anon, authenticated;

COMMIT;
