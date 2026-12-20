# خطة الرجوع — ترقية pdfjs-dist

## الحالة قبل الترقية (نقطة الرجوع)
- المكتبة: `pdfjs-dist@3.11.174`
- الكوميت قبل الترقية: `82bfb771` (فرع `livefix`) — حزمة التوثيق والأدوات.
- الباندل المنشور على الحي قبل الترقية: `index-Bp4iKJAn.js` (gh-pages `40f8d964`).
- الباندل المنشور على التجريبي قبل الترقية: `index-DUew-pDq.js` (gh-pages `6bfa0f91`).

## ما الذي تغيّر في الترقية
1. `web/package.json`: `pdfjs-dist` من `^3.11.174` إلى `6.5.438`.
2. `web/vite.config.ts`: الاسم المستعار `pdfjs-lib` بقى يشاور على `node_modules/pdfjs-dist/build/pdf.min.mjs` بدل `pdf.min.js`.
3. `web/public/pdf.worker.min.js` (نسخة v3) اتشال، واتحط مكانه `web/public/pdf.worker.min.mjs` (نسخة v6).
4. أربعة مواضع بتضبط `GlobalWorkerOptions.workerSrc` بقت تشاور على `pdf.worker.min.mjs`:
   `src/deckImport.ts` · `src/docText.ts` · `src/ItemViewer.tsx` · `src/StudyHelper.tsx`.
   (وكمان `deckImport.ts` كان فيه مسار ثابت `/website/` — بقى `import.meta.env.BASE_URL`، وده بيصلّح مسار الـworker على لين التجريبي.)

## الرجوع — بالترتيب

### أ. رجوع الكود (الأسرع، بلا فقدان بيانات)
```bash
cd <مسار المستودع>
git revert --no-edit <كوميت الترقية>      # أو: git checkout 82bfb771 -- web/package.json web/vite.config.ts src/ web/public/
cd web && npm ci
npm run build                              # ثم أعد نشر dist كما في كل مرة
```

### ب. رجوع الباندل المنشور فقط (لو المشكلة في النشر مش في الكود)
```bash
# الحي: أعد نشر الباندل السابق
cd <مجلد gh-pages> && git revert --no-edit <كوميت نشر الحي>
# التجريبي: نفس الفكرة على مجلد test/
```

### ج. رجوع المكتبة وحدها (لو الترقية سليمة والباقي لا)
```bash
cd web && npm install pdfjs-dist@3.11.174
# وبعدها أعد نسخ الـworker القديم إلى web/public/pdf.worker.min.js
# وأرجع أسماء الملفات في المواضع الأربعة وملف vite.config.ts
```

## التحقق بعد أي رجوع
1. `npm test` في `web/` يعدّي (توثيق API · صيغة الـWorker · TypeScript).
2. فتح PDF من مسار الطالب ومن مسار المشرف، والتنقل بين الصفحات.
3. الكونسول مفيهوش أخطاء `worker` أو `Setting up fake worker`.

## ما لا تغطيه هذه الخطة
- **لا يوجد نشر آلي مع rollback بضغطة**: النشر يدوي (دفع إلى `gh-pages`)، فزمن الرجوع = زمن بناء + دفع + انتشار GitHub Pages (دقيقة إلى أربع).
- **لا توجد نسخة احتياطية من الباندل السابق على الاستضافة** — الرجوع يعتمد على تاريخ `gh-pages` في المستودع.
