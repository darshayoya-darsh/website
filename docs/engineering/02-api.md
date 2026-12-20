# واجهة البرمجة — RPC ومسارات الـWorker

> **مولّد آليًا** بـ`node scripts/gen-api-docs.mjs`. ممنوع التعديل باليد: أي تعديل بيتمسح في التوليد الجاي.
> الـCI يشغّل نفس السكربت بـ`--check` ويفشل لو الملف مش مطابق للكود.

آخر توليد من: `db/*.sql` (231 دالة) و`worker/src/index.js` (28 مسار).

## كيف تُستدعى دوال SQL

كل الدوال دي بتتنادى عبر PostgREST: `POST /rest/v1/rpc/<name>` بجسم JSON فيه أسماء الوسائط.
الصلاحية تُفحص **داخل** الدالة (`is_super` / `has_scope` / `can_manage`) — مش في الواجهة.

## دوال SQL (RPC)

| الدالة | الوسائط | ترجع | SECURITY DEFINER | الملف |
|---|---|---|---|---|
| `about_comment_add` | `p_body text` | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comment_delete` | `p_id bigint` | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comment_hide` | `p_id bigint`<br>`p_hide boolean` | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comment_report` | `p_id bigint` | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comments_admin` | — | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comments_list` | — | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_comments_on` | — | `boolean` | نعم | `2026-12-05-about-comments.sql` |
| `about_comments_switch` | `p_on boolean` | `jsonb` | نعم | `2026-12-05-about-comments.sql` |
| `about_heart_counts` | — | `table(n int, mine boolean)` | نعم | `2026-12-05-about-heart.sql` |
| `about_heart_toggle` | — | `table(n int, mine boolean)` | نعم | `2026-12-05-about-heart.sql` |
| `acad_audit_trg` | — | `trigger` | نعم | `2026-11-30-academic.sql` |
| `acad_touch` | — | `trigger` | نعم | `2026-11-30-academic.sql` |
| `activity_join_cancel` | `p_id bigint` | `jsonb` | نعم | `_main_new.sql` |
| `activity_join_decide` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `activity_join_list` | `p_activity_id bigint` | `jsonb` | نعم | `_main_new.sql` |
| `activity_join_request` | `p_activity_id bigint`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `activity_reorder` | `p_faculty text`<br>`p_committee text`<br>`p_ids bigint[]` | `jsonb` | نعم | `_main_new.sql` |
| `activity_save` | `p_payload jsonb` | `jsonb` | نعم | `_main_new.sql` |
| `activity_status` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `admin_audit_ip` | — | `trigger` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `admin_audit_service` | — | `trigger` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `admin_content` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_exp` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_file` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_file_move` | `p_id bigint`<br>`p_faculty text`<br>`p_department text`<br>`p_year smallint` | `jsonb` | نعم | `live-changes-2026-12-18.sql` |
| `admin_grants_guard` | — | `trigger` | نعم | `2026-12-07-grant-guard.sql` |
| `admin_notif_feed` | `p_limit int default 40` | `table (notif_key text, kind text, tab text, meta jsonb, created_at timestamptz, is_read boolean)` | نعم | `2026-12-11-admin-notifications.sql` |
| `admin_notif_is_admin` | — | `boolean` | نعم | `2026-12-11-admin-notifications.sql` |
| `admin_notif_items` | — | `TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone)` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_notif_mark_all_read` | — | `int` | نعم | `2026-12-11-admin-notifications.sql` |
| `admin_notif_mark_read` | `p_keys text[]` | `int` | نعم | `2026-12-11-admin-notifications.sql` |
| `admin_notif_state` | — | `jsonb` | نعم | `2026-12-11-admin-notifications.sql` |
| `admin_overview` | — | `jsonb` | نعم | `2026-12-11-admin-overview.sql` |
| `admin_sch` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_sessions_cleanup` | `p_hours integer DEFAULT 12` | `integer` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `admin_sugg` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_trash` | `p_op text`<br>`p_kind text`<br>`p_id text DEFAULT NULL::text` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `admin_write` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `2026-12-19-admin-tabs.sql` |
| `agent_feedback_counts` | — | `table(up bigint, down bigint, open_up bigint, open_down bigint)` | نعم | `2026-12-11-feedback-followup.sql` |
| `agent_feedback_handle` | `p_id bigint`<br>`p_note text default null`<br>`p_handled boolean default true` | `jsonb` | نعم | `2026-12-11-feedback-followup.sql` |
| `alumni_admin_add` | `p_payload jsonb` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_admin_review` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_contact_decide` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_contact_list` | `p_alumni_id bigint` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_contact_request` | `p_alumni_id bigint`<br>`p_purpose text`<br>`p_message text` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_contacts_expire` | `p_secret text DEFAULT NULL::text` | `integer` | نعم | `_main_new.sql` |
| `alumni_post_opportunity` | `p_payload jsonb` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_register` | `p_payload jsonb` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_save` | `p_payload jsonb` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_set_links` | `p_id bigint`<br>`p_dept text`<br>`p_program text` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_set_names` | `p_id bigint`<br>`p_name_ar text`<br>`p_name_en text` | `jsonb` | نعم | `_main_new.sql` |
| `alumni_verify` | `p_token text` | `jsonb` | نعم | `_main_new.sql` |
| `approve_request` | `p_id bigint` | `void` | نعم | `2026-11-29-admin-request-hardening.sql` |
| `audit_ip` | — | `text` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `audit_trg` | — | `trigger` | نعم | `2026-12-11-audit-content.sql` |
| `auto_exam_reminders` | — | `integer` | نعم | `live-changes-2026-12-18.sql` |
| `auto_scholarship_reminders` | — | `integer` | نعم | `live-changes-2026-12-18.sql` |
| `batch_links_touch` | — | `trigger` | نعم | `2026-11-29-batch-links.sql` |
| `bk_auth_identities` | — | `setof auth.identities` | نعم | `2026-11-29-backup-role.sql` |
| `bk_auth_users` | — | `setof auth.users` | نعم | `2026-11-29-backup-role.sql` |
| `can_create_content` | `p_faculty text`<br>`p_category text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `boolean` | نعم | `_main_new.sql` |
| `can_manage` | `p_faculty text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_manage_cat` | `p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `2026-11-28-can-manage-category.sql` |
| `can_manage_full` | `p_faculty text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `2026-11-28-admin-roles.sql` |
| `can_manage_full_cat` | `p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `2026-11-28-can-manage-category.sql` |
| `can_own_content` | `p_faculty text`<br>`p_profile uuid` | `boolean` | نعم | `_main_new.sql` |
| `can_publish` | `p_faculty text`<br>`p_category text default null`<br>`p_track text default null`<br>`p_year smallint default null` | `boolean` | نعم | `2026-12-11-publish-permission.sql` |
| `can_review_content` | `p_faculty text`<br>`p_category text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `boolean` | نعم | `_main_new.sql` |
| `can_review_terms` | — | `boolean` | نعم | `2026-11-29-dictionary.sql` |
| `classmates` | — | `TABLE(id uuid, name text)` | نعم | `live-changes-2026-12-18.sql` |
| `clear_pending_profile` | — | `void` | نعم | `0000-base-schema.sql` |
| `community_assign_admin` | `p_faculty text`<br>`p_profile_id uuid`<br>`p_role text` | `jsonb` | نعم | `_main_new.sql` |
| `community_create_group` | `p_faculty text`<br>`p_kind text`<br>`p_invite_url text`<br>`p_capacity smallint DEFAULT 1000`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `community_group_status` | `p_id bigint`<br>`p_status text` | `jsonb` | نعم | `_main_new.sql` |
| `community_my_link` | — | `jsonb` | نعم | `_main_new.sql` |
| `community_panel` | `p_faculty text` | `jsonb` | نعم | `_main_new.sql` |
| `community_reorder` | `p_faculty text`<br>`p_kind text`<br>`p_ids bigint[]` | `jsonb` | نعم | `_main_new.sql` |
| `community_report_link` | `p_id bigint`<br>`p_note text default null` | `jsonb` | نعم | `2026-12-16-new-tabs-live.sql` |
| `community_rotate_link` | `p_id bigint`<br>`p_new_url text`<br>`p_reason text DEFAULT NULL::text` | `jsonb` | نعم | `_main_new.sql` |
| `community_set_count` | `p_id bigint`<br>`p_count smallint` | `jsonb` | نعم | `_main_new.sql` |
| `content_hist_trg` | — | `trigger` | نعم | `2026-12-04-editor-m1.sql` |
| `content_lifecycle_guard` | — | `trigger` | نعم | `_main_new.sql` |
| `content_publish` | — | `integer` | نعم | `2026-12-19-admin-tabs-live2.sql` |
| `content_touch` | — | `trigger` | لا | `2026-12-04-editor-m1.sql` |
| `content_undo` | `p_id bigint` | `jsonb` | نعم | `2026-12-19-admin-tabs-live3.sql` |
| `cp_list` | — | `jsonb` | نعم | `2026-12-07-course-progress.sql` |
| `cp_toggle` | `p_key text`<br>`p_done boolean` | `jsonb` | نعم | `2026-12-07-course-progress.sql` |
| `deck_asset_cap` | — | `trigger` | لا | `2026-12-16-new-tabs-live.sql` |
| `deck_storage_used` | — | `integer` | نعم | `2026-12-16-new-tabs-live.sql` |
| `decks_touch` | — | `trigger` | لا | `2026-12-16-new-tabs-live.sql` |
| `dict_set_linkable` | `p_id bigint`<br>`p_linkable boolean` | `void` | نعم | `live-changes-2026-12-18.sql` |
| `email_verified` | — | `boolean` | نعم | `2026-12-16-email-verified.sql` |
| `email_verify_mark` | — | `timestamp with time zone` | نعم | `2026-12-16-email-verified.sql` |
| `error_log_add` | `p_route text`<br>`p_status integer default 500`<br>`p_msg text default null`<br>`p_user uuid default null`<br>`p_ua text default null` | `void` | نعم | `2026-12-08-errors-log.sql` |
| `error_logs_list` | `p_limit integer default 200` | `jsonb` | نعم | `2026-12-08-errors-log.sql` |
| `error_logs_trim` | `p_days integer default 30` | `integer` | نعم | `2026-12-08-errors-log.sql` |
| `exp_heart_counts` | — | `table(exp_id bigint, n int, mine boolean)` | نعم | `2026-11-30-exp-hearts.sql` |
| `exp_heart_toggle` | `p_id bigint` | `table(n int, mine boolean)` | نعم | `2026-11-30-exp-hearts.sql` |
| `experiences_guard` | — | `trigger` | نعم | `2026-11-29-experiences.sql` |
| `faculty_ids` | — | `text[]` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `file_share_create` | `p_file_id bigint`<br>`p_days integer DEFAULT 7` | `jsonb` | نعم | `live-changes-2026-12-18.sql` |
| `file_share_open` | `p_token text` | `jsonb` | نعم | `live-changes-2026-12-18.sql` |
| `file_share_revoke` | `p_token text` | `void` | نعم | `live-changes-2026-12-18.sql` |
| `get_pending_profile` | — | `TABLE(faculty text, department text, year integer, track text)` | نعم | `0000-base-schema.sql` |
| `haemo_delete` | `p_id bigint` | `boolean` | نعم | `2026-12-18-haemo-results.sql` |
| `haemo_list` | `p_limit integer default 50` | `jsonb` | نعم | `2026-12-19-haemo-squares.sql` |
| `haemo_save` | `p_mode text`<br>`p_squares integer`<br>`p_dilution numeric`<br>`p_cells1 integer`<br>`p_result1 numeric`<br>`p_cells2 integer default null`<br>`p_result2 numeric default null`<br>`p_result_final numeric default null`<br>`p_note text default null` | `bigint` | نعم | `2026-12-19-haemo-squares.sql` |
| `handle_new_user` | — | `trigger` | نعم | `live-undo-2026-12-18.sql` |
| `has_any_tab` | `p_tabs text[]` | `boolean` | نعم | `2026-12-19-admin-tabs.sql` |
| `has_section` | `p_section text`<br>`p_item text DEFAULT NULL::text` | `boolean` | نعم | `live-changes-2026-12-18.sql` |
| `has_tab` | `p_tab text` | `boolean` | نعم | `2026-12-19-admin-tabs.sql` |
| `home_stats` | — | `jsonb` | نعم | `_rb_new.sql` |
| `hook_password_verification_attempt` | `event jsonb` | `jsonb` | نعم | `2026-12-16-login-guard.sql` |
| `inbox_faculty_of` | `p_user uuid` | `text` | نعم | `2026-12-10-inbox-faculty-read.sql` |
| `inbox_guard` | — | `trigger` | نعم | `2026-12-15-inbox-guard-definer.sql` |
| `interest_suggest` | `p_text text` | `void` | نعم | `2026-12-08-interest-suggestions.sql` |
| `interest_suggestions_list` | `p_limit integer default 200` | `jsonb` | نعم | `2026-12-08-interest-suggestions.sql` |
| `is_active_user` | — | `boolean` | نعم | `2026-12-10-is-active-user-complete.sql` |
| `is_faculty_admin` | `p_faculty text` | `boolean` | نعم | `2026-11-28-admin-roles.sql` |
| `is_faculty_admin_of` | `p_profile_id uuid` | `boolean` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `is_faculty_group_admin` | `p_faculty text` | `boolean` | نعم | `_main_new.sql` |
| `is_root` | — | `boolean` | نعم | `2026-11-28-super-mfa.sql` |
| `is_super` | — | `boolean` | نعم | `2026-11-28-super-mfa.sql` |
| `is_track_admin` | `p_faculty text`<br>`p_category text`<br>`p_track text` | `boolean` | نعم | `2026-11-28-admin-tiers.sql` |
| `list_agent_feedback` | `p_rating text default null`<br>`p_limit int default 50` | `table(id bigint, created_at timestamptz, rating text, question text, answer text, comment text,
              handled_at timestamptz, note text)` | نعم | `2026-12-11-feedback-followup.sql` |
| `log_login` | — | `void` | نعم | `2026-12-07-login-log.sql` |
| `log_sign_in_session` | — | `trigger` | نعم | `2026-12-07-signin-trigger.sql` |
| `log_term_miss` | `p_q text` | `void` | نعم | `2026-11-29-dictionary-v2.sql` |
| `login_guard_bump` | `p_key text`<br>`p_cap integer`<br>`p_window_s integer`<br>`p_lock_s integer` | `integer` | نعم | `2026-12-16-login-guard.sql` |
| `login_guard_clear` | `p_key text` | `void` | نعم | `2026-12-16-login-guard.sql` |
| `login_guard_hit` | `p_key text`<br>`p_cap integer`<br>`p_window_s integer`<br>`p_lock_s integer` | `integer` | نعم | `2026-12-16-login-guard.sql` |
| `login_guard_wait` | `p_key text` | `integer` | نعم | `2026-12-16-login-guard.sql` |
| `my_email` | — | `text` | نعم | `0000-base-schema.sql` |
| `my_faculty` | — | `text` | نعم | `_main_new.sql` |
| `my_scope` | `p_faculty text`<br>`p_department text`<br>`p_year smallint` | `boolean` | نعم | `2026-12-01-no-guests.sql` |
| `news_audit_trg` | — | `trigger` | نعم | `2026-11-30-news.sql` |
| `news_touch` | — | `trigger` | نعم | `2026-11-30-news.sql` |
| `notif_activity` | — | `trigger` | نعم | `_main_new.sql` |
| `notif_alumni_new` | — | `trigger` | نعم | `_main_new.sql` |
| `notif_audience_count` | `p_faculty text default null`<br>`p_department text default null`<br>`p_year smallint default null` | `integer` | نعم | `2026-12-11-notif-audience-count.sql` |
| `notif_audit_auto` | — | `trigger` | نعم | `2026-12-18-notif-audit-attribution.sql` |
| `notif_auto` | `p_event text`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dedupe text`<br>`p_faculty text default null`<br>`p_department text default null`<br>`p_year smallint default null` | `void` | نعم | `2026-12-04-notifications.sql` |
| `notif_digest_ensure` | — | `void` | نعم | `2026-12-04-notifications.sql` |
| `notif_digest_run` | `p_secret text` | `integer` | نعم | `2026-12-08-secret-hash.sql` |
| `notif_exam_ensure` | — | `void` | نعم | `2026-12-15-exam-reminders.sql` |
| `notif_exp_status` | — | `trigger` | نعم | `2026-12-11-notify-affected-party.sql` |
| `notif_feed` | `p_limit integer default 50` | `table(id bigint, created_at timestamptz, source text, event_key text, title text, body text, link text, is_read boolean)` | نعم | `2026-12-15-exam-reminders.sql` |
| `notif_files` | — | `trigger` | نعم | `2026-12-04-notifications-events.sql` |
| `notif_mark_read` | `p_ids bigint[]` | `int` | نعم | `2026-12-04-notifications.sql` |
| `notif_matches` | `n notifications` | `boolean` | نعم | `2026-12-15-exam-reminders.sql` |
| `notif_program_open` | — | `trigger` | نعم | `2026-12-04-notifications-events.sql` |
| `notif_req_status` | — | `trigger` | نعم | `2026-12-11-notify-affected-party.sql` |
| `notif_scheduled_ensure` | — | `void` | نعم | `2026-12-09-scheduled-notifications.sql` |
| `notif_schedules` | — | `trigger` | نعم | `2026-12-04-notifications-events.sql` |
| `notif_send` | `p_title text`<br>`p_body text`<br>`p_link text`<br>`p_faculty text default null`<br>`p_department text default null`<br>`p_year smallint default null` | `bigint` | نعم | `2026-12-04-notifications.sql` |
| `notif_simple` | — | `trigger` | نعم | `2026-12-04-notifications-events.sql` |
| `notif_sugg_status` | — | `trigger` | نعم | `2026-12-09-suggestion-notify.sql` |
| `notif_unread` | — | `integer` | نعم | `2026-12-15-exam-reminders.sql` |
| `notif_user` | `p_user uuid`<br>`p_event text`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dedupe text` | `void` | نعم | `2026-12-09-suggestion-notify.sql` |
| `notif_weekly_ensure` | — | `void` | نعم | `2026-12-10-weekly-push-enable.sql` |
| `notif_weekly_get` | — | `TABLE(enabled boolean, title text, body text, link text, dow smallint, hour smallint, minute smallint, next_at timestamp with time zone, last_week text)` | نعم | `0000-base-schema.sql` |
| `notif_weekly_run` | — | `integer` | نعم | `0000-base-schema.sql` |
| `notif_weekly_set` | `p_enabled boolean`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dow smallint`<br>`p_hour smallint`<br>`p_minute smallint` | `void` | نعم | `0000-base-schema.sql` |
| `opp_audit_trg` | — | `trigger` | نعم | `2026-11-30-opportunities.sql` |
| `opp_state` | `p_opens date`<br>`p_closes date`<br>`p_today date default ((now() at time zone 'Africa/Cairo')::date)` | `text` | نعم | `2026-12-13-opportunity-state-and-stats.sql` |
| `opp_touch` | — | `trigger` | نعم | `2026-11-30-opportunities.sql` |
| `pf_clean_list` | `p_in text[]`<br>`p_max int`<br>`p_len int` | `text[]` | نعم | `2026-12-06-portfolio.sql` |
| `pf_item_delete` | `p_id bigint` | `jsonb` | نعم | `2026-12-06-portfolio.sql` |
| `pf_item_save` | `p_id bigint`<br>`p_kind text`<br>`p_title text`<br>`p_org text`<br>`p_role text`<br>`p_start date`<br>`p_end date`<br>`p_desc text`<br>`p_link text` | `jsonb` | نعم | `2026-12-06-portfolio.sql` |
| `pf_load` | — | `jsonb` | نعم | `2026-12-06-portfolio.sql` |
| `pf_profile_save` | `p_headline text`<br>`p_summary text`<br>`p_skills text[]`<br>`p_interests text[]`<br>`p_goal text` | `jsonb` | نعم | `2026-12-06-portfolio.sql` |
| `profile_admin_set` | `p_profile_id uuid`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text` | `jsonb` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `profile_change_decide` | `p_id bigint`<br>`p_approve boolean`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `profile_change_list` | — | `jsonb` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `profile_change_request` | `p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text`<br>`p_note text DEFAULT NULL::text` | `bigint` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `profile_save` | `p_full_name text DEFAULT NULL::text`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text`<br>`p_lang text DEFAULT NULL::text`<br>`p_avatar_path text DEFAULT NULL::text`<br>`p_clear text[] DEFAULT '{}'::text[]` | `jsonb` | نعم | `2026-12-15-profile-save-guards.sql` |
| `profiles_audit_academic` | — | `trigger` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `profiles_guard_academic` | — | `trigger` | لا | `2026-12-15-profiles-guard-academic.sql` |
| `profiles_guard_status_role` | — | `trigger` | نعم | `2026-12-15-profiles-cohort-guard.sql` |
| `promote_grant` | `p_grant_id bigint` | `void` | نعم | `2026-11-30-promote-grant-atomic.sql` |
| `push_done` | `p_secret text`<br>`p_notification_id bigint`<br>`p_ok bigint[] default '{}'::bigint[]`<br>`p_dead bigint[] default '{}'::bigint[]`<br>`p_gone bigint[] default '{}'::bigint[]` | `void` | نعم | `2026-12-09-push-retry.sql` |
| `push_pending` | `p_secret text`<br>`p_limit integer default 20` | `table (id bigint, title text, body text, link text)` | نعم | `2026-12-09-push-retry.sql` |
| `push_targets` | `p_secret text`<br>`p_notification_id bigint` | `table (sub_id bigint, endpoint text, p256dh text, auth_key text)` | نعم | `2026-12-10-push-recipient-guard.sql` |
| `rate_cleanup` | — | `integer` | نعم | `2026-12-14-rate-cleanup.sql` |
| `rate_hit` | `p_key text`<br>`p_cap integer`<br>`p_window_ms integer` | `boolean` | نعم | `2026-12-08-secret-hash.sql` |
| `reject_request` | `p_id bigint`<br>`p_note text default null` | `void` | نعم | `2026-11-28-admin-roles.sql` |
| `request_grant_add` | `p_email text`<br>`p_scope text`<br>`p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint`<br>`p_perms text` | `bigint` | نعم | `2026-11-29-admin-request-hardening.sql` |
| `request_grant_remove` | `p_grant_id bigint` | `bigint` | نعم | `2026-11-29-admin-request-hardening.sql` |
| `requester_may` | `p_requester uuid`<br>`p_scope text`<br>`p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_grant_scope text default null` | `boolean` | نعم | `2026-11-29-admin-request-hardening.sql` |
| `rescat_audit_trg` | — | `trigger` | نعم | `2026-11-30-resource-categories.sql` |
| `save_pending_profile` | `p_email text`<br>`p_faculty text`<br>`p_department text`<br>`p_year integer`<br>`p_track text DEFAULT NULL::text` | `void` | نعم | `0000-base-schema.sql` |
| `sch_audit_trg` | — | `trigger` | نعم | `2026-11-30-scholarships.sql` |
| `sch_touch` | — | `trigger` | نعم | `2026-11-30-scholarships.sql` |
| `session_touch` | `p_session uuid`<br>`p_user uuid`<br>`p_idle_days integer`<br>`p_max_days integer` | `text` | نعم | `2026-12-16-session-activity.sql` |
| `set_super` | `p_email text`<br>`p_on boolean` | `void` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `student_count` | — | `bigint` | نعم | `2026-12-15-sync-functions-from-trial.sql` |
| `study_admin_board` | — | `TABLE(user_id uuid, name text, total_minutes bigint)` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `study_admin_remove` | `p_nick text` | `integer` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `study_admin_remove_user` | `p_user uuid` | `integer` | نعم | `2026-12-19-admin-tabs-live5.sql` |
| `study_is_moderator` | — | `boolean` | نعم | `2026-11-29-study-board-moderation.sql` |
| `study_join` | `p_nick text default null` | `text` | نعم | `2026-11-30-study-realname.sql` |
| `study_leaderboard` | `p_period text` | `table(rank bigint, nickname text, minutes bigint, is_me boolean)` | نعم | `2026-11-30-study-realname.sql` |
| `study_leave` | — | `void` | نعم | `2026-11-29-study-board.sql` |
| `study_me` | — | `table(joined boolean, nickname text, week_minutes bigint, total_minutes bigint)` | نعم | `2026-11-30-study-realname.sql` |
| `study_name_of` | `p_user uuid` | `text` | نعم | `2026-11-30-study-realname.sql` |
| `study_start` | `p_seconds int` | `void` | نعم | `2026-11-29-study-board.sql` |
| `study_stop` | — | `int` | نعم | `2026-11-29-study-board.sql` |
| `submit_agent_feedback` | `p_rating text`<br>`p_question text`<br>`p_answer text`<br>`p_comment text default null` | `void` | نعم | `2026-11-28-assistant-v2.sql` |
| `sugg_submit` | `p_title text`<br>`p_category text`<br>`p_target_section text`<br>`p_description text`<br>`p_attachment_key text`<br>`p_contact_name text`<br>`p_contact_email text` | `text` | نعم | `2026-11-30-suggestions.sql` |
| `sugg_track` | `p_ref text` | `table(title text, category text, status text, created_at timestamptz, history jsonb)` | نعم | `2026-11-30-suggestions.sql` |
| `suggestions_status_log` | — | `trigger` | نعم | `2026-11-30-suggestions.sql` |
| `suggestions_touch` | — | `trigger` | نعم | `2026-11-30-suggestions.sql` |
| `switch_on` | `p_key text` | `boolean` | نعم | `_main_new.sql` |
| `term_answer` | `p_term integer`<br>`p_choice integer` | `jsonb` | نعم | `2026-12-18-term-quiz.sql` |
| `term_board` | `p_period text default 'week'`<br>`p_limit integer default 20` | `jsonb` | نعم | `2026-12-18-term-quiz.sql` |
| `term_notify_due` | `p_max integer default 200` | `table (user_id uuid, term_id integer, title text, body text)` | نعم | `2026-12-18-term-quiz.sql` |
| `term_notify_run` | `p_secret text`<br>`p_max integer default 500` | `integer` | نعم | `2026-12-18-term-quiz-notify.sql` |
| `term_points_me` | — | `jsonb` | نعم | `2026-12-18-term-quiz.sql` |
| `term_question_next` | — | `jsonb` | نعم | `2026-12-18-term-quiz.sql` |
| `term_reports_limit` | — | `trigger` | نعم | `2026-11-29-dictionary-v2.sql` |
| `term_suggestions_limit` | — | `trigger` | نعم | `2026-11-29-dictionary.sql` |
| `term_week_start` | — | `timestamptz` | نعم | `2026-12-18-term-quiz-notify.sql` |
| `year_transfer_preview` | — | `table (yr int, n int)` | نعم | `2026-12-05-year-transfer.sql` |
| `year_transfer_run` | `p_confirm text`<br>`p_label text default null` | `table (moved int, skipped int, notified int)` | نعم | `2026-12-05-year-transfer.sql` |
| `yt_announce` | `p_label text default null` | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_execute` | `p_confirm text` | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_is_super` | — | `boolean` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_my` | — | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_reply` | `p_choice text`<br>`p_track text default null` | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_state` | — | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |
| `yt_undo` | — | `jsonb` | نعم | `2026-12-05-year-transfer-v2.sql` |

## مسارات Cloudflare Worker

| الطريقة | المسار | المعالج |
|---|---|---|
| `GET` | `/` | `handleAgent` |
| `GET` | `/auth/login` | `handleLogin` |
| `GET` | `/auth/password` | `handleSetPassword` |
| `GET` | `/auth/recover` | `handleRecover` |
| `GET` | `/auth/refresh` | `handleRefresh` |
| `GET` | `/auth/resend` | `handleResend` |
| `GET` | `/auth/signup` | `handleSignup` |
| `GET` | `/auth/verify/mark` | `handleVerifyMark` |
| `GET` | `/auth/verify/send` | `handleVerifySend` |
| `GET` | `/deck-ai` | `handleDeckAi` |
| `POST` | `/delete` | `handleDelete` |
| `GET` | `/feedback` | `handleFeedback` |
| `GET` | `/file` | `handleFileDownload` |
| `GET` | `/file-url` | `handleFileUrl` |
| `GET` | `/file-view` | `handleFileView` |
| `GET` | `/files-list` | `handleFilesList` |
| `GET` | `/hooks/send-email` | `handleEmailHook` |
| `GET` | `/news-image` | `handleNewsImage` |
| `POST` | `/news-image-delete` | `handleNewsImageDelete` |
| `POST` | `/news-image-upload` | `handleNewsImageUpload` |
| `POST` | `/push-tick` | `handleFeedback` |
| `GET` | `/study` | `handleStudy` |
| `GET` | `/sugg-image` | `handleSuggImage` |
| `POST` | `/sugg-image-upload` | `handleSuggImageUpload` |
| `POST` | `/upload` | `handleUpload` |
| `POST` | `/upload-commit` | `handleUploadCommit` |
| `POST` | `/upload-raw` | `handleUploadRaw` |
| `POST` | `/upload-ticket` | `handleUploadTicket` |

## ما لا يغطيه هذا الملف

- **أجسام الطلبات والردود** لكل مسار: مش موثّقة بعد — تحتاج قراءة كل معالج وتوثيق حقوله.
- **أكواد الأخطاء** لكل دالة: مش موثّقة بعد.
- **مخطط OpenAPI**: مش موجود.
