-- Rollback for db/2026-12-07-profile-save.sql: drop the function, restore nothing else
-- (no grant was changed by the forward migration).
begin;
drop function if exists public.profile_save(text,text,text,smallint,text,text,text,text[]);
commit;
