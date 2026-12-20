-- Rollback: drop the English extra-link label column.
ALTER TABLE public.scholarships DROP COLUMN IF EXISTS extra_label_en;
