# البيانات الصناعية

> **الحالة: متجرّبة فعليًا على التجريبي (٢٠ ديسمبر ٢٠٢٦، ١:٣٨ م).** الملفات بتتزرع **عبر الـAPI بجلسة مصادق عليها**، مش بـSQL.

## النتيجة المتحققة

| الكيان | اتعمل | الطريقة | النتيجة |
|---|---|---|---|
| ملفات (PDF) | **٢** | `/upload-ticket` ثم `/upload-raw` على الـWorker بجلسة `aal2` | **HTTP 200** · الصفوف **٨١** و**٨٢** · الحالة `live` — يعني ظاهرة للطلبة فورًا |
| أنشطة | **٠** | محاولة `POST /rest/v1/activities` مباشرة | **403** `permission denied for table activities` |

## ليه SQL مش بينفع (تلات عقبات مقيسة)

### ١) `profiles.id` عليه مفتاح خارجي على `auth.users`
```
ERROR: insert or update on table "profiles" violates foreign key constraint "profiles_id_fkey"
```
مفيش «طالب صناعي» من غير مستخدم مصادقة حقيقي. المستخدمين بيتعملوا من التطبيق أو من لوحة Supabase.

### ٢) `files` مفيهاش عمود `mime`
الأعمدة الفعلية: `faculty` · `category` · `department` · `year` · `course_code` · `title` · `kind` · `b2_key` · `size_bytes` · `ext` · `uploaded_by` · `status` · `sort_order`.

### ٣) `files_insert_guard` بيرفض الإدخال من غير جلسة
```
ERROR: ليس لديك صلاحية على هذا النطاق.
```
المشغّل بيقرأ `auth.uid()`، و`psql` المباشر مالوش `auth.uid()`. **إدخال الملفات لازم يعدّي من التطبيق أو الـAPI.**

### ٤) الأنشطة مش بتتقبل إدخال مباشر حتى بجلسة
```
403 permission denied for table activities
```
مفيش `GRANT INSERT` على `activities` للدور `authenticated`. لازم تمر من الـRPC بتاعة الأنشطة في التطبيق.

## الطريقة الصح — اللي اشتغلت

```js
// ١) تذكرة رفع (بتتحقق من الصلاحية والنطاق)
POST {WORKER}/upload-ticket   Bearer <access_token>
{ faculty:'boys-cairo', category:'basic', department:'physics-math',
  year:1, course_code:'SYN101', title:'SYN-...', kind:'exam',
  ext:'pdf', size:<bytes>, mime:'application/pdf' }

// ٢) البايتات
POST {WORKER}/upload-raw?ticket=<ticket>   Bearer <access_token>
Content-Type: application/pdf  <bytes>
```

بيرجّع صف الملف بالـ`id`، وحالته `live` (ظاهر للطلبة فورًا).

## الصفوف اللي اتزرعت

| id | العنوان | النوع | الحالة |
|---|---|---|---|
| **٨١** | SYN-امتحان-تجريبي | exam | live |
| **٨٢** | SYN-محاضرة-تجريبية | exam | live |

**ملاحظة:** الاتنين تحت `boys-cairo/basic/physics-math/y1` · مقرر `SYN101`. **مساحتهم في التخزين بتفضل موجودة بعد مسح الصفوف** (كائنات B2 بدون صف) — نفس السلوك المعروف في المنصة.

## التنضيف

```sql
-- بالـid، من القاعدة مباشرة
delete from public.files where id in (81, 82);
```

أو بالبادئة: `delete from public.files where title like 'SYN-%';`

## اللي لسه ناقص

- **أنشطة صناعية:** محتاجة تمر من RPC التطبيق (`activity_*`)، مش إدخال مباشر.
- **طلبة صناعيين:** محتاجين مستخدمي مصادقة — يتعملوا من التطبيق أو اللوحة.
- **ملف حقيقي المحتوى:** الملفات المزروعة PDF بسيط جدًا (بلا محتوى حقيقي) — كفاية لاختبار الظهور والقراءة من القاعدة، مش لاختبار العرض.
