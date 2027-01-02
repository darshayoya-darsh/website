/* بند ٣: النشاط في حالة «مستني موافقة» كان مالوش زرار أرشفة، والـtrigger نفسه كان
   رافض الانتقال pending → archived (المسموح: published/rejected/draft بس).
   ضفنا 'archived' للقايمة، والواجهة بقت بتعرض الزرار للحالة دي زي باقي الحالات. */
CREATE OR REPLACE FUNCTION public.content_lifecycle_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare allowed text[]; who uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.status is null then new.status := 'draft'; end if;
    -- 'draft' أو 'pending' بس عند الإنشاء (الطالب بيرفع خريج للاعتماد على طول).
    if new.status = 'published' and not public.is_super() then
      raise exception 'content_starts_draft' using errcode = '42501';
    end if;
    new.submitted_at := case when new.status = 'pending' then now() else null end;
    new.submitted_by := case when new.status = 'pending' then who else null end;
    new.reviewed_at := null; new.published_at := null;
    return new;
  end if;

  /* استرجاع صف محذوف ناعم مش انتقال حالة: بيدخل من الأول draft أو pending بس. */
  if old.deleted_at is not null and new.deleted_at is null then
    if new.status not in ('draft','pending') and not public.is_super() then
      raise exception 'restore_needs_review' using errcode = '42501';
    end if;
    new.submitted_at := case when new.status = 'pending' then now() else null end;
    new.submitted_by := case when new.status = 'pending' then who else null end;
    return new;
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'draft'     then array['pending','published','rejected','archived']
      when 'pending'   then array['published','rejected','draft','archived']
      when 'rejected'  then array['draft','archived']
      when 'published' then array['archived','draft','pending']
      when 'archived'  then array['draft']
      else array[]::text[] end;

    -- المراجعة مطفية؟ النشر المباشر من المسودة مسموح لأصحاب can_publish بس.
    if old.status = 'draft' and new.status = 'published'
       and public.switch_on('review') then
      raise exception 'review_required' using errcode = '42501';
    end if;
    if old.status = 'draft' and new.status = 'published'
       and not (public.can_publish(new.faculty) or (tg_table_name = 'activities' and public.can_family(new.faculty, new.committee, 'publish'))) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
    if not (new.status = any(allowed)) then
      raise exception 'bad_transition:%->%', old.status, new.status using errcode = '22000';
    end if;

    if new.status = 'pending' then
      if not (who = new.owner_id
              or (to_jsonb(new)->>'profile_id')::uuid = who
              or public.is_super()
              or public.can_create_content(new.faculty)
              or (tg_table_name = 'activities' and public.can_family(new.faculty, new.committee, 'submit'))) then
        raise exception 'submit_forbidden' using errcode = '42501';
      end if;
      new.submitted_at := now(); new.submitted_by := who;
    elsif new.status in ('published','rejected') then
      if not (public.can_review_content(new.faculty) or (tg_table_name = 'activities' and public.can_family(new.faculty, new.committee, 'review'))) then
        raise exception 'review_forbidden' using errcode = '42501';
      end if;
      new.reviewed_at := now(); new.reviewed_by := who;
      if new.status = 'published' then
        new.published_at := now(); new.published_by := who;
      end if;
    elsif new.status = 'archived' then
      if not (public.can_publish(new.faculty) or (tg_table_name = 'activities' and public.can_family(new.faculty, new.committee, 'delete'))) then
        raise exception 'archive_forbidden' using errcode = '42501';
      end if;
      new.archived_at := now(); new.archived_by := who;
    elsif new.status = 'draft' and old.status in ('published','archived') then
      /* سحب محتوى منشور أو مؤرشف من العرض = صلاحية نشر، مش صلاحية كتابة. */
      if not public.can_publish(new.faculty) then
        raise exception 'unpublish_forbidden' using errcode = '42501';
      end if;
      new.published_at := null; new.published_by := null;
    end if;
  end if;

  -- التعديل على محتوى منشور مسموح لصاحب صلاحية النشر بس؛ غيره بيترفض.
  -- (jsonb عشان الحارس يشتغل على أي جدول محتوى، مش على جدول الأنشطة بس.)
  /* تعديل عنوان أو ملخص محتوى منشور من غير صلاحية نشر = رفض صريح، مش تحويل صامت لمسودة. */
  if tg_op = 'UPDATE' and new.status = old.status and new.status = 'published'
     and ((to_jsonb(new)->>'title_en') is distinct from (to_jsonb(old)->>'title_en')
       or (to_jsonb(new)->>'summary_en') is distinct from (to_jsonb(old)->>'summary_en')) then
    if not (public.can_publish(new.faculty)
            or (tg_table_name = 'activities' and public.can_family(new.faculty, new.committee, 'edit'))) then
      raise exception 'edit_published_forbidden' using errcode = '42501';
    end if;
  end if;
  return new;
end $function$

