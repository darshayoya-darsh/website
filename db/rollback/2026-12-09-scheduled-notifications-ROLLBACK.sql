-- Rollback for db/2026-12-09-scheduled-notifications.sql
-- Restores the bell/feed functions to their weekly-only form and removes the table.
-- Notifications already delivered from a scheduled row stay in the bell (status 'live'),
-- because removing a message a student already saw is not part of undoing the feature.
begin;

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

drop function if exists public.notif_scheduled_ensure();
drop table if exists public.scheduled_notifications;

commit;
