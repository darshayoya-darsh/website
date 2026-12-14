begin;
create or replace function public.inbox_guard() returns trigger
language plpgsql set search_path to 'public'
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
