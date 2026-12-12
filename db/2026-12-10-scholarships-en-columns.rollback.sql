-- Rollback: drop the English body columns added on 2026-12-10.
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS coverage_en;
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS eligibility_en;
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS conditions_en;
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS deadline_en;
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS status_note_en;
