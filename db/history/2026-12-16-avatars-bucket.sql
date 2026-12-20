-- =====================================================================
-- AZU Science — مخزن صور البروفايل (bucket اسمه avatars)
-- Profile photo storage bucket.
-- ---------------------------------------------------------------------
-- الكود بيرفع صورة الطالب على avatars/<user_id>/avatar.webp من أول ما
-- الميزة اتكتبت، لكن المخزن نفسه عمره ما اتعمل — فكل رفع كان بيرجع
-- NoSuchBucket والطالب بيشوف رسالة عامة. الملف ده بيعمل المخزن وسياساته.
--
-- آمن لإعادة التنفيذ: insert ... on conflict do update + drop policy if exists.
-- المخزن خاص (public = false): الصورة بتتقرا بتوكن صاحبها بس، مش بلينك.
-- كل طالب يقرا ويكتب جوه مجلد <معرّفه> وبس.
--
-- التراجع: db/2026-12-16-avatars-bucket-ROLLBACK.sql
-- =====================================================================

begin;

-- ----------------------------------------------------------------------
-- ١) المخزن — خاص، حد ٨ ميجا للملف (نفس حد الواجهة MAX_PHOTO_BYTES)، صور بس
-- ----------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------
-- ٢) سياسات المخزن — المسار: <user_id>/avatar.webp
-- ----------------------------------------------------------------------
drop policy if exists avatars_obj_read on storage.objects;
create policy avatars_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_obj_insert on storage.objects;
create policy avatars_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_obj_update on storage.objects;
create policy avatars_obj_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_obj_delete on storage.objects;
create policy avatars_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

commit;
