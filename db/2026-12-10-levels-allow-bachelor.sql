-- 2026-12-10: allow the new 'bachelor' level on scholarships (trial first).
-- Widens one check constraint; no data changes.
ALTER TABLE scholarships DROP CONSTRAINT IF EXISTS scholarships_levels_check;
ALTER TABLE scholarships ADD CONSTRAINT scholarships_levels_check
  CHECK (levels <@ ARRAY['bachelor'::text, 'master'::text, 'phd'::text, 'diploma'::text, 'research'::text]);
