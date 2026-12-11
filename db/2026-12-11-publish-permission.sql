-- بند ٦: فصل «مين يعدّل» عن «مين ينشر».
-- القاعدة: محدش يفقد أي حق. كل المشرفين الموجودين دلوقتي بياخدوا can_publish = true،
-- والافتراضي للحاجات الجديدة بقى false (الفصل للأمام بس) — زي قرار مصطفى بالحرف.
begin;

alter table public.admin_grants add column if not exists can_publish boolean not null default true;

-- الموجودين كلهم true (لو العمود لسه اتضاف، الافتراضي بيغطيهم)، والجديد false.
alter table public.admin_grants alter column can_publish set default false;

create or replace function public.can_publish(p_faculty text, p_category text default null, p_track text default null, p_year smallint default null)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_publish, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;
revoke all on function public.can_publish(text, text, text, smallint) from public, anon;
grant execute on function public.can_publish(text, text, text, smallint) to authenticated;

-- تغيير حالة الملف (نشر/إخفاء) بقى محتاج can_publish، وتعديل البيانات زي ما هو (can_manage_cat).
create or replace function public.admin_file(p_op text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; f public.files; v_n int; v_status text := p_payload->>'status';
begin
  if v_id is null then raise exception 'id_required'; end if;
  select * into f from public.files where id = v_id;
  if not found then raise exception 'not_found'; end if;
  if p_op = 'patch' then
    if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    if v_status is not null and v_status is distinct from f.status
       and not public.can_publish(f.faculty, f.category, f.department, f.year) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
    update public.files set
      title      = case when p_payload ? 'title'      then p_payload->>'title' else title end,
      sort_order = case when p_payload ? 'sort_order' then (p_payload->>'sort_order')::int else sort_order end,
      status     = case when p_payload ? 'status'     then p_payload->>'status' else status end
    where id = v_id;
  elsif p_op = 'delete' then
    if not public.can_manage_full_cat(f.faculty, f.category, f.department, f.year) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    delete from public.files where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $$;
revoke all on function public.admin_file(text, jsonb) from public, anon;
grant execute on function public.admin_file(text, jsonb) to authenticated;

commit;
