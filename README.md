# AZU Science

**العربية** | [English](#english)

منصة طلابية لكليات العلوم الأربع بجامعة الأزهر (علوم بنين القاهرة، علوم بنات القاهرة، علوم بنين أسيوط، علوم بنات أسيوط). تجمع كل ما يحتاجه الطالب في مكان واحد: الأقسام والتخصصات، البرامج المتميزة بنظام الساعات المعتمدة، والمواد والملفات، وأدوات الطالب (الحاسبة الأكاديمية، الجداول، القاموس العلمي، المعمل، مكتبة البرامج)، ومساعد دراسي.

بادرة طلابية: من الطلاب، للطلاب.

## محتويات المستودع

- `src/` — كود الواجهة (React + TypeScript): الصفحات، لوحة الإدارة، المساعد، القاموس (`dict*.ts`)، `data.ts` لمحتوى الأقسام، `style.css` للتصميم، `photos/` للصور.
- `web/` — إعداد البناء (Vite) الذي يبني `src/` ويخرج إلى `web/dist`.
- `worker/` — Cloudflare Worker للمساعد الدراسي (يعتمد على القاموس كمرجع)، مع حدود استخدام لكل IP.
- `db/` — ملفات SQL لقاعدة بيانات Supabase (الجداول وسياسات RLS والصلاحيات)، مرتبة بالتاريخ.
- `docs/` — خارطة الطريق والمراجعات.

## ملاحظات تقنية

- الواجهة: React + Vite، مع التوجيه عبر `react-router-dom` (باسم مستعار `@app/router` في `web/src/router-shim.tsx`).
- الخلفية: Supabase (تسجيل الدخول، قاعدة البيانات، سياسات RLS)، وتخزين الملفات على Backblaze B2.
- التصميم عربي أولًا (RTL) مع دعم للإنجليزية، ومتجاوب مع الشاشات الصغيرة. بدون إيموجي: أيقونات SVG فقط.
- تعريفات القاموس مكتوبة داخليًا وتحتاج مراجعة علمية متخصصة.

## البناء والنشر

- الموقع: `https://darshayoya-darsh.github.io/website/`
- للبناء محليًا: `cd web && npm install && npm run build`
- النشر يدوي حاليًا: محتويات `web/dist` تُدفع إلى فرع `gh-pages`.
- الـWorker: `cd worker && npx wrangler deploy` (يحتاج حساب Cloudflare).

### الفروع — أي فرع هو المنشور (١٧ ديسمبر ٢٠٢٦)

- **المنشور فعلًا هو فرع `live`.** الكود اللي على `live` هو اللي بيتبني ويتبعت لـ`gh-pages`.
- **`main` قديم ومتخلّف** (وراه ١٦٣ كوميت من `live`، ومعه ١٣ كوميت مش موجودة في `live`). **مفيش دمج ولا حذف ولا إعادة كتابة لأي فرع قبل الإطلاق** — التنضيف بعد الإطلاق.
- التجربة (trial) بتتبني من فرع `test/ui-phase1` وبتنشر في مجلد `test/` على نفس فرع `gh-pages`؛ ملفات الجذر مابتتغيرش معاها.
- أي migration جديد يتكتب في `db/` على الفرع اللي بيتبني منه، ويتطبق على القاعدة بنفس الترتيب المسجّل هنا.

---

## English

A student platform for the four Faculties of Science at Al-Azhar University (Boys/Girls, Cairo/Assiut). It collects what a student needs in one place: departments and specializations, the credit-hour special programs, course materials, student tools (academic calculator, schedules, scientific dictionary, lab, software hub) and a study assistant.

A student initiative: built by students, for students.

### Repository contents

- `src/` — front-end code (React + TypeScript): pages, admin panel, assistant, dictionary (`dict*.ts`), `data.ts` for department content, `style.css`, `photos/`.
- `web/` — Vite build setup that bundles `src/` into `web/dist`.
- `worker/` — Cloudflare Worker for the study assistant (grounded on the dictionary), with per-IP rate limits.
- `db/` — Supabase SQL migrations (tables, RLS policies, permissions), ordered by date.
- `docs/` — roadmap and reviews.

### Technical notes

- Front end: React + Vite, routing through `react-router-dom` (aliased as `@app/router` in `web/src/router-shim.tsx`).
- Back end: Supabase (auth, database, RLS), file storage on Backblaze B2.
- Arabic-first RTL design with English support, fully responsive. No emojis: SVG icons only.
- Dictionary definitions are written in-house and still need expert scientific review.

### Build and deploy

- Site: `https://darshayoya-darsh.github.io/website/`
- Build locally: `cd web && npm install && npm run build`
- Deployment is manual for now: push the contents of `web/dist` to the `gh-pages` branch.
- Worker: `cd worker && npx wrangler deploy` (needs a Cloudflare account).
