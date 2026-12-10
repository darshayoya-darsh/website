-- Rollback of 2026-12-10-levels-allow-bachelor.sql
-- Run only after no row uses 'bachelor' (the ADD fails if one does).
ALTER TABLE scholarships DROP CONSTRAINT IF EXISTS scholarships_levels_check;
ALTER TABLE scholarships ADD CONSTRAINT scholarships_levels_check
  CHECK (levels <@ ARRAY['master'::text, 'phd'::text, 'diploma'::text, 'research'::text]);
