# سجل التغييرات

> بيتكتب يدويًا. كل بند بيربط بـcommit حقيقي.

## [غير منشور] — ٢٠ ديسمبر ٢٠٢٦

### أمن
- **ترقية `pdfjs-dist` 3.11.174 → 6.5.438** لسدّ `GHSA-wgrm-67xf-hhpq` · `ffdd4b50` · **مرفوع على الحي** `d96a3be4`. الاسم المستعار بقى `pdf.min.mjs` والـworker `web/public/pdf.worker.min.mjs`، واتحدّثت ٤ مواضع `workerSrc` (منها مسار `/website/` ثابت قديم في `deckImport.ts`).
- **إثبات صفر انحدار:** مقارنة استخراج النص من PDF عربي حقيقي بالنسختين في نفس الصفحة — الناتج مطابق حرف بحرف (٣٢٧ عنصرًا · ٦٣ حرفًا عربيًا).
- خطوة `npm audit` في CI (تقرير فقط حاليًا).
- `.env.example` بأسماء المتغيرات فقط (٣٣ اسمًا، صفر قيم) + استثناء في `.gitignore`.

### إصلاحات
- **الاختبارات بقت تشتغل على Node 22: ٩/٩** · `57e95920`
  - `src/plotMath.ts`: خصائص باراميتر TypeScript (`constructor(readonly …)`) اتحوّلت لحقول عادية — كانت بتمنع `tools-math.test.mjs` من التشغيل أصلًا.
  - `worker/src/index.js`: `import TERMS from './terms.json' with { type: 'json' }`.
  - **متحقق:** `node --check` + `wrangler deploy --dry-run` ناجحان.
- **`db/0000-base-schema.sql`: `CREATE SCHEMA IF NOT EXISTS public;`** · `57e95920` — السطر القديم كان بيفشل على أي قاعدة جديدة ويلغي الترانزأكتشن كلها (٦٢٨ خطأ متتالٍ).
- **`inbox_messages`**: صلاحية `UPDATE` على مستوى العمود `read_at` بدل الجدول (ثغرة «علّم مقروء»).
- **hCaptcha**: فشل التحميل بقى fail-open بدل ما يقفل التسجيل.
- **بوابة التحقق بخطوتين**: حقل الكود بيظهر دائمًا · حماية على مسار الدخول · حماية من الجلسة المنتهية في `needsMfa`.

### واجهة
- إزالة شريط «مقرراتي / مقررات دفعتي» من الرئيسية.
- `DayCard`: تفريق «مفيش جدول» عن «مفيش محاضرات النهاردة» + لينك دايمًا.
- تأكيد الحذف بيذكر اسم الصف.
- استعادة تفاصيل سجل النشاط.
- سعة مجموعات المجتمع.

### صلاحيات
- **المرحلة ١ و٢ مكتملتان على التجريبي والحي:** أنواع ونطاقات على مستوى العنصر · `admin_grants.target_section` / `item` · تبويب `tools` · شاشة إضافة مشرف بمعاينة الاسم · مصدر واحد `src/tools.ts`.

### توثيق هندسي
- `docs/engineering/01-diagrams.md` — ٨ مخططات Mermaid · ERD أساسي + ٤ فرعية · فهرس ٩٣ جدولًا.
- `docs/engineering/02-api.md` — مولّد من الكود: ٢٣١ دالة RPC + ٢٨ مسار Worker · مع خطوة `--check` في CI.
- `docs/engineering/00-readiness-scorecard.md` — جدول موزون ٨٨٠ نقطة: **٦٢.٨٪** للحزمة · **٧٨.٣٪** للأمن منفصلًا.
- `docs/engineering/03-vulnerabilities.md` — من ١٠ ثغرات إلى ٤.
- `docs/engineering/04-tests.md` — جرد ٦٩ سكربت بنتايج تشغيل حقيقية.
- `docs/engineering/05-db-rebuild.md` — ٣ محاولات بناء حقيقية + قيد الخطة المجانية.
- `docs/engineering/adr.md` — ٥ قرارات بالبديل المرفوض والثمن.
- `docs/engineering/troubleshooting.md` — ١٠ بنود من حوادث حقيقية.
- `docs/engineering/rollback-pdfjs.md` — خطة رجوع مكتوبة قبل الترقية.

### أدوات
- `scripts/test.mjs` + `npm test` — فحص واحد: توثيق API · صيغة Worker · TypeScript.
- `scripts/gen-api-docs.mjs` — توثيق API مولّد من الكود.

---

## قيود معروفة (مش مخفية)
- **٣ ثغرات مفتوحة:** `vite` (critical، تطوير فقط) · `esbuild` (تطوير) · `image-size` + `pptxgenjs` (وقت التشغيل، DoS). `pptxgenjs` محتاج قرار ترقية.
- **مفيش مشروع Supabase تالت:** الخطة المجانية بحد ٢، والاتنين مستخدمين → إثبات إعادة البناء محجوب.
- **مفيش unit tests ولا تغطية مقاسة**، و٦٥ سكربت متصفح بدون مشغّل.
- **رفع الملفات من اللوحة بيرفض** برسالة «جلستك انتهت» المضللة — تحت الإصلاح.
