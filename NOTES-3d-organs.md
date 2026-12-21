# نماذج 3D للأعضاء — بحث جاهز للبناء (مش مبني لسه)

## المصدر
NIH 3D (3d.nih.gov) — مكتبة Human Reference Atlas. الترخيص **CC-BY** مع نص إسناد جاهز لكل عضو
(Kristen Browne; Heidi Schlehlein, 3D Reference Organ for <العضو> v…, doi:10.48539/…).

## اللي اتأكد منه
- كل عضو له صفحة `https://3d.nih.gov/entries/<3DPX-ID>` وAPI بيرجّع JSON:
  `https://3d.nih.gov/api/entries/<3DPX-ID>` فيه `metadata.license` و`metadata.attributionInstructions`
  و`inputFiles[].s3Location` (روابط S3) و`workflowRuns[].outputFiles[].s3Location` (مخرجات GLB/STL).
- **روابط S3 المباشرة بترجّع 403** (البكت مش عام) — يعني لازم نستخدم مسار الـAPI
  `https://3d.nih.gov/api/submissions/<submissionId>/runs/<runId>/output-files/<fileId>`
  ونتأكد إنه بيرجّع GLB + `Access-Control-Allow-Origin` يسمح بالتحميل من github.io قبل البناء.
- مفيش endpoint بحث في الـAPI (`?search=` / `?q=` بترجّع CRAWL_NOT_FOUND)، فالأرقام بتتطلع من البحث أو من الموقع نفسه.

## الأعضاء اللي اتطلعت أرقامها (لسه محتاجة اختبار الرابط)
| العضو | الصفحة | GLB (inputFiles) |
| --- | --- | --- |
| قلب (ذكر) | 3DPX-021000 | `2108249/VH_M_Heart.glb` |
| كلى (أنثى، شمال) | 3DPX-020967 | `2104509/VH_F_Kidney_L.glb` |
| كبد (أنثى) | 3DPX-020973 | `2104515/VH_F_Liver.glb` |
| رئة (أنثى) | 3DPX-021008 | `2108491/3d-vh-f-lung.glb` |
| مخ (أنثى) | 3DPX-020959 | `2104501/3d-vh-f-allen-brain.glb` |

## خطة البناء (الجولة الجاية)
1. أتأكد من مسار تحميل شغال + CORS لكل عضو (سكربت curl صغير).
2. أضيف مجموعة "أعضاء" في `src/Models3D.tsx` بنفس نمط NASA الحالي (`model-viewer`)، وكل مجسم تحته سطر:
   الاسم العربي + المصدر + المؤلف + الترخيص CC-BY + رابط الصفحة.
3. اختبار على /test/ (390 و1366) إن المجسم بيفتح فعلًا، وإن مفيش أخطاء JS.
4. ما ينفعش أنشر أي مجسم قبل ما أتأكد إنه ظاهر بعيني.
