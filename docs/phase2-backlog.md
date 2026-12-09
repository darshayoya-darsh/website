# Phase 2 backlog (recorded during phase 1, not started)

Items found while doing phase 1 security work. None of these is approved or executed yet.

## The academic list in the code and the academic list in the database have drifted
- The account form (src/AuthPage.tsx) builds its faculty / type / department / track
  dropdowns from constants in src/data.ts: FACULTIES, DEPARTMENTS, PROGRAMS and
  bylawTracksFor(). It never reads academic_courses.
- The database table academic_courses (2247 rows) holds 4 faculties, 4 departments
  (chemistry, physics-math, geology, biology), years 1-4, and 47 Arabic track names.
- Real profiles already carry values the table does not have: department
  'chem-industrial' (a distinguished programme) and 'zoology'; tracks such as
  'بايو خاص', 'خاصة', 'تطبيقية'.
- Consequence: a strict server-side check against academic_courses would reject
  real students. Phase 1 therefore validates profile fields by format only.
- Phase 2 job: decide one source of truth for the academic lists (table or code),
  then either seed the table from data.ts or read the form from the table, and only
  then add semantic validation to profile_save.
