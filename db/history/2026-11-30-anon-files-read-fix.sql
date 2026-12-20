-- Bug: files_select_scoped (created 2026-11-28) applies to PUBLIC, so Postgres
-- evaluates can_manage_cat for anon reads too, but EXECUTE was granted to
-- authenticated only. Every anon SELECT on files failed with 42501, and the
-- worker swallowed it and returned [] — course pages showed no files to anyone.
-- Fix: let anon execute the category-aware guards. Both are SECURITY DEFINER and
-- return false for anon, so this changes no permissions, it just stops the error.
grant execute on function public.can_manage_cat(text,text,text,smallint) to anon;
grant execute on function public.can_manage_full_cat(text,text,text,smallint) to anon;
