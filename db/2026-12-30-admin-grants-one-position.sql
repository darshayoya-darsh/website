-- ٣٠ ديسمبر ٢٠٢٦: منصب واحد لكل شخص — منع تكرار نفس المراقب على نفس المنصب.
--
-- اللي اتشغّل فعليًا على الحي (nhufspxzwbtvmamukpoa) والتجريبي (jmasuuflxbpomzodiyqo)
-- من محرر SQL في لوحة Supabase، بنفس الترتيب:
--   ١) حذف الصف 516 بالمعرّف (نسخة مكررة بالحرف من 515: نفس الإيميل، نفس المنصب،
--      نفس الكلية، نفس الصلاحيات؛ الفرق الوحيد created_at بفارق ٢٠ ثانية).
--   ٢) إنشاء الفهرس الفريد admin_grants_one_position.
-- على التجريبي الجدول كان فاضي (صفر صفوف) فالفهرس اتعمل من غير أي حذف.
--
-- المفتاح: نفس الشخص + نفس نوع التعيين + نفس النطاق + نفس الكلية + نفس اللجنة
-- + نفس القسم + نفس العنصر. أي اختلاف في واحدة منهم = منصب مختلف ومسموح.
-- faculty/category مش بيقبلوا NULL في الجدول، بس بنلفّهم بـ coalesce عشان لو بقوا
-- قابلين لـ NULL في أي وقت يفضل الفهرس شغال.

create unique index if not exists admin_grants_one_position
  on public.admin_grants (
    lower(email),
    coalesce(kind, ''),
    scope,
    coalesce(faculty, ''),
    coalesce(committee, ''),
    coalesce(section, ''),
    coalesce(item, '')
  );

-- نفس الحذف لو احتاج يتعاد على قاعدة فيها نسخ مكررة قديمة (بيحذف الأحدث ويسيب الأقدم).
-- متشغّلش على الحي لأنه اتنفذ يدويًا بالمعرّف 516.
-- with d as (
--   select id, row_number() over (
--     partition by lower(email), coalesce(kind,''), scope, coalesce(faculty,''),
--                  coalesce(committee,''), coalesce(section,''), coalesce(item,'')
--     order by created_at, id) rn
--   from public.admin_grants)
-- delete from public.admin_grants g using d where g.id = d.id and d.rn > 1;
