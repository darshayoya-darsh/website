-- =====================================================================
-- تراجع كامل عن db/2026-12-16-deck-assets.sql
-- بيمسح الجدولين وسياسات المخزن، وبيمسح المخزن نفسه لو فاضي.
-- لو فيه صور مرفوعة، المخزن بيتقفل للمستخدمين وبيفضل موجود لحد ما يتفش
-- من لوحة التخزين — مش بنمسح ملفات طلبة تلقائيًا.
-- =====================================================================

begin;

drop policy if exists deck_assets_own on public.deck_assets;
drop policy if exists decks_own on public.decks;

drop trigger if exists deck_assets_cap on public.deck_assets;
drop trigger if exists decks_touch on public.decks;
drop function if exists public.deck_asset_cap();
drop function if exists public.deck_storage_used();
drop function if exists public.decks_touch();

drop table if exists public.deck_assets;
drop table if exists public.decks;

drop policy if exists deck_obj_read on storage.objects;
drop policy if exists deck_obj_insert on storage.objects;
drop policy if exists deck_obj_update on storage.objects;
drop policy if exists deck_obj_delete on storage.objects;

delete from storage.buckets b
 where b.id = 'deck-assets'
   and not exists (select 1 from storage.objects o where o.bucket_id = 'deck-assets');

commit;
