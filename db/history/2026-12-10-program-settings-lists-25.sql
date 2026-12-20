-- Phase 2 (source unification): allow the programme cards' full career and gain lists to live in the database.
-- The code has one programme (bio-analysis) with 21 career items; the old check stopped at 10, which would have
-- silently dropped 11 items when the data moved into the table. Nothing else changes.
-- Applied on the trial project first (jmasuuflxbpomzodiyqo). Ready for live with owner approval.
begin;
alter table public.program_settings drop constraint if exists program_settings_careers_check;
alter table public.program_settings add constraint program_settings_careers_check
    check (careers is null or coalesce(array_length(careers, 1), 0) <= 25);
alter table public.program_settings drop constraint if exists program_settings_gains_check;
alter table public.program_settings add constraint program_settings_gains_check
    check (gains is null or coalesce(array_length(gains, 1), 0) <= 25);
commit;
