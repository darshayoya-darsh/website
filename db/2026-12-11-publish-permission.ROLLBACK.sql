begin;
drop function if exists public.can_publish(text, text, text, smallint);
alter table public.admin_grants drop column if exists can_publish;
commit;
