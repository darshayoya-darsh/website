-- 2026-12-14 · تنظيف جدول الحدود rate_buckets كل ساعة (نفس اللي اتعمل على التجريبي)
-- ليه: كل طلب بيسجّل وقت في مصفوفة hits، والمصفوفة بتكبر للأبد. التنظيف بيشيل الأوقات
-- القديمة ويحذف الدلاء الفاضية، فحجم الجدول يفضل ثابت.
-- آمن: مبيلمسش أي دلو فيه نشاط خلال آخر 24 ساعة (أطول نافذة في محدّد المعدل ساعة واحدة).
BEGIN;

CREATE OR REPLACE FUNCTION public.rate_cleanup() RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE removed integer;
BEGIN
    UPDATE public.rate_buckets b
       SET hits = COALESCE((SELECT array_agg(h) FROM unnest(b.hits) AS h WHERE h > now() - interval '24 hours'), '{}'::timestamptz[])
     WHERE cardinality(b.hits) > 0;

    DELETE FROM public.rate_buckets WHERE cardinality(hits) = 0;
    GET DIAGNOSTICS removed = ROW_COUNT;
    RETURN removed;
END $$;

REVOKE ALL ON FUNCTION public.rate_cleanup() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rate_cleanup() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_cleanup() TO service_role;

SELECT cron.schedule('azu-rate-cleanup', '17 * * * *', $$SELECT public.rate_cleanup()$$);

COMMIT;
