# واجهة البرمجة — RPC ومسارات الـWorker

> **مولّد آليًا** بـ`node scripts/gen-api-docs.mjs`. ممنوع التعديل باليد: أي تعديل بيتمسح في التوليد الجاي.
> الـCI يشغّل نفس السكربت بـ`--check` ويفشل لو الملف مش مطابق للكود.

آخر توليد من: `db/*.sql` (235 دالة) و`worker/src/index.js` (29 مسار).

## كيف تُستدعى دوال SQL

كل الدوال دي بتتنادى عبر PostgREST: `POST /rest/v1/rpc/<name>` بجسم JSON فيه أسماء الوسائط.
الصلاحية تُفحص **داخل** الدالة (`is_super` / `has_scope` / `can_manage`) — مش في الواجهة.

## دوال SQL (RPC)

| الدالة | الوسائط | ترجع | SECURITY DEFINER | الملف |
|---|---|---|---|---|
| `about_comment_add` | `p_body text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comment_delete` | `p_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comment_hide` | `p_id bigint`<br>`p_hide boolean` | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comment_report` | `p_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comments_admin` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comments_list` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_comments_on` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `about_comments_switch` | `p_on boolean` | `jsonb` | نعم | `0000-base-schema.sql` |
| `about_heart_counts` | — | `TABLE(n integer, mine boolean)` | نعم | `0000-base-schema.sql` |
| `about_heart_toggle` | — | `TABLE(n integer, mine boolean)` | نعم | `0000-base-schema.sql` |
| `acad_audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `acad_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `activity_join_cancel` | `p_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_join_decide` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_join_list` | `p_activity_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_join_request` | `p_activity_id bigint`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_reorder` | `p_faculty text`<br>`p_committee text`<br>`p_ids bigint[]` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_save` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `activity_status` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_audit_ip` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `admin_audit_service` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `admin_content` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_exp` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_file` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_file_move` | `p_id bigint`<br>`p_faculty text`<br>`p_department text`<br>`p_year smallint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_grants_guard` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `admin_notif_feed` | `p_limit integer DEFAULT 40` | `TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone, is_read boolean)` | نعم | `0000-base-schema.sql` |
| `admin_notif_is_admin` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `admin_notif_items` | — | `TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone)` | نعم | `0000-base-schema.sql` |
| `admin_notif_mark_all_read` | — | `integer` | نعم | `0000-base-schema.sql` |
| `admin_notif_mark_read` | `p_keys text[]` | `integer` | نعم | `0000-base-schema.sql` |
| `admin_notif_state` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_overview` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_sch` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_sessions_cleanup` | `p_hours integer DEFAULT 12` | `integer` | نعم | `0000-base-schema.sql` |
| `admin_sugg` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_trash` | `p_op text`<br>`p_kind text`<br>`p_id text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `admin_write` | `p_op text`<br>`p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `agent_feedback_counts` | — | `TABLE(up bigint, down bigint, open_up bigint, open_down bigint)` | نعم | `0000-base-schema.sql` |
| `agent_feedback_handle` | `p_id bigint`<br>`p_note text DEFAULT NULL::text`<br>`p_handled boolean DEFAULT true` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_admin_add` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_admin_review` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_contact_decide` | `p_id bigint`<br>`p_status text`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_contact_list` | `p_alumni_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_contact_request` | `p_alumni_id bigint`<br>`p_purpose text`<br>`p_message text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_contacts_expire` | `p_secret text DEFAULT NULL::text` | `integer` | نعم | `0000-base-schema.sql` |
| `alumni_post_opportunity` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_register` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_save` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_set_links` | `p_id bigint`<br>`p_dept text`<br>`p_program text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_set_names` | `p_id bigint`<br>`p_name_ar text`<br>`p_name_en text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `alumni_verify` | `p_token text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `approve_request` | `p_id bigint` | `void` | نعم | `0000-base-schema.sql` |
| `audit_ip` | — | `text` | نعم | `0000-base-schema.sql` |
| `audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `auto_exam_reminders` | — | `integer` | نعم | `0000-base-schema.sql` |
| `auto_scholarship_reminders` | — | `integer` | نعم | `0000-base-schema.sql` |
| `batch_links_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `bk_auth_identities` | — | `SETOF auth.identities` | نعم | `0000-base-schema.sql` |
| `bk_auth_users` | — | `SETOF auth.users` | نعم | `0000-base-schema.sql` |
| `can_create_content` | `p_faculty text`<br>`p_category text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_manage` | `p_faculty text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_manage_cat` | `p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_manage_full` | `p_faculty text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_manage_full_cat` | `p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_own_content` | `p_faculty text`<br>`p_profile uuid` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_publish` | `p_faculty text`<br>`p_category text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_review_content` | `p_faculty text`<br>`p_category text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `can_review_terms` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `classmates` | — | `TABLE(id uuid, name text)` | نعم | `0000-base-schema.sql` |
| `clear_pending_profile` | — | `void` | نعم | `0000-base-schema.sql` |
| `community_assign_admin` | `p_faculty text`<br>`p_profile_id uuid`<br>`p_role text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_create_group` | `p_faculty text`<br>`p_kind text`<br>`p_invite_url text`<br>`p_capacity smallint DEFAULT 1000`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_group_status` | `p_id bigint`<br>`p_status text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_my_link` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_panel` | `p_faculty text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_reorder` | `p_faculty text`<br>`p_kind text`<br>`p_ids bigint[]` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_report_link` | `p_id bigint`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_rotate_link` | `p_id bigint`<br>`p_new_url text`<br>`p_reason text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `community_set_count` | `p_id bigint`<br>`p_count smallint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `content_hist_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `content_lifecycle_guard` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `content_publish` | — | `integer` | نعم | `0000-base-schema.sql` |
| `content_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `content_undo` | `p_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `cp_list` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `cp_toggle` | `p_key text`<br>`p_done boolean` | `jsonb` | نعم | `0000-base-schema.sql` |
| `deck_asset_cap` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `deck_storage_used` | — | `integer` | نعم | `0000-base-schema.sql` |
| `decks_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `dict_set_linkable` | `p_id bigint`<br>`p_linkable boolean` | `void` | نعم | `0000-base-schema.sql` |
| `email_verified` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `email_verify_mark` | — | `timestamp with time zone` | نعم | `0000-base-schema.sql` |
| `error_log_add` | `p_route text`<br>`p_status integer DEFAULT 500`<br>`p_msg text DEFAULT NULL::text`<br>`p_user uuid DEFAULT NULL::uuid`<br>`p_ua text DEFAULT NULL::text` | `void` | نعم | `0000-base-schema.sql` |
| `error_logs_list` | `p_limit integer DEFAULT 200` | `jsonb` | نعم | `0000-base-schema.sql` |
| `error_logs_trim` | `p_days integer DEFAULT 30` | `integer` | نعم | `0000-base-schema.sql` |
| `exp_heart_counts` | — | `TABLE(exp_id bigint, n integer, mine boolean)` | نعم | `0000-base-schema.sql` |
| `exp_heart_toggle` | `p_id bigint` | `TABLE(n integer, mine boolean)` | نعم | `0000-base-schema.sql` |
| `experiences_guard` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `faculty_ids` | — | `text[]` | نعم | `0000-base-schema.sql` |
| `file_insert` | `p_payload jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `file_share_create` | `p_file_id bigint`<br>`p_days integer DEFAULT 7` | `jsonb` | نعم | `0000-base-schema.sql` |
| `file_share_open` | `p_token text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `file_share_revoke` | `p_token text` | `void` | نعم | `0000-base-schema.sql` |
| `files_insert_guard` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `files_next_sort` | `p_faculty text`<br>`p_department text`<br>`p_year smallint`<br>`p_course_code text`<br>`p_kind text` | `integer` | نعم | `2026-12-29-file-sort-seq.sql` |
| `get_pending_profile` | — | `TABLE(faculty text, department text, year integer, track text)` | نعم | `0000-base-schema.sql` |
| `haemo_delete` | `p_id bigint` | `boolean` | نعم | `0000-base-schema.sql` |
| `haemo_list` | `p_limit integer DEFAULT 50` | `jsonb` | نعم | `0000-base-schema.sql` |
| `haemo_save` | `p_mode text`<br>`p_squares integer`<br>`p_dilution numeric`<br>`p_cells1 integer`<br>`p_result1 numeric`<br>`p_cells2 integer DEFAULT NULL::integer`<br>`p_result2 numeric DEFAULT NULL::numeric`<br>`p_result_final numeric DEFAULT NULL::numeric`<br>`p_note text DEFAULT NULL::text` | `bigint` | نعم | `0000-base-schema.sql` |
| `handle_new_user` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `has_any_tab` | `p_tabs text[]` | `boolean` | نعم | `0000-base-schema.sql` |
| `has_scope` | `p_tab text`<br>`p_faculty text DEFAULT NULL::text`<br>`p_track text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_committee text DEFAULT NULL::text`<br>`p_item text DEFAULT NULL::text` | `boolean` | نعم | `0000-base-schema.sql` |
| `has_section` | `p_section text`<br>`p_item text DEFAULT NULL::text` | `boolean` | نعم | `0000-base-schema.sql` |
| `has_tab` | `p_tab text` | `boolean` | نعم | `0000-base-schema.sql` |
| `home_stats` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `hook_password_verification_attempt` | `event jsonb` | `jsonb` | نعم | `0000-base-schema.sql` |
| `inbox_faculty_of` | `p_user uuid` | `text` | نعم | `0000-base-schema.sql` |
| `inbox_guard` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `interest_suggest` | `p_text text` | `void` | نعم | `0000-base-schema.sql` |
| `interest_suggestions_list` | `p_limit integer DEFAULT 200` | `jsonb` | نعم | `0000-base-schema.sql` |
| `is_active_user` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `is_faculty_admin` | `p_faculty text` | `boolean` | نعم | `0000-base-schema.sql` |
| `is_faculty_admin_of` | `p_profile_id uuid` | `boolean` | نعم | `0000-base-schema.sql` |
| `is_faculty_group_admin` | `p_faculty text` | `boolean` | نعم | `0000-base-schema.sql` |
| `is_root` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `is_super` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `is_track_admin` | `p_faculty text`<br>`p_category text`<br>`p_track text` | `boolean` | نعم | `0000-base-schema.sql` |
| `list_agent_feedback` | `p_rating text DEFAULT NULL::text`<br>`p_limit integer DEFAULT 50` | `TABLE(id bigint, created_at timestamp with time zone, rating text, question text, answer text, comment text, handled_at timestamp with time zone, note text)` | نعم | `0000-base-schema.sql` |
| `log_login` | — | `void` | نعم | `0000-base-schema.sql` |
| `log_sign_in_session` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `log_term_miss` | `p_q text` | `void` | نعم | `0000-base-schema.sql` |
| `login_guard_bump` | `p_key text`<br>`p_cap integer`<br>`p_window_s integer`<br>`p_lock_s integer` | `integer` | نعم | `0000-base-schema.sql` |
| `login_guard_clear` | `p_key text` | `void` | نعم | `0000-base-schema.sql` |
| `login_guard_hit` | `p_key text`<br>`p_cap integer`<br>`p_window_s integer`<br>`p_lock_s integer` | `integer` | نعم | `0000-base-schema.sql` |
| `login_guard_wait` | `p_key text` | `integer` | نعم | `0000-base-schema.sql` |
| `my_email` | — | `text` | نعم | `0000-base-schema.sql` |
| `my_faculty` | — | `text` | نعم | `0000-base-schema.sql` |
| `my_scope` | `p_faculty text`<br>`p_department text`<br>`p_year smallint` | `boolean` | نعم | `0000-base-schema.sql` |
| `news_audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `news_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_activity` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_alumni_new` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_audience_count` | `p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `integer` | نعم | `0000-base-schema.sql` |
| `notif_audit_auto` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_auto` | `p_event text`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dedupe text`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `void` | نعم | `0000-base-schema.sql` |
| `notif_digest_ensure` | — | `void` | نعم | `0000-base-schema.sql` |
| `notif_digest_run` | `p_secret text` | `integer` | نعم | `0000-base-schema.sql` |
| `notif_exam_ensure` | — | `void` | نعم | `0000-base-schema.sql` |
| `notif_exp_status` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_feed` | `p_limit integer DEFAULT 50` | `TABLE(id bigint, created_at timestamp with time zone, source text, event_key text, title text, body text, link text, is_read boolean)` | نعم | `0000-base-schema.sql` |
| `notif_files` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_mark_read` | `p_ids bigint[]` | `integer` | نعم | `0000-base-schema.sql` |
| `notif_matches` | `n public.notifications` | `boolean` | نعم | `0000-base-schema.sql` |
| `notif_program_open` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_req_status` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_scheduled_ensure` | — | `void` | نعم | `0000-base-schema.sql` |
| `notif_schedules` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_send` | `p_title text`<br>`p_body text`<br>`p_link text`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint` | `bigint` | نعم | `0000-base-schema.sql` |
| `notif_simple` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_sugg_status` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `notif_unread` | — | `integer` | نعم | `0000-base-schema.sql` |
| `notif_user` | `p_user uuid`<br>`p_event text`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dedupe text` | `void` | نعم | `0000-base-schema.sql` |
| `notif_weekly_ensure` | — | `void` | نعم | `0000-base-schema.sql` |
| `notif_weekly_get` | — | `TABLE(enabled boolean, title text, body text, link text, dow smallint, hour smallint, minute smallint, next_at timestamp with time zone, last_week text)` | نعم | `0000-base-schema.sql` |
| `notif_weekly_run` | — | `integer` | نعم | `0000-base-schema.sql` |
| `notif_weekly_set` | `p_enabled boolean`<br>`p_title text`<br>`p_body text`<br>`p_link text`<br>`p_dow smallint`<br>`p_hour smallint`<br>`p_minute smallint` | `void` | نعم | `0000-base-schema.sql` |
| `opp_audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `opp_state` | `p_opens date`<br>`p_closes date`<br>`p_today date DEFAULT ((now() AT TIME ZONE 'Africa/Cairo'::text))::date` | `text` | لا | `0000-base-schema.sql` |
| `opp_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `pf_clean_list` | `p_in text[]`<br>`p_max integer`<br>`p_len integer` | `text[]` | نعم | `0000-base-schema.sql` |
| `pf_item_delete` | `p_id bigint` | `jsonb` | نعم | `0000-base-schema.sql` |
| `pf_item_save` | `p_id bigint`<br>`p_kind text`<br>`p_title text`<br>`p_org text`<br>`p_role text`<br>`p_start date`<br>`p_end date`<br>`p_desc text`<br>`p_link text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `pf_load` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `pf_profile_save` | `p_headline text`<br>`p_summary text`<br>`p_skills text[]`<br>`p_interests text[]`<br>`p_goal text`<br>`p_show_email boolean DEFAULT false` | `jsonb` | نعم | `0000-base-schema.sql` |
| `profile_admin_set` | `p_profile_id uuid`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `profile_change_decide` | `p_id bigint`<br>`p_approve boolean`<br>`p_note text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `profile_change_list` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `profile_change_request` | `p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text`<br>`p_note text DEFAULT NULL::text` | `bigint` | نعم | `0000-base-schema.sql` |
| `profile_save` | `p_full_name text DEFAULT NULL::text`<br>`p_faculty text DEFAULT NULL::text`<br>`p_department text DEFAULT NULL::text`<br>`p_year smallint DEFAULT NULL::smallint`<br>`p_track text DEFAULT NULL::text`<br>`p_lang text DEFAULT NULL::text`<br>`p_avatar_path text DEFAULT NULL::text`<br>`p_clear text[] DEFAULT '{}'::text[]` | `jsonb` | نعم | `0000-base-schema.sql` |
| `profiles_audit_academic` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `profiles_guard_academic` | — | `trigger` | لا | `0000-base-schema.sql` |
| `profiles_guard_status_role` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `promote_grant` | `p_grant_id bigint` | `void` | نعم | `0000-base-schema.sql` |
| `push_done` | `p_secret text`<br>`p_notification_id bigint`<br>`p_ok bigint[] DEFAULT '{}'::bigint[]`<br>`p_dead bigint[] DEFAULT '{}'::bigint[]`<br>`p_gone bigint[] DEFAULT '{}'::bigint[]` | `void` | نعم | `0000-base-schema.sql` |
| `push_pending` | `p_secret text`<br>`p_limit integer DEFAULT 20` | `TABLE(id bigint, title text, body text, link text)` | نعم | `0000-base-schema.sql` |
| `push_targets` | `p_secret text`<br>`p_notification_id bigint` | `TABLE(sub_id bigint, endpoint text, p256dh text, auth_key text)` | نعم | `0000-base-schema.sql` |
| `rate_cleanup` | — | `integer` | نعم | `0000-base-schema.sql` |
| `rate_hit` | `p_key text`<br>`p_cap integer`<br>`p_window_ms integer` | `boolean` | نعم | `0000-base-schema.sql` |
| `reject_request` | `p_id bigint`<br>`p_note text DEFAULT NULL::text` | `void` | نعم | `0000-base-schema.sql` |
| `request_grant_add` | `p_email text`<br>`p_scope text`<br>`p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_year smallint`<br>`p_perms text` | `bigint` | نعم | `0000-base-schema.sql` |
| `request_grant_remove` | `p_grant_id bigint` | `bigint` | نعم | `0000-base-schema.sql` |
| `requester_may` | `p_requester uuid`<br>`p_scope text`<br>`p_faculty text`<br>`p_category text`<br>`p_track text`<br>`p_grant_scope text DEFAULT NULL::text` | `boolean` | نعم | `0000-base-schema.sql` |
| `rescat_audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `save_pending_profile` | `p_email text`<br>`p_faculty text`<br>`p_department text`<br>`p_year integer`<br>`p_track text DEFAULT NULL::text` | `void` | نعم | `0000-base-schema.sql` |
| `sch_audit_trg` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `sch_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `session_touch` | `p_session uuid`<br>`p_user uuid`<br>`p_idle_days integer`<br>`p_max_days integer` | `text` | نعم | `0000-base-schema.sql` |
| `set_super` | `p_email text`<br>`p_on boolean` | `void` | نعم | `0000-base-schema.sql` |
| `student_count` | — | `bigint` | نعم | `0000-base-schema.sql` |
| `study_admin_board` | — | `TABLE(user_id uuid, name text, total_minutes bigint)` | نعم | `0000-base-schema.sql` |
| `study_admin_remove` | `p_nick text` | `integer` | نعم | `0000-base-schema.sql` |
| `study_admin_remove_user` | `p_user uuid` | `integer` | نعم | `0000-base-schema.sql` |
| `study_is_moderator` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `study_join` | `p_nick text DEFAULT NULL::text` | `text` | نعم | `0000-base-schema.sql` |
| `study_leaderboard` | `p_period text` | `TABLE(rank bigint, nickname text, minutes bigint, is_me boolean)` | نعم | `0000-base-schema.sql` |
| `study_leave` | — | `void` | نعم | `0000-base-schema.sql` |
| `study_me` | — | `TABLE(joined boolean, nickname text, week_minutes bigint, total_minutes bigint)` | نعم | `0000-base-schema.sql` |
| `study_name_of` | `p_user uuid` | `text` | نعم | `0000-base-schema.sql` |
| `study_start` | `p_seconds integer` | `void` | نعم | `0000-base-schema.sql` |
| `study_stop` | — | `integer` | نعم | `0000-base-schema.sql` |
| `submit_agent_feedback` | `p_rating text`<br>`p_question text`<br>`p_answer text`<br>`p_comment text DEFAULT NULL::text` | `void` | نعم | `0000-base-schema.sql` |
| `sugg_submit` | `p_title text`<br>`p_category text`<br>`p_target_section text`<br>`p_description text`<br>`p_attachment_key text`<br>`p_contact_name text`<br>`p_contact_email text` | `text` | نعم | `0000-base-schema.sql` |
| `sugg_track` | `p_ref text` | `TABLE(title text, category text, status text, created_at timestamp with time zone, history jsonb)` | نعم | `0000-base-schema.sql` |
| `suggestions_status_log` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `suggestions_touch` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `switch_on` | `p_key text` | `boolean` | نعم | `0000-base-schema.sql` |
| `term_answer` | `p_term integer`<br>`p_choice integer` | `jsonb` | نعم | `0000-base-schema.sql` |
| `term_board` | `p_period text DEFAULT 'week'::text`<br>`p_limit integer DEFAULT 20` | `jsonb` | نعم | `0000-base-schema.sql` |
| `term_notify_run` | `p_secret text`<br>`p_max integer DEFAULT 500` | `integer` | نعم | `0000-base-schema.sql` |
| `term_points_me` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `term_question_next` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `term_reports_limit` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `term_suggestions_limit` | — | `trigger` | نعم | `0000-base-schema.sql` |
| `term_week_start` | — | `timestamp with time zone` | نعم | `0000-base-schema.sql` |
| `usage_cleanup` | — | `void` | نعم | `2026-12-29-usage-measurement.sql` |
| `usage_hit` | `p_path text`<br>`p_section text`<br>`p_signed_in boolean`<br>`p_session text` | `void` | نعم | `2026-12-29-usage-measurement.sql` |
| `usage_report` | `p_days integer default 14` | `jsonb` | نعم | `2026-12-29-usage-measurement.sql` |
| `yt_announce` | `p_label text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `yt_execute` | `p_confirm text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `yt_is_super` | — | `boolean` | نعم | `0000-base-schema.sql` |
| `yt_my` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `yt_reply` | `p_choice text`<br>`p_track text DEFAULT NULL::text` | `jsonb` | نعم | `0000-base-schema.sql` |
| `yt_state` | — | `jsonb` | نعم | `0000-base-schema.sql` |
| `yt_undo` | — | `jsonb` | نعم | `0000-base-schema.sql` |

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
| `POST` | `/content/refresh` | `refreshContent` |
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
