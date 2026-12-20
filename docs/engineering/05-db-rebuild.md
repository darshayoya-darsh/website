# إعادة بناء قاعدة البيانات من المستودع

> **الخلاصة (محدَّثة ٢٠ ديسمبر ١:٣٦ م):** **إعادة البناء ممكنة ومثبتة** — بشرط واحد: **السناب شوت الجديد لوحده، بدون تشغيل ملفات الميجريشنز عليه.**
>
> | الاختبار | النتيجة |
> |---|---|
> | السناب الجديد لوحده على مشروع Supabase فاضي | **٠ خطأ · ٩٠ جدولًا · ٢٣١ دالة · ١٧٠ سياسة · ٩١١ عمودًا · ٠ فرق في التعريفات مقابل الحي** |
> | السناب + الـ١٥١ ملف ميجريشن | ٩٠ جدولًا، لكن **١٦ دالة تعريفها اترجع لنسخة أقدم** |
>
> **يعني:** الملفات الـ١٥١ مش ميجريشنز لإعادة البناء — دي **تاريخ**. تشغيلها بعد السناب **بيضر**: بيرجّع ١٦ دالة لنسخة قديمة.
>
> **الحالة قبل تجديد السناب (كانت):** المستودع ماكانش قادر يعيد بناء الحي — ٣١ كائنًا (٨ جداول · ١٠ دوال · ١٢ سياسة · ١ مشغّل) ماكانوش معرَّفين في أي ملف. اتصلح بتوليد السناب من الحي عبر workflow `schema-dump`.

## ٠. الإثبات الكامل — المحاولة السادسة (١:٢٧ م)

المشروع: **`azu-rebuild-ohio` · `fygjfumdakqhnulbmlsx` · East US (Ohio) · pooler `aws-0-us-east-2`**.
اتوقف التجريبي، واتعمل المشروع، واتشغّل السناب، واتقارن، واتمسح المشروع، و**التجريبي رجع واتأكد**.

### المقارنة بالحي — بالأسماء والتعريفات

| الكائن | إعادة البناء | الحي | الفرق |
|---|---|---|---|
| جداول | **٩٠** | ٩٠ | **٠** |
| أعمدة | **٩١١** | ٩١١ | **٠** |
| دوال | **٢٣١** | ٢٣١ | **٠** |
| سياسات RLS | **١٧٠** | ١٧٠ | **٠** |
| تعريفات الدوال (md5 للنص) | **٠ فرق** | — | **٠** |

**الاختبار الحاسم:** بعد مسح `public` وإعادة تشغيل السناب لوحده — **٠ خطأ**، وكل الأعداد مطابقة، وتعاريف الدوال مطابقة بايت ببايت.

### ليه ملفات الميجريشنز بتضر — واتنقلت خلاص

**اتنقلت الـ١٥٠ ملف لـ`db/history/`** و**الـ٩٥ ملف rollback لـ`db/rollback/`**. مجلد `db/` بقى فيه: `00-prerequisites.sql` · `0000-base-schema.sql` · `MIGRATION-ORDER.md` — وخلاص.

شغّلت السناب + الـ١٥١ ملف بالترتيب. النتيجة: ٩٠ جدولًا (صح)، لكن **١٦ دالة** تعريفها اختلف عن الحي — لأن ملفات لاحقة فيها نسخ أقدم من الدوال (`audit_trg` · `handle_new_user` · `rate_hit` · `set_super` …) بتستبدل النسخة الحالية.

**الخلاصة العملية:** السناب هو مصدر الحقيقة. ملفات الميجريشنز تتحول لأرشيف تاريخي (`db/history/`) ومتتشغّلش في إعادة البناء.

### أخطاء ظهرت أثناء تشغيل الميجريشنز (مش في السناب)

٣٨٣ خطأ `null value in column "target" of relation "admin_audit"` — مشغّل التدقيق بيرفض كتابة صف بدون `target` وقت إدخال بيانات الميجريشنز. **مش بيأثر على السناب** لأنه مش بينفّذ إدخالات.

---

## ١. الدليل الأول: كائنات في الحي مش موجودة في المستودع

قارنت أسماء كل كائنات الحي مع الأسماء المعرَّفة في كل ملفات `db/` (بعد استبعاد ملفات الـrollback). النتيجة:

| النوع | في الحي | معرَّف في المستودع | **في الحي ومش في المستودع** |
|---|---|---|---|
| جداول | ٩٠ | ٨٢ | **٨** |
| دوال | ٢٣١ | ٢٢٤ | **١٠** |
| سياسات RLS | ١٧٠ | ١٦٨ | **١٢** |
| مشغّلات | ٧٣ | ٧٦ | **١** |

**الجداول الناقصة (٨):**
`academic_calendar` · `classmate_notes` · `file_share_links` · `grade_scale` · `sample_suggestions` · `search_misses` · `student_activity` · `admin_grants_backup_20261220`

**الدوال الناقصة (١٠):**
`auto_exam_reminders` · `auto_scholarship_reminders` · `classmates` · `file_insert` · `file_share_create` · `file_share_open` · `file_share_revoke` · `files_insert_guard` · **`has_scope`** · `has_section`

**السياسات الناقصة (١٢):**
`academic_calendar_read@academic_calendar` · `cn_own_read@classmate_notes` · `cn_own_write@classmate_notes` · `cn_recipient_update@classmate_notes` · `gs_read@grade_scale` · `gs_write@grade_scale` · `sa_own_read@student_activity` · `sa_own_write@student_activity` · `sm_ins@search_misses` · `sm_read@search_misses` · `suggest_insert_own@sample_suggestions` · `suggest_select_own@sample_suggestions`

**المشغّل الناقص (١):** `files_insert_guard`

**ليه ده أخطر من نقص جدول:** `has_scope` هي **قلب نموذج الصلاحيات** اللي اتبنى في المرحلة ١ و٢. ومش موجودة في المستودع. يعني أي إعادة بناء من المستودع بتطلع **بلا نموذج صلاحيات النطاقات** — والفلترة بـ`target_section`/`item` بتختفي معاها.

**اللي مش موجود في الحي ومش مشكلة:** صفر جدول في المستودع مش موجود في الحي. المستودع **مجموعة فرعية** من الحي، مش نسخة منه.

---

## ٢. الدليل الثاني: سلسلة الملفات نفسها

| البند | العدد |
|---|---|
| ملفات `.sql` في `db/` | **٢٤٨** |
| منها rollback (اسمها فيه `ROLLBACK`) | **٩٤** |
| منها undo مش مسمّى ROLLBACK (`live-undo-2026-12-18.sql`) | **١** |
| **الملفات الأمامية الفعلية** | **١٥٣** |

**المشكلة:** الترتيب بيتحدد أبجديًا، فـ٩٤ ملف rollback بيتشغّلوا **في نص السلسلة** كأنهم ميجريشنز — بيلغوا تغييرات اتعملت قبلهم. ده اتأكد في تشغيل فعلي: `2026-11-29-s4-audit-log-ROLLBACK.sql` فشل لأنه حاول يحذف دالة عليها كائنات تابعة، والجدول اللي قبله كان لسه موجود.

**كمان:** الترتيب الأبجدي مش دايمًا زمني — `live-changes-2026-12-18.sql` و`_main_new.sql` و`_rb_new.sql` مش بتواريخ ISO فبيقعوا في أماكن غير متوقعة.

---

## ٣. تشغيل فعلي على مشروع Supabase حقيقي

اتعمل مشروع فاضي مؤقت (`azu-rebuild-probe` · East US Ohio)، واتشغّلت الملفات عليه، وبعدها المشروع اتمسح.

| المحاولة | النتيجة |
|---|---|
| `0000-base-schema.sql` لوحده | **٠ خطأ · ٦٠ جدولًا** |
| الميجريشنز لوحدها على `public` فاضي | **فشل فورًا:** `relation "public.admin_grants" does not exist` |
| السناب شوت + كل الملفات بالترتيب | **٦٤ جدولًا · ١٥١ دالة · ١٤١ سياسة** |

**الفرق عن الحي:** ٦٤/٩٠ جدولًا · ١٥١/٢٣١ دالة · ١٤١/١٧٠ سياسة.
**الرقم ده مش إنجاز — ده مقياس فشل:** تشغيل المستودع كامل بينتج قاعدة **ناقصة ٢٦ جدولًا و٨٠ دالة و٢٩ سياسة**.

### عيبان حقيقيان اتصلحوا أثناء المحاولة

1. **`CREATE SCHEMA public;`** من غير `IF NOT EXISTS` → كان بيفشل على أي قاعدة جديدة ويلغي الترانزأكشن كلها. **اتصلح** (`57e95920`).
2. **مشغّلات `auth` بتنادي دوالًا غير مؤهّلة:** `EXECUTE FUNCTION handle_new_user()` بينما `pg_dump` بيفرّغ `search_path` (`set_config('search_path','',false)`). لازم `public.handle_new_user()`. **بدون الإصلاح ده: صفر جداول.** **اتصلح** في نفس المحاولة.

### عيوب لسه موجودة

| العيب | الأثر |
|---|---|
| السناب شوت قديم (٦٠ جدولًا بدل ٩٠) | ٣٠ جدولًا اتعملوا بعده |
| الميجريشنز إضافية مش من الصفر | أول ملف بيفشل على قاعدة فاضية |
| ٩٤ ملف rollback داخل الترتيب | بيلغوا تغييرات |
| `role "backup_ro"` مش موجود في المستودع | ٦ ملفات بتفشل — والدور موجود في الحي بس |
| `schema "cron"` مش موجود | ملفان بيفشلان |
| ٤ ملفات فيها `:` بتتفسّر كمتغير psql | أخطاء صياغة |
| **٣١ كائنًا في الحي مش في المستودع** | **مستحيل يتبنوا من المستودع بأي ترتيب** |

---

## ٤. المحاولة الخامسة (١:١٠ م) — المشروع الجديد مااتصلش

بعد تجديد السناب، اتوقف التجريبي واتعمل مشروع فاضي **`azu-rebuild-full` · `rliktnuefkocjesdjdbq` · East US (North Virginia)**.

**البناء ماحصلش. المشروع ماكانش قابل للاتصال.**

| المحاولة | النتيجة |
|---|---|
| `aws-0-us-east-1.pooler…` | `FATAL: tenant/user postgres.rliktnuefkocjesdjdbq not found` |
| `aws-1-us-east-1.pooler…` | نفس الخطأ |
| المباشر `db.rliktnuefkocjesdjdbq.supabase.co` | `Network is unreachable` — بيرد IPv6 بس، ومفيش مسار IPv6 |
| المدة | **~٨ دقايق** بنفس النتيجة، والصفحة بتقول `Healthy` |

**للمقارنة:** نفس التسلسل نجح قبلها بساعتين على مشروع في **Ohio** (`aws-1-us-east-2`) من أول محاولة. المشكلة مش في التسلسل — **pooler المشروع الجديد مااتسجّلش**.

**بعدها:** المشروع المؤقت **اتمسح** · **التجريبي رجع واتأكد** (`profiles` = ٢٣ · `/website/test/` بتحمّل · دخول QA + تحقق بخطوتين · لوحة الإشراف ظاهرة بمحتواها من القاعدة) · **صفر لمس للحي**.

**التوصية للمحاولة الجاية:** اختبر اتصال pooler المشروع الجديد **قبل** ما توقف التجريبي. ولو `tenant not found` استمر، اعمل المشروع في **Ohio** — دي المنطقة اللي نجحت فعليًا.

---

## ٥. المطلوب — بالترتيب

1. **تصدير الـ٣١ كائنًا الناقصة** من الحي كملفات ميجريشن (بالأسماء اللي فوق).
2. **توليد `0000-base-schema.sql` جديد من الحي** بعد التصدير، أو شيله خالص والاعتماد على سلسلة من الصفر.
3. **شيل الـ٩٤ ملف rollback** من مجلد الميجريشنز لمجلد `db/rollbacks/` (أو تسمية `.down.sql` واستبعادها من المشغّل).
4. **إنشاء `backup_ro` و`schema cron`** كخطوة تجهيز موثّقة، أو إضافة `create role/schema if not exists` في أول ملف.
5. **إعادة التشغيل من قاعدة فاضية** ومقارنة **بالأسماء والتعريفات**، مش بالأعداد.
6. **اختبار مسارات حقيقية بعد البناء:** دخول · رفع · قراءة ملف · لوحة إشراف.

**ملاحظة على الترتيب الأمامي:** الجدول في آخر الملف فيه ١٥٣ ملفًا بالترتيب الأبجدي مع **المتطلبات المسبقة المكتشفة لكل ملف** (دور · سكيما · extension). ٩٨ ملف منهم بيعتمد على حاجة لازم تكون موجودة قبله. ده **تشخيص**، مش ترتيبًا مصادقًا عليه — الترتيب الصح لازم يطلع من الحي نفسه.

---

## ٦. النسخ الاحتياطي والاسترجاع — قسم منفصل تمامًا

**ده مش بديل عن إعادة البناء، ومش متأثر بنتيجته.**

- `.github/workflows/backup.yml` بياخد نسخة **مشفّرة بـGPG** كل سبت ٠١:١٧ UTC بحساب قراءة فقط `backup_ro`، بيرفعها لمستودع خاص منفصل (`azu-science-backups`).
- **فيه اختبار استرجاع حقيقي** جوه نفس الـworkflow: بيقوم حاوية `postgres:17`، بيفك التشفير، بيرجع النسخة، وبيفشل لو النسخة فاضية.
- النسخة بتشمل `public` بـ`pg_dump`، وجداول الدخول من دالتين مخصصتين `bk_auth_users()` و`bk_auth_identities()` (لأن `backup_ro` **مش** عنده صلاحية على سكيما `auth` — ده مقصود).

**اللي أنا متأكد منه:** الـworkflow موجود ومكتوب فيه اختبار الاسترجاع، ومشغّل أسبوعيًا.
**اللي مش متأكد منه:** إني شفت آخر تشغيل ناجح بنفسي في هذه الجلسة. **مش هقول «متحقق» على حاجة ما شفتهاش.**

**الفرق الجوهري:** النسخة الاحتياطية بترجّع **الحالة** (بيانات + كائنات زي ما هي). إعادة البناء من المستودع المفروض ترجّع **الكود**. الاتنين مختلفين، وواحد منهم شغال والتاني لأ.

---

## ٧. ملاحظات على التنفيذ

- المشروع المؤقت **اتمسح** بعد التجربة، والتجريبي **رجع وشغال** (اتأكدت: اتصال القاعدة · الموقع · دخول بحساب QA + تحقق بخطوتين · لوحة الإشراف بأرقامها).
- **صفر لمس للحي** في كل ما سبق — كل الاستعلامات عليه كانت قراءة.
- كل رقم في الملف ده من مخرجات فعلية (`psql` / `information_schema` / `pg_proc` / `pg_policies` / `pg_trigger`)، مش تقدير.

---

## ملحق: الترتيب الأمامي المكتشف (١٥٣ ملفًا)

الترتيب أبجدي. عمود «متطلبات مسبقة» بيقول الحاجة اللي الملف محتاجها و**مش متعرّفة قبله في السلسلة** — يعني نقطة فشل محتملة.

| # | الملف | متطلبات مسبقة |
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
| 54 | `2026-12-05-backup-push-secret.sql` | — |
| 55 | `2026-12-05-backup-select.sql` | — |
| 56 | `2026-12-05-backup-seq.sql` | — |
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
| 150 | `_main_new.sql` | role:anon, role:authenticated |
| 151 | `_rb_new.sql` | role:anon |
| 152 | `live-changes-2026-12-18.sql` | role:anon, role:authenticated, schema:cron, schema:storage |
| 153 | `security-watch.sql` | — |
