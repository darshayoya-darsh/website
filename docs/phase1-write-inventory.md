# Phase 1 / step 4: every table a student writes to from the frontend

Scope: files under `src/` in the `english-ui` branch, read only. "Student" means any signed-in
account without admin rights. Admin-panel writes (`src/admin.ts`) are listed separately at the end.

| # | Table | Columns written | Where in the frontend | Path |
|---|-------|-----------------|-----------------------|------|
| 1 | profiles | avatar_path | src/auth.ts:295 | REST PATCH `/rest/v1/profiles?id=eq.<uid>` |
| 2 | profiles | name, year, track (patch object) | src/auth.ts:350 | REST PATCH `/rest/v1/profiles` |
| 3 | profiles | lang | src/langStore.ts:11 | REST PATCH `/rest/v1/profiles` |
| 4 | course_progress | user_id, course_key (insert; delete on un-toggle) | src/Roadmap.tsx:75 | RPC `cp_toggle` |
| 5 | study_active | user_id, started_at, planned_seconds | src/studyRace.ts:35 | RPC `study_start` |
| 6 | study_daily + study_active | user_id, day, seconds (insert) / delete active row | src/studyRace.ts:40 | RPC `study_stop` |
| 7 | study_board | delete | src/studyRace.ts:26 | RPC `study_leave` |
| 8 | portfolio_profile | headline, summary, skills, interests, goal, show_email | src/Portfolio.tsx:148 | RPC `pf_profile_save` |
| 9 | portfolio_items | user_id, kind, title, org, role, start_date, end_date, description, link | src/Portfolio.tsx:159 | RPC `pf_item_save` |
| 10 | portfolio_items | delete by id | src/Portfolio.tsx:172 | RPC `pf_item_delete` |
| 11 | about_comments | user_id, body | src/AboutComments.tsx:49 | RPC `about_comment_add` |
| 12 | about_comment_reports | comment_id, user_id | src/AboutComments.tsx:59 | RPC `about_comment_report` |
| 13 | about_hearts | user_id (insert / delete on toggle) | src/AboutHeart.tsx:40 | RPC `about_heart_toggle` |
| 14 | suggestions + suggestion_status_history | ref, title, category, target_section, description, attachment_key, contact_name, contact_email | src/sugg.ts:41 | RPC `sugg_submit` |
| 15 | term_reports | subject, en, note | src/Dictionary.tsx:48 | REST POST `/rest/v1/term_reports` |
| 16 | term_suggestions | subject, area, en, ar, def | src/Dictionary.tsx:104 | REST POST `/rest/v1/term_suggestions` |
| 17 | term_misses | q | src/Dictionary.tsx:266 | RPC `log_term_miss` (anon key, best effort) |
| 18 | experiences | title, field, place, body, author_name (+ file keys) | src/Experiences.tsx:77 | REST POST `/rest/v1/experiences` |
| 19 | experiences | reviewed_at (student edits own row) | src/Experiences.tsx:114 | REST PATCH `/rest/v1/experiences` |
| 20 | inbox_messages | read_at | src/msg.ts:34 | REST PATCH `/rest/v1/inbox_messages` |
| 21 | notify_settings | settings object | src/notif.ts:95 | REST PATCH `/rest/v1/notify_settings` |
| 22 | schedules | course/term/rows payload (insert, delete) | src/schedule.ts:47, :50 | REST POST/DELETE `/rest/v1/schedules` |
| 23 | yt_replies | cycle_id, user_id, choice, new_track | src/YearTransfer.tsx:69 | RPC `yt_reply` |

Notes
- Rows 1-3 are the "personal profile" writes the roadmap wants moved behind a database function first.
- Rows 5-7 are the study-minutes tables; row 13 is the hearts table; row 14 is suggestions.
- Every RPC above is `SECURITY DEFINER` and already checks `auth.uid()`; the REST rows rely on RLS
  policies on those tables (checked in schema_full.json: all 57 tables have RLS enabled).

## Admin-only writes (not student surface, listed for completeness)
`src/admin.ts` writes: admin_grants (POST/DELETE), news, opportunities, scholarships, lab_sims,
research_resources, resource_categories, site_faq, site_dict, site_content_draft, knowledge_docs,
el_names, files, experiences, suggestions (PATCH/DELETE), batch_links (DELETE, src/batchLinks.ts:30),
weekly_notice (src/notif.ts:106), about_comments hide/delete (src/AboutComments.tsx:151,154),
about_comments_switch (src/AboutComments.tsx:139), term_reports/term_suggestions review
(src/Dictionary.tsx:145,146,178), term_misses delete (src/Dictionary.tsx:179), yt_announce/yt_execute/
yt_undo (src/YearTransfer.tsx:167,185,194).
