-- رجوع كامل عن 2026-12-09-suggestion-notify.sql
begin;

drop trigger if exists notif_t_term_sugg on public.term_suggestions;
drop trigger if exists notif_t_sugg on public.suggestions;
drop trigger if exists notif_t_int_sugg on public.interest_suggestions;

drop function if exists public.notif_sugg_status();
drop function if exists public.notif_user(uuid, text, text, text, text, text);

-- إرجاع المطابقة الأصلية (بدون user_id)
create or replace function public.notif_matches(n public.notifications) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and coalesce(n.faculty, p.faculty) = p.faculty
      and (n.department is null or n.department = p.department)
      and (n.year is null or n.year = p.year)
      and (n.track is null or n.track = coalesce(p.track, ''))
  );
$$;
revoke all on function public.notif_matches(public.notifications) from anon, public;

-- إرجاع push_targets الأصلية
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

drop index if exists public.notifications_user_idx;
alter table public.notifications drop column if exists user_id;

commit;
