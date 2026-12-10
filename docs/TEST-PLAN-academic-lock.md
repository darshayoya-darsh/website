# Test plan — academic details lock (profiles_guard_academic)

Run on the **test project** only (`jmasuuflxbpomzodiyo`), never on live.
Apply `db/2026-12-10-profiles-academic-lock.sql` first, then run T1–T8.
If any test fails, run the rollback and report before touching anything else.

Accounts needed: a student account, a supervisor/track admin, the super admin.
API base: `https://<test-ref>.supabase.co` with the project's publishable key.
A student JWT comes from a normal sign-in; `$STU_JWT` below means that access token.

## T1 — student tries each guarded field directly (must be rejected)

For each field in `faculty`, `department`, `year`, `track`:

```
curl -s -X PATCH "$BASE/rest/v1/profiles?id=eq.$STUDENT_ID" \
  -H "apikey: $KEY" -H "Authorization: Bearer $STU_JWT" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d "{\"$FIELD\": <new value>}"
```

Expected for all four: HTTP 403 with message
`academic details can only be changed through a change request`, and the row unchanged.
Pass = 4 rejections, 0 changes.

## T2 — student changes a field to the same value (must not error)

PATCH `faculty` with the value already stored.
Expected: HTTP 200. The guard only fires on a real change.

## T3 — first assignment at sign-up still works

Create a fresh account through the sign-up screen and let the sign-up step fill the academic
details (they travel in user metadata and are applied when the profile row is still empty).
Expected: profile row gets faculty/department/year/track, no error, and an
`admin_audit` row `profiles.academic_change` whose `from` is all null.

## T4 — student's own profile edits outside the guarded set still work

PATCH `full_name` and `avatar_path` as the student.
Expected: HTTP 200, values changed.

## T5 — change request path

1. Student calls `profile_change_request(...)` for a new faculty.
   Expected: a row in `profile_change_requests` with status `pending`, profile unchanged.
2. Supervisor calls `profile_change_decide(<request id>, true)`.
   Expected: HTTP 200, profile updated to the requested values, request `approved`.
   This is the important one: it proves the SECURITY DEFINER path is not blocked.

## T6 — supervisor rejects a request

Same as T5 step 1, then `profile_change_decide(<id>, false)`.
Expected: request `rejected`, profile unchanged.

## T7 — admin panel edit

As the super admin (AAL2 session), change a student's year from the admin panel.
Expected: allowed, saved, audit row written.

## T8 — server-side write

`update public.profiles set year = year where id = '<student>';` from psql.
Expected: allowed (no trigger error).

## Cleanup

Delete the accounts and change requests created for the test, and confirm
`select count(*) from profile_change_requests` is back to its starting value.
