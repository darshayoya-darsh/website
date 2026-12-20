-- تراجع عن تنظيف rate_buckets
BEGIN;
SELECT cron.unschedule('azu-rate-cleanup');
DROP FUNCTION IF EXISTS public.rate_cleanup();
COMMIT;
