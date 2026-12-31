-- تراجع عن 2026-12-31-activity-owner-back-to-draft.sql
-- بيرجّع تعريف activity_status القديم وسياسة القراءة القديمة زي ما كانوا.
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
  if p_status in ('published','archived','draft') then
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

drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities for select using (
  (((status = 'published'::text) and deleted_at is null and public.switch_on('activities'::text)
    and (is_shared or (faculty = public.my_faculty())))
   or public.is_faculty_admin(faculty)
   or public.is_super())
);

commit;
