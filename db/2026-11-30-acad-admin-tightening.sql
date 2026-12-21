-- Approved by Mustafa (2026-11-30): remove Geology from girls' faculties (Geology is boys-only per the bylaws)
-- and prevent duplicate course codes within the same division+term.
-- Backup of the deleted rows: db/2026-11-30-acad-girls-geology-backup.sql (382 rows, also the rollback data).
begin;
delete from public.academic_courses where dept = 'geology' and faculty in ('girls-cairo', 'girls-assiut');
create unique index if not exists acad_unique_code on public.academic_courses (faculty, dept, year, track, term, code) where code <> '';
commit;
