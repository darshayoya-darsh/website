-- Contact form protection for public.inbox_messages.
--
-- The live contact/report form does not send email: it inserts a row here.
-- So the abuse protections belong here, not in the Worker.
--
-- Applied on the live project (10 Dec 2026) after Mustafa's approval; the checks below are
-- running on live. Re-running this file is safe: it only creates or replaces what it names.
-- Rollback: db/2026-12-10-inbox-guard-ROLLBACK.sql
--
-- What it adds:
--   * a hidden field (hp) the page sends empty; a bot that fills every field is refused;
--   * no links in the message body (the page field already carries the page address for reports);
--   * at most 5 messages per student per rolling day.

begin;

alter table public.inbox_messages add column if not exists hp text;

create or replace function public.inbox_guard() returns trigger
language plpgsql
set search_path to 'public'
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

drop trigger if exists inbox_guard_t on public.inbox_messages;
create trigger inbox_guard_t
  before insert on public.inbox_messages
  for each row execute function public.inbox_guard();

commit;
