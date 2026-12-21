-- Rollback: drop the English country column.
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS country_en;
