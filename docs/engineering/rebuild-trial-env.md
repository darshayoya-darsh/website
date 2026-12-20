# إعادة بناء البيئة التجريبية من الصفر

> الخطوات دي هي اللي بتُستخدم فعلًا. الأوامر منقولة كما تُشغَّل، مش مكتوبة من الذاكرة.

## ١. المتطلبات

| البند | القيمة |
|---|---|
| مشروع Supabase | `jmasuuflxbpomzodiyqo` (منفصل تمامًا عن الحي `nhufspxzwbtvmamukpoa`) |
| Pooler | `aws-0-eu-west-1.pooler.supabase.com` (وبديل `aws-1-eu-west-1`) |
| المستودع | `darshayoya-darsh/website` — فرع `gh-pages`، مجلد `test/` |
| المسار المنشور | `https://darshayoya-darsh.github.io/website/test/` |
| الحسابات التجريبية | `qa.panel.0553@azu.test` (أدمن) · `qa.super2@azu.test` (طالب/مشرف) |

## ٢. بناء قاعدة البيانات

```bash
cd db
psql "$TRIAL" -f 0000-base-schema.sql
# بعدين كل ملف بالترتيب الزمني حسب اسمه
for f in $(ls 2026-*.sql | sort); do echo "== $f"; psql "$TRIAL" -q -f "$f"; done
```

**تحذير:** الميجريشنز **مش مكتفية بذاتها** — بتعتمد على سكيما `auth` ودوال `auth.uid()`/`auth.role()`/`auth.jwt()` وسكيما `storage` والأدوار `anon`/`authenticated`/`service_role`. **لازم مشروع Supabase حقيقي**، مش قاعدة Postgres عادية. التفاصيل في `05-db-rebuild.md`.

## ٣. بناء الواجهة للتجريبي

```bash
cd web
AZU_LANE=test \
AZU_BASE=/website/test/ \
AZU_SUPA_URL=https://jmasuuflxbpomzodiyqo.supabase.co \
VITE_SUPA_URL=https://jmasuuflxbpomzodiyqo.supabase.co \
AZU_SUPA_KEY=<publishable key للتجريبي> \
npm run build
```

البناء بيشغّل تلقائيًا: `make404` · `makeSeo` · `addCsp` · `noindex` · `stamp-sw`.

## ٤. النشر

```bash
cd /tmp/ghp6
cp -r /tmp/livework/web/dist/. ./test/
git add -A test
git commit -m "trial: <الوصف>"
git push origin gh-pages
```

**مهم:** للتجريبي `git add -A test` (مش `-A .`). للحي `git add -A -- . ':(exclude)test'`. الخلط بينهم بيمسح lane.

## ٥. التحقق إن النشر وصل (إجباري)

GitHub Pages بيأخد ١–٤ دقايق. **متقولش «اتنشر» قبل التطابق:**

```bash
curl -s "https://darshayoya-darsh.github.io/website/test/?cb=$(date +%s)" | grep -oE 'index-[A-Za-z0-9_-]+\.js'
# قارن بالهاش اللي في web/dist/index.html
```

## ٦. اختبار الدخان بعد النشر

1. افتح `/website/test/` — الصفحة الرئيسية بتحمّل.
2. سجّل دخول بحساب QA.
3. افتح شاشة بتقرأ من القاعدة (الملف الشخصي أو لوحة الأدمن).
4. **لو أي خطوة فشلت، البيئة مش جاهزة** — متكملش.

## ٧. الحسابات التجريبية

| الحساب | الدور | الاستخدام |
|---|---|---|
| `qa.panel.0553@azu.test` | أدمن (super admin) | اختبار لوحة الإدارة · الصلاحيات الكاملة |
| `qa.super2@azu.test` | طالب + صلاحية إشراف | اختبار مسار المشرف العادي |

**قاعدة ثابتة:** أي حساب اختبار بيتعمل لازم **يتمسح** بعد الشغل، و`admin_grants` لازم ترجع لعددها الأصلي.

## ٨. التنظيف

- أي صف أنشأته أثناء الاختبار: **امسحه من القاعدة بالـ`id`** اللي رجع من الإنشاء — **ممنوع** الضغط على زر حذف في الواجهة.
- أي ملف اترفع: امسح صفه، وسجّل إن كائن التخزين ممكن يفضل بدون صف.
- الحسابات التجريبية: تتحذف قبل الإغلاق.

## ٩. ما لا يجب فعله أبدًا

- فتح صفحة **الحي** في سوبابيز أو تشغيل DDL عليه.
- تشغيل نفس ملف ميجريشن مرتين (بيطلع `already exists`).
- `git add -A .` من جذر مستودع `gh-pages`.
- اختبار شيء بحساب مصطفى الحقيقي.
