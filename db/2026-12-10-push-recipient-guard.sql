-- Private recipients must never turn into broad audiences. No sends or row changes.
begin;
create or replace function public.push_targets(p_secret text, p_notification_id bigint)
returns table (sub_id bigint, endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '')
       <> encode(extensions.digest(p_secret, 'sha256'), 'hex') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select s.id, s.endpoint, s.p256dh, s.auth_key
    from public.notifications n
    join public.profiles pr on n.user_id is null or pr.id = n.user_id
    join public.push_subscriptions s on s.user_id = pr.id
    where n.id = p_notification_id
      and n.status = 'live'
      and pr.status = 'active'
      and s.failed_count < 5
      and (n.faculty is null or pr.faculty = n.faculty)
      and (n.department is null or pr.department = n.department)
      and (n.year is null or pr.year = n.year)
      and (n.track is null or pr.track = n.track)
      and (n.user_id is not null or (
        n.event_key not in ('suggestion', 'push.canary')
        and n.event_key not like 'private.%'
        and n.event_key not like 'push.canary.%'
      ));
end $$;
-- CREATE OR REPLACE preserves the existing owner and EXECUTE ACL.
commit;
