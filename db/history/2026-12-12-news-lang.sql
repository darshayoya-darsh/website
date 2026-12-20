-- 2026-12-12: خبر من اللوحة لازم يتحدد لغته (صف لكل لغة). الدالة بتقبل lang وافتراضيه ar.
-- بند ١ (طبقة API واحدة) — المرحلة ١: المحتوى (أخبار / فرص / نصوص الموقع).
-- كل كتابة محتوى من اللوحة بتعدي من هنا: الدالة بتتحقق من الصلاحية جوه القاعدة قبل أي كتابة،
-- والـRLS تفضل شغالة كخط تاني. مفيش أي تغيير في مين يقدر يعمل إيه: نفس شرط is_super() الموجود.
begin;

create or replace function public.admin_content(p_op text, p_payload jsonb)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_id bigint;
  v_n integer;
  v_key text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if p_op is null then raise exception 'op_required'; end if;

  if p_op = 'news.save' then
    if (p_payload->>'id') is null or (p_payload->>'id') = '' then
      insert into public.news(chip, title, body, points, image_key, image_alt, source_label, source_href, news_date, status, lang)
      values (p_payload->>'chip', p_payload->>'title', p_payload->>'body',
              coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_payload->'points','[]'::jsonb)) x), '{}'),
              nullif(p_payload->>'image_key',''), nullif(p_payload->>'image_alt',''),
              nullif(p_payload->>'source_label',''), nullif(p_payload->>'source_href',''),
              coalesce((p_payload->>'news_date')::date, current_date),
              coalesce(nullif(p_payload->>'status',''), 'live'),
              coalesce(nullif(p_payload->>'lang',''), 'ar'))
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.news set
        chip = coalesce(nullif(p_payload->>'chip',''), chip),
        title = coalesce(nullif(p_payload->>'title',''), title),
        body = coalesce(nullif(p_payload->>'body',''), body),
        points = case when p_payload ? 'points' then coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'points') x), '{}') else points end,
        image_key = case when p_payload ? 'image_key' then nullif(p_payload->>'image_key','') else image_key end,
        image_alt = case when p_payload ? 'image_alt' then nullif(p_payload->>'image_alt','') else image_alt end,
        source_label = case when p_payload ? 'source_label' then nullif(p_payload->>'source_label','') else source_label end,
        source_href = case when p_payload ? 'source_href' then nullif(p_payload->>'source_href','') else source_href end,
        news_date = coalesce(nullif(p_payload->>'news_date','')::date, news_date),
        status = coalesce(nullif(p_payload->>'status',''), status),
        lang = coalesce(nullif(p_payload->>'lang',''), lang)
      where id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'news.delete' then
    v_id := (p_payload->>'id')::bigint;
    delete from public.news where id = v_id;
    return jsonb_build_object('deleted', v_id);

  elsif p_op = 'opp.save' then
    if (p_payload->>'id') is null or (p_payload->>'id') = '' then
      insert into public.opportunities(section, title, org, kind, description, specialties, audience, conditions, opens_at, closes_at, apply_url, source_url, last_verified, status)
      values (p_payload->>'section', p_payload->>'title', p_payload->>'org', nullif(p_payload->>'kind',''),
              p_payload->>'description',
              coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_payload->'specialties','[]'::jsonb)) x), '{}'),
              nullif(p_payload->>'audience',''), nullif(p_payload->>'conditions',''),
              nullif(p_payload->>'opens_at','')::date, nullif(p_payload->>'closes_at','')::date,
              nullif(p_payload->>'apply_url',''), p_payload->>'source_url',
              coalesce(nullif(p_payload->>'last_verified','')::date, current_date),
              coalesce(nullif(p_payload->>'status',''), 'published'))
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.opportunities set
        section = coalesce(nullif(p_payload->>'section',''), section),
        title = coalesce(nullif(p_payload->>'title',''), title),
        org = coalesce(nullif(p_payload->>'org',''), org),
        kind = case when p_payload ? 'kind' then nullif(p_payload->>'kind','') else kind end,
        description = coalesce(nullif(p_payload->>'description',''), description),
        specialties = case when p_payload ? 'specialties' then coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'specialties') x), '{}') else specialties end,
        audience = case when p_payload ? 'audience' then nullif(p_payload->>'audience','') else audience end,
        conditions = case when p_payload ? 'conditions' then nullif(p_payload->>'conditions','') else conditions end,
        opens_at = case when p_payload ? 'opens_at' then nullif(p_payload->>'opens_at','')::date else opens_at end,
        closes_at = case when p_payload ? 'closes_at' then nullif(p_payload->>'closes_at','')::date else closes_at end,
        apply_url = case when p_payload ? 'apply_url' then nullif(p_payload->>'apply_url','') else apply_url end,
        source_url = coalesce(nullif(p_payload->>'source_url',''), source_url),
        last_verified = coalesce(nullif(p_payload->>'last_verified','')::date, last_verified),
        status = coalesce(nullif(p_payload->>'status',''), status)
      where id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'opp.delete' then
    v_id := (p_payload->>'id')::bigint;
    delete from public.opportunities where id = v_id;
    return jsonb_build_object('deleted', v_id);

  elsif p_op = 'content.save' then
    v_key := p_payload->>'key';
    if v_key is null then raise exception 'key_required'; end if;
    insert into public.site_content_draft(key, value) values (v_key, coalesce(p_payload->>'value',''))
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
    return jsonb_build_object('key', v_key);

  elsif p_op = 'content.discard' then
    v_key := p_payload->>'key';
    delete from public.site_content_draft where key = v_key;
    return jsonb_build_object('discarded', v_key);

  elsif p_op = 'content.publish' then
    v_n := public.content_publish();
    return jsonb_build_object('published', v_n);
  end if;

  raise exception 'unknown_op:%', p_op;
end $$;

revoke all on function public.admin_content(text, jsonb) from anon, public;
grant execute on function public.admin_content(text, jsonb) to authenticated;

commit;
