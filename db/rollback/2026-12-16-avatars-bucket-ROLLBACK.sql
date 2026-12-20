-- =====================================================================
-- تراجع كامل عن مخزن صور البروفايل
-- Full rollback of the profile photo bucket.
-- ---------------------------------------------------------------------
-- بيمسح السياسات الأربعة، وبيمسح المخزن بس لو فاضي (مفيش صور مرفوعة).
-- لو فيه صور، المخزن بيفضل مكانه ومحدش يفقد صورته.
-- =====================================================================

begin;

drop policy if exists avatars_obj_read on storage.objects;
drop policy if exists avatars_obj_insert on storage.objects;
drop policy if exists avatars_obj_update on storage.objects;
drop policy if exists avatars_obj_delete on storage.objects;

delete from storage.buckets b
 where b.id = 'avatars'
   and not exists (select 1 from storage.objects o where o.bucket_id = 'avatars');

commit;
