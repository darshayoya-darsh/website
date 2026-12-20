-- تراجع عن إشعارات الموبايل والمجدول: يحذف الجدول والدوال والسر، ويوقف الإرسال.
-- ملاحظة: مجدولات الـ Worker تُزال من worker/wrangler.toml وإعادة النشر.
begin;
drop function if exists public.notif_digest_run(text);
drop function if exists public.push_done(text, bigint, bigint[], bigint[]);
drop function if exists public.push_targets(text, bigint);
drop function if exists public.push_pending(text, integer);
drop table if exists public.push_secret cascade;
drop table if exists public.push_subscriptions cascade;
alter table public.notifications drop column if exists pushed_at;
commit;
