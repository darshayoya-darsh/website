# Phase 1, last step: protected writes for the personal profile

Status: function text agreed, nothing executed. No migration has been applied and no
grant has been changed.

## What changes
Student profile writes move from a direct REST PATCH on /rest/v1/profiles to one
SECURITY DEFINER function, public.profile_save, that takes the row identity from
auth.uid() only and validates every field by format.

## Order of work (this order is load-bearing, do not reorder)
1. Apply public.profile_save to the database. Owner approval required.
   The function is created and granted to authenticated. Nothing is revoked here.
2. Switch the frontend to rpc('profile_save', ...) on the test lane only, and prove
   that name, academic details, photo and language all still save there.
3. Publish the frontend live. Owner approval required.
4. Only after a waiting period, revoke the column UPDATE grant on profiles from
   authenticated. Owner approval required. This is a separate, later step, not part
   of the same execution.

## Why step 4 waits
- The live build still PATCHes profiles directly. Revoking while that build is live
  would break saving the personal profile for every real student.
- A browser tab opened before the publish keeps running the old bundle, so an old
  copy can keep PATCHing after the deploy. Step 4 must not happen on the same day as
  the publish; wait at least a day, and check the API logs for PATCH requests on
  /rest/v1/profiles before revoking.

## Statements
Revoke (step 4):
    revoke update (avatar_path, department, faculty, full_name, lang, track, year)
      on public.profiles from authenticated;

Rollback (restores direct PATCH immediately):
    grant update (avatar_path, department, faculty, full_name, lang, track, year)
      on public.profiles to authenticated;

## Untouched
role, status, email and id stay non-writable by clients. No RLS policy changes.
No admin role or grant changes.
