-- =====================================================================
-- AZU Science — حفظ عروض الطلبة في الحساب: مخزن خاص + جدولين
-- Student deck saving: private storage bucket + two tables.
-- ---------------------------------------------------------------------
-- إضافي وآمن لإعادة التنفيذ: كل خطوة إما create ... if not exists أو
-- drop ... if exists قبل الإنشاء. مفيش أي لمس لجدول موجود ولا لأي مصفوفة
-- صلاحيات، ومفيش أي قراءة عامة: المخزن خاص والوصول للمالك بس.
--
-- سقف الصور (٢٠ صورة لكل طالب) مفروض في مكانين:
--   ١) trigger على جدول الصور — بيمنع الصف رقم ٢١.
--   ٢) سياسة الرفع على المخزن نفسه — بتمنع الملف رقم ٢١ حتى لو العميل رفع
--      ملفات من غير ما يكتب صفوف. الاتنين بيقروا نفس الرقم.
-- وسقف حجم بيانات العرض الواحد في الجدول ٢٥٦ كيلوبايت (العرض من غير صور
-- بيبقى عشرات الكيلوبايت، فالسقف واسع ومش بيضايق حد).
--
-- التراجع الكامل: db/2026-12-16-deck-assets-ROLLBACK.sql
-- =====================================================================

begin;

-- ----------------------------------------------------------------------
-- ١) المخزن — خاص (public = false)، حد ٣ ميجا للملف، صور بس
-- ----------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deck-assets', 'deck-assets', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------
-- ٢) عدّاد ملفات الطالب في المخزن — security definer عشان يقرا كل ملفات
--    المجلد من غير ما يدخل في سياسة القراءة نفسها (منعًا للدوران)
-- ----------------------------------------------------------------------
create or replace function public.deck_storage_used() returns integer
language sql
stable
security definer
set search_path = public, storage
as $$
    select count(*)::int
      from storage.objects o
     where o.bucket_id = 'deck-assets'
       and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;

revoke all on function public.deck_storage_used() from public;
grant execute on function public.deck_storage_used() to authenticated;

-- ----------------------------------------------------------------------
-- ٣) سياسات المخزن — كل طالب يقرا ويكتب جوه مجلد <معرّفه> وبس،
--    والرفع ممنوع بعد ٢٠ ملف
--    المسار: <user_id>/<deck_id>/<asset_id>.jpg
-- ----------------------------------------------------------------------
drop policy if exists deck_obj_read on storage.objects;
create policy deck_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists deck_obj_insert on storage.objects;
create policy deck_obj_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'deck-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.deck_storage_used() < 20
  );

drop policy if exists deck_obj_update on storage.objects;
create policy deck_obj_update on storage.objects for update to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists deck_obj_delete on storage.objects;
create policy deck_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'deck-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------
-- ٤) جدول العروض — العرض نفسه (الإعدادات والشرائح) كـ jsonb
-- ----------------------------------------------------------------------
create table if not exists public.decks (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    title text not null default '',
    data jsonb not null,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    constraint decks_title_len check (char_length(title) <= 200),
    constraint decks_data_size check (length(data::text) <= 262144)
);

create index if not exists decks_user_updated_idx on public.decks (user_id, updated_at desc);

-- ----------------------------------------------------------------------
-- ٥) جدول صور العروض — مرجع لكل صورة في المخزن (بلا محتوى في الداتابيز)
-- ----------------------------------------------------------------------
create table if not exists public.deck_assets (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    deck_id uuid references public.decks(id) on delete cascade,
    path text not null unique,
    bytes integer not null default 0 check (bytes >= 0),
    created_at timestamp with time zone not null default now()
);

create index if not exists deck_assets_user_idx on public.deck_assets (user_id);

-- ----------------------------------------------------------------------
-- ٦) الحد: ٢٠ صورة لكل طالب (تُحسب على الصفوف، والقراءة محصورة بالـRLS
--    على صفوف المستخدم نفسه، فالعدّ صحيح مهما كان العميل)
-- ----------------------------------------------------------------------
create or replace function public.deck_asset_cap() returns trigger
language plpgsql
set search_path = public
as $$
declare n integer;
begin
    select count(*) into n from public.deck_assets where user_id = new.user_id;
    if n >= 20 then
        raise exception 'deck_asset_cap' using errcode = 'check_violation';
    end if;
    return new;
end $$;

drop trigger if exists deck_assets_cap on public.deck_assets;
create trigger deck_assets_cap before insert on public.deck_assets
  for each row execute function public.deck_asset_cap();

-- ----------------------------------------------------------------------
-- ٧) updated_at بيتحدّث لوحده مع أي تعديل على العرض
-- ----------------------------------------------------------------------
create or replace function public.decks_touch() returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end $$;

drop trigger if exists decks_touch on public.decks;
create trigger decks_touch before update on public.decks
  for each row execute function public.decks_touch();

-- ----------------------------------------------------------------------
-- ٨) الصلاحيات — للمسجلين بس، ومفيش أي وصول لغير المسجلين
-- ----------------------------------------------------------------------
revoke all on public.decks from anon;
revoke all on public.deck_assets from anon;
grant select, insert, update, delete on public.decks to authenticated;
grant select, insert, update, delete on public.deck_assets to authenticated;

-- ----------------------------------------------------------------------
-- ٩) RLS — كل طالب بيشوف ويعدّل صفوفه هو بس
-- ----------------------------------------------------------------------
alter table public.decks enable row level security;
alter table public.deck_assets enable row level security;

drop policy if exists decks_own on public.decks;
create policy decks_own on public.decks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists deck_assets_own on public.deck_assets;
create policy deck_assets_own on public.deck_assets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

commit;
