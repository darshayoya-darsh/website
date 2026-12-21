-- 2026-12-10: English text for the scholarship body fields.
-- The table stores the Arabic text in coverage/eligibility/conditions/deadline/status_note
-- (name/ar are the bilingual pair). These columns hold the English version so the English
-- site never shows Arabic. Nullable: a row without English falls back to the Arabic.
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS coverage_en     text[];
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS eligibility_en  text[];
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS conditions_en   text[];
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS deadline_en     text;
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS status_note_en  text;
