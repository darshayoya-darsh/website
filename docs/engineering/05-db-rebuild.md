# إعادة بناء قاعدة البيانات من الصفر — محاولة حقيقية ونتيجتها

> مش خطة. ده تشغيل فعلي على ٢٠ ديسمبر ٢٠٢٦ على قاعدة **منفصلة تمامًا**، والنتيجة إن البناء **مش بيكتمل** حاليًا بسبب سطرين.

## الإعداد (حقيقي، مش مقترح)

بدل ما نطلب مشروع Supabase جديد (الحصة المجانية محدودة)، أنشأت قاعدة بيانات **جديدة فارغة** جوه مشروع التجريبي:

```sql
CREATE DATABASE azu_rebuild_probe;   -- نجح
```

دي قاعدة **مستقلة** — ليها `public` بتاعها، ومالهاش أي علاقة بـ`public` بتاع التجريبي. **صفر لمس** لبيانات التجريبي أو الحي.

## المحاولة الأولى — الملف الأساسي كما هو

```bash
psql -f db/0000-base-schema.sql
```

**النتيجة: ٦٢٨ خطأ، صفر جداول.**

```
ERROR:  schema "public" already exists
ERROR:  current transaction is aborted, commands ignored until end of transaction block   × ٦٢٧
```

**السبب الجذري:** الملف بيعمل `CREATE SCHEMA public;` **من غير `IF NOT EXISTS`** (سطر ٢٨). أي قاعدة Supabase جديدة بيكون فيها `public` أصلًا، فالسطر بيفشل، والملف كله ملفوف في ترانزأكشن واحدة، فكل الأوامر اللي بعده بتتلغي.

**الأثر:** سطر واحد بيمنع ١٠٠٪ من إعادة البناء. **الإصلاح:** `CREATE SCHEMA IF NOT EXISTS public;`

## المحاولة الثانية — بعد إصلاح السطر (قبل إصلاحه في المستودع)

```bash
sed '28s/CREATE SCHEMA public;/CREATE SCHEMA IF NOT EXISTS public;/' 0000-base-schema.sql
```

**النتيجة: ٦٠٨ أخطاء، صفر جداول.**

```
ERROR:  schema "auth" does not exist
ERROR:  current transaction is aborted, commands ignored until end of transaction block   × ٦٠٧
```

**السبب الجذري:** الملف بيشاور على `auth.users` — سكيما `auth` بتاعة Supabase، مش جزء من الملف. على مشروع Supabase جديد `auth` بتكون موجودة أصلًا؛ لكن على قاعدة منشأة يدويًا (`CREATE DATABASE`) مفيش.

**الخلاصة المهمة:** الميجريشنز **مش مكتفية بذاتها**. هي معتمدة على سكيما `auth` (و`storage`) اللي Supabase بتجهّزها. يعني «إعادة البناء من الملفات» مش ممكنة على Postgres عادي — لازم **مشروع Supabase جديد** أو سكيما `auth` مُهيّأة مسبقًا.

## المحاولة الثالثة — بعد إصلاح السطر في المستودع + سكيما `auth` وهمية

أصلحت السطر ٢٨ في `0000-base-schema.sql` نفسه (commit `57e95920`)، وأنشأت في قاعدة الـprobe:
سكيما `auth` · سكيما `storage` · سكيما `extensions` · `auth.users(id, email, raw_user_meta_data)` · `auth.identities` · امتداد `pgcrypto`.
الأدوار `anon` و`authenticated` و`service_role` موجودة أصلًا على مستوى العنقود.

**النتيجة: ٣٢٥ خطأ، صفر جداول.**

```
ERROR:  function auth.uid() does not exist
ERROR:  current transaction is aborted, commands ignored until end of transaction block   × ٣٢٤
```

**السبب الجذري:** الميجريشنز بتستخدم `auth.uid()` — دالة بتوفّرها Supabase جوه سكيما `auth`. هي مش جزء من الملف، وليها سلوك مرتبط بمحرك المصادقة.

**قرار: وقفت هنا ومش هلفّقها.** كل ما هعمل stub لـ`auth.uid()` هيفتح اللي بعده (`auth.role()` · `auth.jwt()` · `storage.foldername()` …). النتيجة هتكون **إثبات إن الـstubs بتاعتي شغالة**، مش إن الميجريشنز بتبني قاعدة حقيقية. ده بالظبط اللي مصطفى رفضه.

## الحالة النهائية

| البند | النتيجة |
|---|---|
| قاعدة منفصلة اتعملت | ✅ `azu_rebuild_probe` |
| الملف الأساسي كما هو | ❌ فشل على السطر ٢٨ |
| بعد إصلاح السطر | ❌ فشل على `auth` |
| جداول اتبنت | **صفر** |
| بعد إصلاح السطر + stubs لـ`auth` | ❌ فشل على `auth.uid()` |
| عدد الجداول المطلوب | ٩٣ (من `01-diagrams.md`) |

## اعتماد على المنصة — الاستنتاج اللي لازم يتقال للمراجع

**إعادة بناء القاعدة من الملفات مش ممكنة على Postgres عادي.** الميجريشنز بتعتمد على كائنات Supabase بتوفّرها المنصة ومش موجودة في أي قاعدة عادية:

| الكائن | مين بيوفّره | استُخدم في |
|---|---|---|
| سكيما `auth` | Supabase | كل سياسات RLS |
| `auth.uid()` · `auth.role()` · `auth.jwt()` | Supabase (مرتبطة بمحرك المصادقة) | كل سياسات RLS تقريبًا |
| سكيما `storage` | Supabase | مسارات الملفات |
| الأدوار `anon` · `authenticated` · `service_role` | Supabase | كل `GRANT` |

**ده مش عيب في الميجريشنز — ده اعتماد مقصود على المنصة.** بس معناه إن الإثبات الحقيقي محتاج **مشروع Supabase فاضي**، مش قاعدة منشأة يدويًا.

## القيد النهائي — اتأكدت منه من حساب Supabase نفسه

فتحت صفحة إنشاء مشروع جديد جوه مؤسسة **AZU Science**، والمنصة رفضت بالنص ده:

> **Unable to create project under Free Plan organization**
> Owners and administrators are limited in how many active Free Plan projects they can have across all organizations.
> Members exceeding limit: **darshaya@gmail.com (Limit: 2 free projects)**
> To create a free project in this organization, you can:
> 1. Upgrade any of the affected organizations listed above to a paid plan.
> 2. Delete or pause any of the active Free Plan projects listed above.
> 3. Transfer a project under this organization to a Free Plan organization and pause it.

**يعني:** الخطة المجانية بتسمح بـ**مشروعين**، والاتنين مستخدمين (التجريبي والحي). **مفيش مشروع تالت** من غير ترقية لـPro أو إيقاف/مسح واحد من الاتنين.

**قرار:** **مشروع تالت ماتعملش.** إيقاف التجريبي أو الحي مش حاجة تتعمل من غير موافقة مصطفى، ومش هطلبها دلوقتي.

**الصورة:** `cloud-browser-20261220-080450.png` (سكرين شوت من صفحة الإنشاء).

## اللي لسه مطلوب

1. **مشروع Supabase فاضي** — **محجوب بالخطة المجانية** (الحد ٢، الاتنين مستخدمين). محتاج واحد من: ترقية لـPro · إيقاف مشروع مؤقتًا · حساب Supabase تاني.
2. تشغيل الـ٢٦٦ ملف بالترتيب على المشروع الجديد.
3. مقارنة **بالأسماء** مع الحي: الجداول · الأعمدة · المفاتيح · الفهارس · الدوال · الـTriggers · سياسات RLS.
4. تسجيل أي فرق.

**اللي اتحقق فعلًا في الجلسة دي:** إن السطر ٢٨ كان بيمنع ١٠٠٪ من البناء، واتصلح، والملف بقى idempotent.

## ملاحظات

- القاعدة المؤقتة `azu_rebuild_probe` اتشالت بعد التجربة. إعادة إنشائها بتاخد ثانيتين، والتجربة كلها بتاخد ~١٠٠ ثانية.
- **صفر لمس** لقاعدة التجريبي (`jmasuuflxbpomzodiyqo` / `public`) أو الحي (`nhufspxzwbtvmamukpoa`). العملية كلها كانت على `azu_rebuild_probe` بس.
- كل رقم فوق من مخرجات `psql` الفعلية، مش تقدير.
