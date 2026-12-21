-- Rollback: drop the unique-code index, then restore the girls' geology rows from the backup.
begin;
drop index if exists public.acad_unique_code;
\i db/2026-11-30-acad-girls-geology-backup.sql
commit;
