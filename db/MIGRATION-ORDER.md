# ترتيب الميجريشنز — أمامي فقط

> **حالة الملف:** الترتيب **مكتوب ومُشتق من أسماء الملفات**، و**مش مصادق عليه بتشغيل ناجح كامل**. آخر تشغيل فعلي (٢٠ ديسمبر ٢٠٢٦) وقف عند ٦٤/٩٠ جدولًا.
>
> **مش من ضمن الترتيب:** ٩٥ ملف في `db/rollback/` (مش ميجريشنز — بيلغوا تغييرات)، و`db/legacy/` (ملفات تاريخية مش جزء من السلسلة).

## قبل أي ملف

```bash
psql "$DB" -f db/00-prerequisites.sql
```

بيضمن: سكيما `public` · امتدادي `pgcrypto` و`uuid-ossp` · دور `backup_ro` · سكيما `cron`.
**مش** بيعمل `auth`/`storage` ولا الأدوار `anon`/`authenticated`/`service_role` — دي بتوفّرها Supabase.

## السلسلة (151 ملفًا)

عمود «متطلبات» بيقول الحاجة اللي الملف بيستخدمها من بره السلسلة.

| # | الملف | متطلبات |
|---|---|---|
| 1 | `0000-base-schema.sql` | role:anon, role:authenticated |
| 2 | `2026-11-28-admin-roles.sql` | role:authenticated |
| 3 | `2026-11-28-admin-tiers.sql` | role:authenticated |
| 4 | `2026-11-28-admin-visibility.sql` | — |
| 5 | `2026-11-28-assistant-v2.sql` | role:anon |
| 6 | `2026-11-28-can-manage-category.sql` | role:authenticated |
| 7 | `2026-11-28-indexes.sql` | — |
| 8 | `2026-11-28-profile-track.sql` | role:authenticated |
| 9 | `2026-11-28-schedules-exams.sql` | — |
| 10 | `2026-11-28-schedules.sql` | role:anon, role:authenticated |
| 11 | `2026-11-28-security-fixes.sql` | role:anon |
| 12 | `2026-11-28-super-mfa.sql` | — |
| 13 | `2026-11-29-admin-request-hardening.sql` | — |
| 14 | `2026-11-29-assistant-feedback-review.sql` | role:authenticated |
| 15 | `2026-11-29-backup-role.sql` | role:backup_ro |
| 16 | `2026-11-29-batch-links.sql` | role:anon, role:authenticated |
| 17 | `2026-11-29-dictionary-v2.sql` | role:anon, role:authenticated |
| 18 | `2026-11-29-dictionary.sql` | role:anon, role:authenticated |
| 19 | `2026-11-29-experiences.sql` | role:anon, role:authenticated |
| 20 | `2026-11-29-revoke-anon-grants.sql` | — |
| 21 | `2026-11-29-s1-revoke-admin-fn-anon.sql` | role:authenticated |
| 22 | `2026-11-29-s4-audit-log.sql` | role:authenticated |
| 23 | `2026-11-29-study-board-moderation.sql` | role:authenticated |
| 24 | `2026-11-29-study-board.sql` | role:authenticated |
| 25 | `2026-11-30-acad-admin-tightening.sql` | — |
| 26 | `2026-11-30-acad-girls-geology-backup.sql` | — |
| 27 | `2026-11-30-academic-seed.sql` | — |
| 28 | `2026-11-30-academic.sql` | role:anon, role:authenticated |
| 29 | `2026-11-30-anon-files-read-fix.sql` | role:anon |
| 30 | `2026-11-30-exp-hearts.sql` | role:anon, role:authenticated |
| 31 | `2026-11-30-news.sql` | role:anon, role:authenticated |
| 32 | `2026-11-30-opportunities.sql` | role:anon, role:authenticated |
| 33 | `2026-11-30-promote-grant-atomic.sql` | role:authenticated |
| 34 | `2026-11-30-resource-categories.sql` | role:anon, role:authenticated |
| 35 | `2026-11-30-scholarships-seed.sql` | — |
| 36 | `2026-11-30-scholarships.sql` | role:anon, role:authenticated |
| 37 | `2026-11-30-study-realname.sql` | role:authenticated |
| 38 | `2026-11-30-suggestions.sql` | role:anon, role:authenticated |
| 39 | `2026-12-01-files-sort-ext.sql` | role:anon, role:authenticated |
| 40 | `2026-12-01-hours-138.sql` | — |
| 41 | `2026-12-01-no-guests.sql` | role:authenticated |
| 42 | `2026-12-04-editor-m1.sql` | role:authenticated |
| 43 | `2026-12-04-editor-m2.sql` | role:authenticated |
| 44 | `2026-12-04-editor-m3.sql` | role:authenticated |
| 45 | `2026-12-04-editor-m4.sql` | role:authenticated |
| 46 | `2026-12-04-editor-m5.sql` | role:authenticated |
| 47 | `2026-12-04-guest-contact.sql` | role:anon |
| 48 | `2026-12-04-notifications-events.sql` | — |
| 49 | `2026-12-04-notifications.sql` | role:authenticated |
| 50 | `2026-12-04-push-subscriptions.sql` | role:authenticated |
| 51 | `2026-12-05-about-comments-test.sql` | — |
| 52 | `2026-12-05-about-comments.sql` | role:anon, role:authenticated |
| 53 | `2026-12-05-about-heart.sql` | role:anon, role:authenticated |
| 54 | `2026-12-05-backup-push-secret.sql` | role:backup_ro |
| 55 | `2026-12-05-backup-select.sql` | role:backup_ro |
| 56 | `2026-12-05-backup-seq.sql` | role:backup_ro |
| 57 | `2026-12-05-push-live.sql` | role:anon, role:authenticated |
| 58 | `2026-12-05-year-transfer-v2-test.sql` | — |
| 59 | `2026-12-05-year-transfer-v2.sql` | role:authenticated |
| 60 | `2026-12-05-year-transfer.sql` | role:authenticated |
| 61 | `2026-12-06-inbox-messages.sql` | role:authenticated |
| 62 | `2026-12-06-news-chips-en.sql` | — |
| 63 | `2026-12-06-portfolio-test.sql` | — |
| 64 | `2026-12-06-portfolio-v2.sql` | role:authenticated |
| 65 | `2026-12-06-portfolio.sql` | role:authenticated |
| 66 | `2026-12-06-profiles-lang.sql` | role:authenticated |
| 67 | `2026-12-06-scholarships-en.sql` | — |
| 68 | `2026-12-06-weekly-notice.sql` | role:authenticated |
| 69 | `2026-12-07-assistant-docs.sql` | role:authenticated |
| 70 | `2026-12-07-course-progress-test.sql` | — |
| 71 | `2026-12-07-course-progress.sql` | role:authenticated |
| 72 | `2026-12-07-grant-guard.sql` | — |
| 73 | `2026-12-07-login-log-aal2.sql` | role:authenticated |
| 74 | `2026-12-07-login-log.sql` | role:authenticated |
| 75 | `2026-12-07-profile-save.sql` | role:authenticated |
| 76 | `2026-12-07-signin-trigger.sql` | — |
| 77 | `2026-12-08-errors-log.sql` | role:anon, role:authenticated |
| 78 | `2026-12-08-interest-suggestions.sql` | role:authenticated |
| 79 | `2026-12-08-profiles-guard.sql` | — |
| 80 | `2026-12-08-sec-perms-1.sql` | — |
| 81 | `2026-12-08-sec-perms-1b.sql` | role:authenticated |
| 82 | `2026-12-08-secret-hash.sql` | ext:pgcrypto |
| 83 | `2026-12-09-faq-seed.sql` | — |
| 84 | `2026-12-09-news-seed.sql` | — |
| 85 | `2026-12-09-push-retry.sql` | role:anon, schema:extensions |
| 86 | `2026-12-09-scheduled-notifications.sql` | role:authenticated |
| 87 | `2026-12-09-suggestion-notify.sql` | role:anon |
| 88 | `2026-12-10-content-needs-complete-profile.sql` | role:authenticated |
| 89 | `2026-12-10-inbox-faculty-read.sql` | role:authenticated |
| 90 | `2026-12-10-inbox-guard.sql` | — |
| 91 | `2026-12-10-is-active-user-complete.sql` | — |
| 92 | `2026-12-10-levels-allow-bachelor.sql` | — |
| 93 | `2026-12-10-program-settings-lists-25.sql` | — |
| 94 | `2026-12-10-push-recipient-guard.sql` | schema:extensions |
| 95 | `2026-12-10-scholarships-bachelor.sql` | — |
| 96 | `2026-12-10-scholarships-country-en.sql` | — |
| 97 | `2026-12-10-scholarships-en-columns.sql` | — |
| 98 | `2026-12-10-scholarships-en-fill.sql` | — |
| 99 | `2026-12-10-scholarships-extra-label-en.sql` | — |
| 100 | `2026-12-10-weekly-push-enable.sql` | — |
| 101 | `2026-12-11-admin-content-api.sql` | role:authenticated |
| 102 | `2026-12-11-admin-notifications.sql` | role:authenticated |
| 103 | `2026-12-11-admin-overview.sql` | role:authenticated |
| 104 | `2026-12-11-admin-writes.sql` | role:authenticated |
| 105 | `2026-12-11-audit-content.sql` | — |
| 106 | `2026-12-11-feedback-followup.sql` | role:authenticated |
| 107 | `2026-12-11-notif-audience-count.sql` | role:authenticated |
| 108 | `2026-12-11-notification-reads-cascade.sql` | — |
| 109 | `2026-12-11-notify-affected-party.sql` | — |
| 110 | `2026-12-11-publish-permission.sql` | role:authenticated |
| 111 | `2026-12-11-resource-categories-en.sql` | — |
| 112 | `2026-12-11-soft-delete-2.sql` | role:authenticated |
| 113 | `2026-12-11-soft-delete.sql` | role:authenticated |
| 114 | `2026-12-12-news-lang.sql` | role:authenticated |
| 115 | `2026-12-13-calc-saves.sql` | role:authenticated |
| 116 | `2026-12-13-opportunity-state-and-stats.sql` | role:anon |
| 117 | `2026-12-14-rate-cleanup.sql` | role:service_role, schema:cron |
| 118 | `2026-12-15-alumni-community.sql` | role:anon, role:authenticated |
| 119 | `2026-12-15-community-report-link-27cff446.sql` | role:authenticated |
| 120 | `2026-12-15-community-report-reopen-ea619dcc.sql` | role:authenticated |
| 121 | `2026-12-15-exam-reminders.sql` | role:authenticated |
| 122 | `2026-12-15-guest-read-policies.sql` | role:anon |
| 123 | `2026-12-15-inbox-guard-definer.sql` | — |
| 124 | `2026-12-15-news-signed-in-only.sql` | role:authenticated |
| 125 | `2026-12-15-profile-save-guards.sql` | — |
| 126 | `2026-12-15-profiles-cohort-guard.sql` | — |
| 127 | `2026-12-15-profiles-guard-academic.sql` | — |
| 128 | `2026-12-15-sync-functions-from-trial.sql` | — |
| 129 | `2026-12-15-sync-tables-from-trial.sql` | role:authenticated |
| 130 | `2026-12-16-admin-write.sql` | role:authenticated |
| 131 | `2026-12-16-avatars-bucket.sql` | role:authenticated, schema:storage |
| 132 | `2026-12-16-deck-assets.sql` | role:authenticated, schema:storage |
| 133 | `2026-12-16-email-verified.sql` | role:authenticated |
| 134 | `2026-12-16-errors-log-trim-anon.sql` | — |
| 135 | `2026-12-16-login-guard.sql` | role:anon, schema:extensions |
| 136 | `2026-12-16-new-tabs-live.sql` | role:anon, role:authenticated, schema:storage |
| 137 | `2026-12-16-session-activity.sql` | role:anon, schema:extensions |
| 138 | `2026-12-16-url-check-fix.sql` | — |
| 139 | `2026-12-18-haemo-results.sql` | role:authenticated |
| 140 | `2026-12-18-notif-audit-attribution.sql` | — |
| 141 | `2026-12-18-term-quiz-notify.sql` | role:anon, role:authenticated |
| 142 | `2026-12-18-term-quiz.sql` | role:authenticated |
| 143 | `2026-12-19-admin-tabs-live2.sql` | — |
| 144 | `2026-12-19-admin-tabs-live3.sql` | — |
| 145 | `2026-12-19-admin-tabs-live4.sql` | — |
| 146 | `2026-12-19-admin-tabs-live5.sql` | — |
| 147 | `2026-12-19-admin-tabs.sql` | role:authenticated |
| 148 | `2026-12-19-haemo-squares.sql` | role:authenticated |
| 149 | `2026-12-19-sample-suggestion-category.sql` | — |
| 150 | `live-changes-2026-12-18.sql` | role:anon, role:authenticated, schema:cron, schema:storage |
| 151 | `security-watch.sql` | — |

## ملاحظات

1. **`0000-base-schema.sql` اتجدد من الحي** (٢٠ ديسمبر ٢٠٢٦، عبر workflow `schema-dump`): **٩٠ جدولًا · ٢٣١ دالة · ١٧٠ سياسة · ٧٦ مشغّلًا**، ٥٠٦ كيلوبايت. **لسه مش متحقق بتشغيل كامل** — محتاج قاعدة فيها سكيما `auth`.
2. **الترتيب أبجدي** لأن أسماء الملفات تواريخ ISO — لكن `live-changes-2026-12-18.sql` و`security-watch.sql` مش بالشكل ده، فمكانهم في الترتيب **تقديري**.
3. **مشكلة الـ`:`:** ٤ ملفات فيها `:` بتتفسّر كمتغير psql لو اتشغّلت بـ`-f`. لازم تتشغّل بـ`--single-transaction` مع `-v ON_ERROR_STOP=1` أو تتصحح.
4. **٣١ كائنًا في الحي مش موجود في المستودع أصلًا** (٨ جداول · ١٠ دوال · ١٢ سياسة · ١ مشغّل) — مفيش ترتيب بيحل ده. التفاصيل في `docs/engineering/05-db-rebuild.md`.
