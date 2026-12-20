-- Fix: the 5-messages-a-day limit in inbox_guard never fired.
--
-- inbox_guard ran with the caller's rights, so its "count messages in the last day"
-- query was filtered by RLS on public.inbox_messages (students can only SELECT their
-- own rows... in fact only super admins have a SELECT policy at all), which made the
-- count always 0. Measured on the trial database on 2026-12-15: six inserts in a row
-- by one student all succeeded; after this change the seventh was refused with
-- «وصلت لحد الرسائل في اليوم».
--
-- The function now runs as its owner (security definer) with a pinned search_path.
-- It reads only a count; it returns nothing to the caller.
-- Rollback: db/2026-12-15-inbox-guard-definer-ROLLBACK.sql
begin;

create or replace function public.inbox_guard() returns trigger
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_count int;
begin
  if new.hp is not null and btrim(new.hp) <> '' then
    raise exception 'الرسالة اترفضت.' using errcode = '42501';
  end if;

  if new.body ~* '(https?://|www\.|\bt\.me/|\bwa\.me/)' then
    raise exception 'الرسالة فيها رابط. شيل الروابط وابعت تاني.' using errcode = '22023';
  end if;

  select count(*) into v_count
    from public.inbox_messages
   where user_id = new.user_id
     and created_at > now() - interval '1 day';

  if v_count >= 5 then
    raise exception 'وصلت لحد الرسائل في اليوم. جرّب تاني بكرة.' using errcode = '22023';
  end if;

  return new;
end $$;

commit;
