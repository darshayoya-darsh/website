-- 2026-12-31 — الأنشطة: صاحب النشاط المرفوض يرجّعه مسودة، ويقرا صفوفه هو
--
-- المشكلة: أمين المساعد (can_publish = false) لما نشاطه يترفض، «ابعت للمراجعة»
-- بينفّذ خطوتين: rejected → draft ثم draft → pending. الخطوة الأولى كانت
-- مربوطة بصلاحية النشر في activity_status، فبترمي publish_forbidden — يعني
-- حلقة المراجعة بتقفل على صاحب النشاط ومش بيعرف يعدّل ولا يبعت تاني.
-- وكمان سياسة القراءة activities_read مكانتش بتسمح لأي حد غير مشرف الكلية
-- والسوبر يقرا صفوف غير المنشورة، فصاحب النشاط مكانش شايف مسودته ولا المرفوض.
--
-- التغيير (إضافي، ومفيش صلاحية موجودة بتتوسّع):
--   ١) activity_status: الانتقال rejected → draft مسموح لصاحب النشاط (owner_id).
--      النشر والأرشفة وسحب محتوى منشور لسه بصلاحية النشر بس.
--   ٢) activities_read: صاحب النشاط يقرا صفوفه هو (owner_id = auth.uid()).
--
-- التراجع: db/rollback/2026-12-31-activity-owner-back-to-draft-ROLLBACK.sql

begin;

CREATE OR REPLACE FUNCTION public.activity_status(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.activities;
begin
  if p_status not in ('draft','pending','published','rejected','archived') then
    raise exception 'bad_status' using errcode = '22000';
  end if;
  select * into a from public.activities where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;

  /* الصلاحية بتتأكد من الحالة المطلوبة نفسها، حتى لو هي الحالة الحالية
     (مثال: إعادة تعليم «مرفوض» عشان تتغير ملاحظة الرفض). */
  /* ٣١ ديسمبر: صاحب النشاط المرفوض بيرجّعه مسودة بنفسه. الخطوة دي كانت تحت
     صلاحية النشر، فأمين المساعد (can_publish = false) كان بيتقفل عليه باب
     المراجعة: ميقدرش يعدّل ولا يبعت تاني. الانتقال ده وحده — rejected → draft —
     ولسه مفيش نشر ولا سحب محتوى منشور من غير صلاحية النشر. */
  if p_status = 'draft' then
    if not (public.can_publish(a.faculty)
            or (a.status = 'rejected' and a.owner_id = auth.uid())) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
  elsif p_status in ('published','archived') then
    if not public.can_publish(a.faculty) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
  elsif p_status = 'rejected' then
    if not public.can_review_content(a.faculty) then
      raise exception 'review_forbidden' using errcode = '42501';
    end if;
  elsif p_status = 'pending' then
    if not (a.owner_id = auth.uid() or public.can_create_content(a.faculty) or public.is_super()) then
      raise exception 'submit_forbidden' using errcode = '42501';
    end if;
  end if;

  update public.activities
     set status = p_status,
         review_note = case when p_status in ('rejected') then nullif(trim(coalesce(p_note,'')),'') else review_note end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id
  returning * into a;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $$;

revoke all on function public.activity_status(bigint, text, text) from public, anon;
grant execute on function public.activity_status(bigint, text, text) to authenticated;

/* ٣١ ديسمبر: صاحب النشاط بيقرا صفوفه هو — مسودته ومرفوضه. ده مش توسيع لصلاحية
   مشرف: الشرط مربوط بـowner_id = auth.uid()، ومش بيوصل لأي صف مش بتاعه. */
drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities for select using (
  (((status = 'published'::text) and deleted_at is null and public.switch_on('activities'::text)
    and (is_shared or (faculty = public.my_faculty())))
   or public.is_faculty_admin(faculty)
   or public.is_super()
   or owner_id = auth.uid())
);

commit;
