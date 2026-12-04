BEGIN;
drop function if exists public.interest_suggestions_list(integer);
drop function if exists public.interest_suggest(text);
drop table if exists public.interest_suggestions;
COMMIT;
