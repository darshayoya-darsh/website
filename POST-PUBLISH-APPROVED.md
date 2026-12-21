# Approved post-publish work (Dec 2, 2026 ~01:49 EET, approved by Mustafa via Main)
## Admin-panel roles (approved in full, Dec 2 02:09 relay)
- Super admin (Mustafa only): everything.
- Faculty admins: their own faculty's content and news.
- Dept and batch admins: their own scope.
- Sensitive sections (bylaws, programs, site text, toggles): super admin only.
## Also on the post-publish list (from Dec 2 01:51)
- Bulk upload.
- Admin-panel content editing.
- Web Push notifications: PWA + service worker, Supabase Edge Function sender, per-scope send from admin panel, free. After publish, after the admin content editor.
## Constraint
Do NOT start any of this before the publish decision unless Main explicitly says so.
## Mandatory condition from Mustafa (Dec 2 02:09 relay, right after approval)
Approval is conditional on a FULL end-to-end test of the whole platform (every new feature AND every old one):
- Gate 1: after building roles/editor work -> run the full E2E test, report results item by item, only then call it done.
- Gate 2: full regression before the publish.
- Report results to Main, never to Mustafa directly.
## Programming comparison section (decision Dec 2 09:06)
Stays hidden (COMPARE_OPEN=false). Later returns only rewritten from the bylaws: official program names and courses, NO job or ranking claims. Post-publish item.
