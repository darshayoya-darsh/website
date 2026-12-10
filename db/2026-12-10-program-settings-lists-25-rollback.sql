-- Rollback for 2026-12-10-program-settings-lists-25.sql.
-- Fails loudly if any row holds more than 10 items, instead of quietly trimming content.
begin;
do $$
begin
    if exists (select 1 from public.program_settings where coalesce(array_length(careers,1),0) > 10 or coalesce(array_length(gains,1),0) > 10) then
        raise exception 'rollback refused: some programme rows hold more than 10 career/gain items';
    end if;
end $$;
alter table public.program_settings drop constraint if exists program_settings_careers_check;
alter table public.program_settings add constraint program_settings_careers_check
    check (careers is null or coalesce(array_length(careers, 1), 0) <= 10);
alter table public.program_settings drop constraint if exists program_settings_gains_check;
alter table public.program_settings add constraint program_settings_gains_check
    check (gains is null or coalesce(array_length(gains, 1), 0) <= 10);
commit;
