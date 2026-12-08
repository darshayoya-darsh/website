-- Phase 1 security hardening, step 2 — approved by Mustafa (relayed 5:16 PM Dec 8, 2026).
--
-- 1) `authenticated` loses direct UPDATE on the seven profile columns. The only
--    remaining write path is public.profile_save() (security definer), and it is the
--    only one the live code uses: the live bundle calls rpc/profile_save and contains
--    no PATCH against /rest/v1/profiles.
--    Columns: full_name, faculty, department, year, track, lang, avatar_path.
--    role and status were never granted to authenticated and stay that way.
--
-- 2) public.log_login() is dropped. Nothing in the database depends on it: no trigger,
--    no function body, no policy and no view reference it. The frontend only probed for
--    its existence (loginLogReady), which is removed in the same change. The admin
--    sign-in log itself is unaffected: public.log_sign_in_session() still writes
--    admin_audit rows with action = 'sign_in' (6 rows on record at the time of writing).
--
-- Rollback: db/2026-12-08-sec-perms-2-ROLLBACK.sql

begin;

revoke update (full_name, faculty, department, year, track, lang, avatar_path)
    on table public.profiles from authenticated;

drop function if exists public.log_login();

commit;
