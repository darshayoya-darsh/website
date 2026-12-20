-- بند ٧: حذف ناعم + سلة محذوفات واسترجاع.
-- بنضيف deleted_at/deleted_by للأنواع اللي بتتحذف نهائي، وبندالة واحدة للسلة (حذف/استرجاع/عرض).
-- الصلاحيات زي الحذف الحالي بالحرف: is_super للمحتوى، وcan_manage_full_cat للملفات. مفيش صلاحية جديدة.
begin;

alter table public.news          add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;
alter table public.opportunities add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;
alter table public.scholarships  add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;
alter table public.experiences   add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;
alter table public.suggestions   add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;
alter table public.files         add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid;

create or replace function public.admin_trash(p_op text, p_kind text, p_id text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_n int; f public.files; j jsonb;
begin
  if p_kind is null or p_kind not in ('news','opportunity','scholarship','experience','suggestion','file') then raise exception 'bad_kind'; end if;

  -- الملفات: بصلاحيات النطاق زي الحذف الحالي
  if p_kind = 'file' then
    if p_id is not null then
      select * into f from public.files where id = p_id::bigint;
      if not found then raise exception 'not_found'; end if;
      if not public.can_manage_full_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if;
    end if;
  else
    if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  end if;

  if p_op = 'trash' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then update public.news set deleted_at = now(), deleted_by = auth.uid(), status = 'hidden' where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = now(), deleted_by = auth.uid() where id = p_id and deleted_at is null;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'suggestion' then update public.suggestions set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    else update public.files set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    end if;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true, 'op', 'trash', 'kind', p_kind, 'id', p_id);
  elsif p_op = 'restore' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then update public.news set deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = null, deleted_by = null where id = p_id;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'suggestion' then update public.suggestions set deleted_at = null, deleted_by = null where id = p_id::bigint;
    else update public.files set deleted_at = null, deleted_by = null where id = p_id::bigint;
    end if;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true, 'op', 'restore', 'kind', p_kind, 'id', p_id);
  elsif p_op = 'list' then
    if p_kind = 'news' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.news where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'opportunity' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.opportunities where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'scholarship' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id, ar as label, deleted_at from public.scholarships where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'experience' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.experiences where deleted_at is not null order by deleted_at desc limit 200) x;
    elsif p_kind = 'suggestion' then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.suggestions where deleted_at is not null order by deleted_at desc limit 200) x;
    else
      select coalesce(jsonb_agg(x), '[]'::jsonb) into j from (select id::text, title as label, deleted_at from public.files where deleted_at is not null order by deleted_at desc limit 200) x;
    end if;
    return j;
  else
    raise exception 'bad_op';
  end if;
end $$;
revoke all on function public.admin_trash(text, text, text) from public, anon;
grant execute on function public.admin_trash(text, text, text) to authenticated;

commit;
