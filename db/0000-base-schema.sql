-- AZU Science base schema, generated 2026-12-20T11:07Z from the live project (schema only, no data)
begin;
--
-- PostgreSQL database dump
--

\restrict sUA0aA188WkR5il6pzr7F7QaldXFcAofYDGBNWsNbh9NmoMqgcGltCU3ApruiNW

-- Dumped from database version 17.12
-- Dumped by pg_dump version 18.7 (Ubuntu 18.7-1.pgdg26.04+5)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: about_comment_add(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comment_add(p_body text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); b text := btrim(coalesce(p_body, '')); c public.about_comments;
begin
  if u is null then raise exception 'لازم تسجيل الدخول عشان تعلّق.' using errcode = '42501'; end if;
  if not public.about_comments_on() then raise exception 'التعليقات مقفولة دلوقتي.' using errcode = '22023'; end if;
  if char_length(b) < 2 then raise exception 'اكتب تعليق أطول شوية.' using errcode = '22023'; end if;
  if char_length(b) > 800 then raise exception 'التعليق أطول من المسموح (800 حرف).' using errcode = '22023'; end if;
  if exists (select 1 from public.about_comments where user_id = u and created_at > now() - interval '30 seconds') then
    raise exception 'استنى شوية قبل ما تعلّق تاني.' using errcode = '22023';
  end if;
  insert into public.about_comments (user_id, body) values (u, b) returning * into c;
  return jsonb_build_object('ok', true, 'id', c.id, 'body', c.body, 'created_at', c.created_at);
end $$;


--
-- Name: about_comment_delete(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comment_delete(p_id bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.about_comments;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select * into c from public.about_comments where id = p_id and status <> 'deleted';
  if c.id is null then raise exception 'التعليق مش موجود.' using errcode = '22023'; end if;
  update public.about_comments set status = 'deleted', moderated_by = u, moderated_at = now() where id = p_id;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'about_comment.delete', 'about_comment:' || p_id,
          jsonb_build_object('comment_id', p_id, 'body', left(c.body, 200)));
  return jsonb_build_object('ok', true);
end $$;


--
-- Name: about_comment_hide(bigint, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comment_hide(p_id bigint, p_hide boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.about_comments;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select * into c from public.about_comments where id = p_id and status <> 'deleted';
  if c.id is null then raise exception 'التعليق مش موجود.' using errcode = '22023'; end if;
  update public.about_comments set status = case when p_hide then 'hidden' else 'live' end, moderated_by = u, moderated_at = now() where id = p_id;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), case when p_hide then 'about_comment.hide' else 'about_comment.show' end,
          'about_comment:' || p_id, jsonb_build_object('comment_id', p_id));
  return jsonb_build_object('ok', true, 'status', case when p_hide then 'hidden' else 'live' end);
end $$;


--
-- Name: about_comment_report(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comment_report(p_id bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.about_comments;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select * into c from public.about_comments where id = p_id and status = 'live';
  if c.id is null then raise exception 'التعليق مش موجود.' using errcode = '22023'; end if;
  if c.user_id = u then raise exception 'ده تعليقك انت، مش محتاج تبلّغ عنه.' using errcode = '22023'; end if;
  insert into public.about_comment_reports (comment_id, user_id) values (p_id, u) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;


--
-- Name: about_comments_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comments_admin() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare items jsonb;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(x order by x_created desc), '[]'::jsonb) into items from (
    select c.created_at as x_created, jsonb_build_object(
      'id', c.id,
      'name', coalesce(nullif(btrim(coalesce(p.full_name, '')), ''), 'طالب'),
      'body', c.body,
      'created_at', c.created_at,
      'status', c.status,
      'reports', (select count(*) from public.about_comment_reports r where r.comment_id = c.id)
    ) as x
    from public.about_comments c left join public.profiles p on p.id = c.user_id
    where c.status <> 'deleted'
    order by c.created_at desc
    limit 200
  ) s;
  return jsonb_build_object('on', public.about_comments_on(), 'items', items);
end $$;


--
-- Name: about_comments_list(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comments_list() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); items jsonb;
begin
  if not public.about_comments_on() then return jsonb_build_object('on', false, 'items', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(x order by x_created desc), '[]'::jsonb) into items from (
    select c.id, c.created_at as x_created,
           jsonb_build_object(
             'id', c.id,
             'name', coalesce(nullif(btrim(coalesce(p.full_name, '')), ''), 'طالب'),
             'body', c.body,
             'created_at', c.created_at,
             'mine', (c.user_id = u),
             'reported', exists (select 1 from public.about_comment_reports r where r.comment_id = c.id and r.user_id = u)
           ) as x
    from public.about_comments c left join public.profiles p on p.id = c.user_id
    where c.status = 'live'
    order by c.created_at desc
    limit 100
  ) s;
  return jsonb_build_object('on', true, 'items', items);
end $$;


--
-- Name: about_comments_on(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comments_on() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce((select enabled from public.site_switches where key = 'aboutcomments'), true);
$$;


--
-- Name: about_comments_switch(boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_comments_switch(p_on boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid();
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  insert into public.site_switches (key, enabled, updated_at, updated_by) values ('aboutcomments', coalesce(p_on, true), now(), u)
  on conflict (key) do update set enabled = excluded.enabled, updated_at = now(), updated_by = u;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'about_comment.switch', 'aboutcomments', jsonb_build_object('enabled', coalesce(p_on, true)));
  return jsonb_build_object('ok', true, 'enabled', coalesce(p_on, true));
end $$;


--
-- Name: about_heart_counts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_heart_counts() RETURNS TABLE(n integer, mine boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select (select count(*)::int from public.about_hearts),
         coalesce(exists(select 1 from public.about_hearts where user_id = auth.uid()), false)
$$;


--
-- Name: about_heart_toggle(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.about_heart_toggle() RETURNS TABLE(n integer, mine boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); had boolean;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تتفاعل.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('about:' || u::text, 0));
  delete from public.about_hearts where user_id = u returning true into had;
  if had is null then insert into public.about_hearts(user_id) values (u) on conflict do nothing; end if;
  return query select (select count(*)::int from public.about_hearts), (had is null);
end $$;


--
-- Name: acad_audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.acad_audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'academic.' || lower(tg_op), 'course ' || (r->>'id'),
          jsonb_build_object('faculty', r->'faculty', 'dept', r->'dept', 'year', r->'year', 'track', r->'track', 'code', r->'code'));
  return coalesce(new, old);
end $$;


--
-- Name: acad_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.acad_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: activity_join_cancel(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_join_cancel(p_id bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.activity_join_requests;
begin
  select * into r from public.activity_join_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if r.profile_id <> auth.uid() then raise exception 'forbidden' using errcode='42501'; end if;
  if r.status not in ('pending','waitlisted') then
    raise exception 'cannot_cancel_after_decision' using errcode='22000';
  end if;
  update public.activity_join_requests set status = 'canceled', decided_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'canceled');
end $$;


--
-- Name: activity_join_decide(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_join_decide(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.activity_join_requests; a public.activities; v_live int;
begin
  if p_status not in ('approved','rejected','waitlisted') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  select * into r from public.activity_join_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  /* BUG-016: طلب اتحط في قائمة الانتظار كان بيتقفل للأبد — مينفعش يتقبل لو فضى مكان.
     بقى مسموح نقرر على pending أو waitlisted. */
  if r.status not in ('pending','waitlisted') then
    raise exception 'already_decided' using errcode='22000';
  end if;
  select * into a from public.activities where id = r.activity_id;
  if not (public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status = 'approved' and a.seats is not null then
    perform 1 from public.activities where id = a.id for update;
    select count(*) into v_live from public.activity_join_requests
     where activity_id = a.id and status = 'approved' and id <> r.id;
    if v_live >= a.seats then raise exception 'activity_full' using errcode='22000'; end if;
  end if;
  update public.activity_join_requests
     set status = p_status, decided_by = auth.uid(), decided_at = now(),
         decision_note = nullif(trim(coalesce(p_note,'')),'')
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $$;


--
-- Name: activity_join_list(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_join_list(p_activity_id bigint) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
    from (
      select r.id, r.profile_id, r.status, r.note, r.created_at,
             pr.full_name, pr.email, pr.faculty, pr.year
        from public.activity_join_requests r
        join public.activities a on a.id = r.activity_id
        left join public.profiles pr on pr.id = r.profile_id
       where r.activity_id = p_activity_id
         and (public.is_faculty_admin(a.faculty) or public.is_super())
    ) x
$$;


--
-- Name: activity_join_request(bigint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_join_request(p_activity_id bigint, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.activities; v_me public.profiles; v_live int; v_today int; v_id bigint;
begin
  select * into a from public.activities where id = p_activity_id;
  if not found or a.deleted_at is not null then raise exception 'not_found' using errcode='P0002'; end if;
  if a.status <> 'published' then raise exception 'activity_not_open' using errcode='22000'; end if;
  if a.join_mode <> 'request' then raise exception 'activity_no_requests' using errcode='22000'; end if;
  if a.starts_at is not null and a.starts_at < now() then raise exception 'activity_started' using errcode='22000'; end if;

  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  -- حد بسيط ضد الإغراق: ٣ طلبات في اليوم.
  select count(*) into v_today from public.activity_join_requests
   where profile_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 3 then raise exception 'too_many_requests' using errcode='22000'; end if;

  if a.seats is not null then
    /* قفل صف النشاط: طلبان في نفس اللحظة مبيعدّيوش السعة سوا. */
    perform 1 from public.activities where id = a.id for update;
    select count(*) into v_live from public.activity_join_requests
     where activity_id = a.id and status in ('approved','pending');
    if v_live >= a.seats then raise exception 'activity_full' using errcode='22000'; end if;
  end if;

  insert into public.activity_join_requests (activity_id, profile_id, note)
  values (a.id, auth.uid(), nullif(trim(coalesce(p_note,'')),''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending');
exception when unique_violation then
  raise exception 'already_requested' using errcode = '23505';
end $$;


--
-- Name: activity_reorder(text, text, bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_reorder(p_faculty text, p_committee text, p_ids bigint[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare i int := 0; v_id bigint;
begin
  if not (public.is_faculty_admin(p_faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  foreach v_id in array p_ids loop
    update public.activities set sort_order = i, updated_at = now()
     where id = v_id and faculty = p_faculty and committee = p_committee;
    i := i + 1;
  end loop;
  return jsonb_build_object('ok', true, 'count', i);
end $$;


--
-- Name: activity_save(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_save(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; a public.activities;
begin
  if v_id is null then
    if p_payload->>'faculty' is null
       or not public.can_create_content(p_payload->>'faculty') then
      raise exception 'create_forbidden' using errcode = '42501';
    end if;
    if nullif(p_payload->>'owner_id','') is not null
       and not public.can_own_content(p_payload->>'faculty', (p_payload->>'owner_id')::uuid) then
      raise exception 'owner_not_allowed' using errcode = '42501';
    end if;
    insert into public.activities (
      faculty, committee, title_en, title_ar, summary_en, summary_ar, body_en, body_ar,
      starts_at, ends_at, all_day, place, is_online, meeting_url, cover_path, seats,
      join_mode, join_url, contact_name, contact_email, owner_id, sort_order, is_shared)
    values (
      p_payload->>'faculty', p_payload->>'committee', p_payload->>'title_en',
      nullif(p_payload->>'title_ar',''), nullif(p_payload->>'summary_en',''),
      nullif(p_payload->>'summary_ar',''), nullif(p_payload->>'body_en',''),
      nullif(p_payload->>'body_ar',''),
      nullif(p_payload->>'starts_at','')::timestamptz, nullif(p_payload->>'ends_at','')::timestamptz,
      coalesce((p_payload->>'all_day')::boolean, false), nullif(p_payload->>'place',''),
      coalesce((p_payload->>'is_online')::boolean, false), nullif(p_payload->>'meeting_url',''),
      nullif(p_payload->>'cover_path',''), nullif(p_payload->>'seats','')::smallint,
      coalesce(nullif(p_payload->>'join_mode',''),'none'), nullif(p_payload->>'join_url',''),
      nullif(p_payload->>'contact_name',''), nullif(p_payload->>'contact_email',''),
      case when nullif(p_payload->>'owner_id','') is null then auth.uid()
           when public.can_own_content(p_payload->>'faculty', (p_payload->>'owner_id')::uuid)
             then (p_payload->>'owner_id')::uuid
           else null end,
      coalesce(nullif(p_payload->>'sort_order','')::int, 0),
      coalesce((p_payload->>'is_shared')::boolean, false))
    returning * into a;
    return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
  end if;

  select * into a from public.activities where id = v_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (public.can_create_content(a.faculty) or a.owner_id = auth.uid() or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if a.status = 'published' and not public.can_publish(a.faculty) then
    raise exception 'edit_published_forbidden' using errcode = '42501';
  end if;

  update public.activities set
    committee     = coalesce(nullif(p_payload->>'committee',''), committee),
    title_en      = coalesce(nullif(p_payload->>'title_en',''), title_en),
    title_ar      = case when p_payload ? 'title_ar' then nullif(p_payload->>'title_ar','') else title_ar end,
    summary_en    = case when p_payload ? 'summary_en' then nullif(p_payload->>'summary_en','') else summary_en end,
    summary_ar    = case when p_payload ? 'summary_ar' then nullif(p_payload->>'summary_ar','') else summary_ar end,
    body_en       = case when p_payload ? 'body_en' then nullif(p_payload->>'body_en','') else body_en end,
    body_ar       = case when p_payload ? 'body_ar' then nullif(p_payload->>'body_ar','') else body_ar end,
    starts_at     = case when p_payload ? 'starts_at' then nullif(p_payload->>'starts_at','')::timestamptz else starts_at end,
    ends_at       = case when p_payload ? 'ends_at' then nullif(p_payload->>'ends_at','')::timestamptz else ends_at end,
    place         = case when p_payload ? 'place' then nullif(p_payload->>'place','') else place end,
    all_day       = coalesce((p_payload->>'all_day')::boolean, all_day),
    is_online     = coalesce((p_payload->>'is_online')::boolean, is_online),
    meeting_url   = case when p_payload ? 'meeting_url' then nullif(p_payload->>'meeting_url','') else meeting_url end,
    cover_path    = case when p_payload ? 'cover_path' then nullif(p_payload->>'cover_path','') else cover_path end,
    seats         = case when p_payload ? 'seats' then nullif(p_payload->>'seats','')::smallint else seats end,
    join_mode     = coalesce(nullif(p_payload->>'join_mode',''), join_mode),
    join_url      = case when p_payload ? 'join_url' then nullif(p_payload->>'join_url','') else join_url end,
    contact_name  = case when p_payload ? 'contact_name' then nullif(p_payload->>'contact_name','') else contact_name end,
    contact_email = case when p_payload ? 'contact_email' then nullif(p_payload->>'contact_email','') else contact_email end,
    owner_id      = case when nullif(p_payload->>'owner_id','') is null then owner_id
                         when public.can_own_content(a.faculty, (p_payload->>'owner_id')::uuid)
                           then (p_payload->>'owner_id')::uuid
                         else owner_id end,
    sort_order    = coalesce(nullif(p_payload->>'sort_order','')::int, sort_order),
    is_shared     = coalesce((p_payload->>'is_shared')::boolean, is_shared),
    updated_at    = now(), updated_by = auth.uid()
  where id = v_id
  returning * into a;

  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $$;


--
-- Name: activity_status(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activity_status(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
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


--
-- Name: admin_audit_ip(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_audit_ip() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v text := public.audit_ip();
begin
  if v is not null then
    new.detail := coalesce(new.detail, '{}'::jsonb) || jsonb_build_object('ip', v);
  end if;
  return new;
end $$;


--
-- Name: admin_audit_service(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_audit_service() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if new.actor is null and new.actor_email is null then
    new.actor_email := 'service';
  end if;
  return new;
end $$;


--
-- Name: admin_content(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_content(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id bigint;
  v_n integer;
  v_key text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not ((p_op like 'news.%' and public.has_tab('news')) or (p_op like 'opp.%' and public.has_tab('opps')) or (p_op like 'content.%' and public.has_tab('content'))) then raise exception 'forbidden' using errcode = '42501'; end if;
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


--
-- Name: admin_exp(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_exp(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_status text := p_payload->>'status'; v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('exp') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then raise exception 'id_required'; end if;
  if p_op = 'status' then
    if v_status is null or v_status not in ('pending','published','rejected') then raise exception 'bad_status'; end if;
    update public.experiences set status = v_status, reviewed_at = now() where id = v_id;
  elsif p_op = 'delete' then
    delete from public.experiences where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $$;


--
-- Name: admin_file(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_file(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; f public.files; v_n int; v_status text := p_payload->>'status';
begin
  if not public.has_any_tab(array['files','upload','batch']) then raise exception 'forbidden' using errcode = '42501'; end if;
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


--
-- Name: admin_file_move(bigint, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_file_move(p_id bigint, p_faculty text, p_department text, p_year smallint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ declare f public.files; begin
  if not public.has_any_tab(array['files','upload','batch']) then raise exception 'forbidden' using errcode='42501'; end if;
  select * into f from public.files where id = p_id; if not found then raise exception 'not_found'; end if;
  if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.can_manage_cat(p_faculty, f.category, p_department, p_year) then raise exception 'target_forbidden' using errcode='42501'; end if;
  update public.files set faculty = p_faculty, department = p_department, year = p_year where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id); end $$;


--
-- Name: admin_grants_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_grants_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_actor uuid := auth.uid();
  v_me    text := public.my_email();
  v_row   public.admin_grants;
begin
  if v_actor is null then return coalesce(new, old); end if;
  v_row := case when tg_op = 'DELETE' then old else new end;
  if v_me is not null and lower(v_row.email) = lower(v_me) then
    raise exception 'not allowed to change your own grant' using errcode = '42501';
  end if;
  if tg_op in ('INSERT','UPDATE') then
    if not public.is_super() then
      if new.scope = 'faculty' then
        raise exception 'faculty level is super only' using errcode = '42501';
      elsif new.scope = 'track' then
        if not public.is_faculty_admin(new.faculty) then
          raise exception 'above your level' using errcode = '42501';
        end if;
      elsif new.scope = 'cohort' then
        if not (public.is_faculty_admin(new.faculty) or public.is_track_admin(new.faculty, new.category, new.track)) then
          raise exception 'above your level' using errcode = '42501';
        end if;
      else
        raise exception 'unknown scope: %', new.scope using errcode = '22023';
      end if;
    end if;
  end if;
  return coalesce(new, old);
end $$;


--
-- Name: admin_notif_feed(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_feed(p_limit integer DEFAULT 40) RETURNS TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone, is_read boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select i.notif_key, i.kind, i.tab, i.meta, i.created_at,
         exists (select 1 from public.admin_notif_reads r
                  where r.user_id = auth.uid() and r.notif_key = i.notif_key) as is_read
  from public.admin_notif_items() i
  order by i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 40), 100));
$$;


--
-- Name: admin_notif_is_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_is_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super()
      or exists (select 1 from public.admin_grants g where lower(g.email) = lower(public.my_email()));
$$;


--
-- Name: admin_notif_items(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_items() RETURNS TABLE(notif_key text, kind text, tab text, meta jsonb, created_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_super boolean := public.is_super();
  v_uid   uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  if not public.admin_notif_is_admin() then return; end if;

  return query
  -- طلبات تعيين/إزالة مشرفين: السوبر أدمن هو اللي بيقرر
  select 'grant:' || r.id::text, 'grant_request', 'approvals',
         jsonb_build_object(
           'action', r.action, 'target_email', r.target_email, 'scope', r.scope,
           'faculty', r.faculty, 'category', r.category, 'track', r.track, 'year', r.year,
           'perms', r.perms, 'requester', coalesce(pr.full_name, pr.email)),
         r.created_at
  from public.admin_requests r
  left join public.profiles pr on pr.id = r.requested_by
  where v_super and public.has_tab('approvals') and r.status = 'pending'

  union all
  -- نتيجة طلب قدّمه الأدمن نفسه (آخر ٣٠ يوم)
  select 'grantres:' || r.id::text, 'grant_result', 'approvals',
         jsonb_build_object(
           'status', r.status, 'action', r.action, 'target_email', r.target_email,
           'faculty', r.faculty, 'track', r.track, 'year', r.year),
         coalesce(r.decided_at, r.created_at)
  from public.admin_requests r
  where r.requested_by = v_uid
    and r.status in ('approved', 'rejected')
    and coalesce(r.decided_at, r.created_at) > now() - interval '30 days'

  union all
  -- طلبات تغيير البيانات الأكاديمية: السوبر أدمن أو مشرف الكلية صاحبة الطلب
  select 'change:' || c.id::text, 'change_request', 'changes',
         jsonb_build_object(
           'student', coalesce(p.full_name, p.email), 'email', p.email,
           'faculty', p.faculty, 'department', p.department, 'year', p.year, 'track', p.track,
           'req_faculty', c.req_faculty, 'req_department', c.req_department,
           'req_year', c.req_year, 'req_track', c.req_track, 'note', c.note),
         c.created_at
  from public.profile_change_requests c
  join public.profiles p on p.id = c.profile_id
  where c.status = 'pending'
    and ((v_super and public.has_tab('changes')) or public.is_faculty_admin(p.faculty))

  union all
  -- رسائل وبلاغات نموذج التواصل
  select 'inbox:' || m.id::text, 'inbox', 'msgs',
         jsonb_build_object('kind', m.kind, 'name', m.name, 'subject', m.subject, 'page', m.page),
         m.created_at
  from public.inbox_messages m
  where v_super and public.has_tab('msgs') and m.read_at is null

  union all
  -- مقترحات جديدة في صندوق المقترحات
  select 'sugg:' || s.id::text, 'suggestion', 'sugg',
         jsonb_build_object('ref', s.ref, 'title', s.title, 'category', s.category),
         s.created_at
  from public.suggestions s
  where v_super and public.has_tab('sugg') and s.status = 'received' and s.archived = false and s.deleted_at is null

  union all
  -- تعليقات عليها بلاغ (إشعار واحد لكل تعليق)
  select 'creport:' || ac.id::text, 'comment_report', 'overview',
         jsonb_build_object('body', left(ac.body, 160), 'reports', count(*)::int),
         max(rep.created_at)
  from public.about_comment_reports rep
  join public.about_comments ac on ac.id = rep.comment_id
  where v_super and public.has_tab('acad') and ac.status = 'live'
  group by ac.id, ac.body

  union all
  -- ردود المساعد اللي اتقيّمت سلبيًا ولسه محدش راجعها
  select 'feedback:' || f.id::text, 'feedback_down', 'feedback',
         jsonb_build_object('question', left(f.question, 160), 'comment', f.comment),
         f.created_at
  from public.agent_feedback f
  where v_super and public.has_tab('feedback') and f.rating = 'down' and f.handled_at is null;
end $$;


--
-- Name: admin_notif_mark_all_read(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_mark_all_read() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_uid uuid := auth.uid(); v_n int := 0;
begin
  if v_uid is null then raise exception 'forbidden'; end if;
  insert into public.admin_notif_reads(user_id, notif_key)
  select v_uid, i.notif_key from public.admin_notif_items() i
  on conflict (user_id, notif_key) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;


--
-- Name: admin_notif_mark_read(text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_mark_read(p_keys text[]) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_uid uuid := auth.uid(); v_n int := 0;
begin
  if v_uid is null then raise exception 'forbidden'; end if;
  if p_keys is null or array_length(p_keys, 1) is null then return 0; end if;
  insert into public.admin_notif_reads(user_id, notif_key)
  select v_uid, i.notif_key
  from public.admin_notif_items() i
  where i.notif_key = any(p_keys)
  on conflict (user_id, notif_key) do nothing;
  get diagnostics v_n = row_count;
  -- تنظيف: علامات قديمة لأدمن مش هيرجع لها
  delete from public.admin_notif_reads r
   where r.user_id = v_uid and r.read_at < now() - interval '90 days';
  return v_n;
end $$;


--
-- Name: admin_notif_state(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_notif_state() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_admin boolean := public.admin_notif_is_admin(); v_n int;
begin
  if auth.uid() is null then return jsonb_build_object('is_admin', false, 'unread', 0); end if;
  if not v_admin then return jsonb_build_object('is_admin', false, 'unread', 0); end if;
  select count(*)::int into v_n from public.admin_notif_feed(100) f where not f.is_read;
  return jsonb_build_object('is_admin', true, 'unread', coalesce(v_n, 0));
end $$;


--
-- Name: admin_overview(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_overview() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_super bool := public.is_super(); v_email text := public.my_email(); j jsonb;
begin
  if not v_super and not exists (select 1 from public.admin_grants g where g.email = v_email) then
    raise exception 'forbidden' using errcode='42501';
  end if;

  select jsonb_build_object(
    'files_scope', (
      select count(*) from public.files f
       where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))),
    'files_week', (
      select count(*) from public.files f
       where f.deleted_at is null and f.created_at > now() - interval '7 days'
         and (v_super or public.can_manage(f.faculty, f.department, f.year))),
    'team', case
      when v_super then (select count(*) from public.admin_grants)
      else (select count(*) from public.admin_grants g
             where g.scope <> 'faculty'
               and exists (select 1 from public.admin_grants me where me.email = v_email and me.faculty = g.faculty))
    end,
    'pending', (select count(*) from public.admin_requests r where r.status = 'pending'),
    'by_kind', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
        from (select f.kind as k, count(*) as n from public.files f
               where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))
               group by 1) t),
    'by_faculty', (
      select coalesce(jsonb_agg(jsonb_build_object('faculty', t.k, 'n', t.n) order by t.n desc, t.k), '[]'::jsonb)
        from (select f.faculty as k, count(*) as n from public.files f
               where f.deleted_at is null and (v_super or public.can_manage(f.faculty, f.department, f.year))
               group by 1) t)
  ) into j;
  return j;
end $$;


--
-- Name: admin_sch(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_sch(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.scholarships; v_new boolean := coalesce((p_payload->>'is_new')::boolean, false); v_n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('sch') then raise exception 'forbidden' using errcode = '42501'; end if;
  r := jsonb_populate_record(null::public.scholarships, p_payload - 'is_new');
  if p_op = 'save' then
    if v_new then
      if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
      insert into public.scholarships (id, sort, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, extra_label, extra_url, pub)
      values (r.id, coalesce(r.sort,0), r.name, r.ar, r.country, coalesce(r.cc,'{}'), coalesce(r.levels,'{}'), coalesce(r.fields,'{}'), coalesce(r.coverage,'{}'), coalesce(r.eligibility,'{}'), coalesce(r.conditions,'{}'), coalesce(r.deadline,''), r.status_note, r.url, r.extra_label, r.extra_url, coalesce(r.pub,'published'));
    else
      if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
      update public.scholarships s set
        sort        = case when p_payload ? 'sort'        then coalesce(r.sort, s.sort) else s.sort end,
        name        = case when p_payload ? 'name'        then r.name else s.name end,
        ar          = case when p_payload ? 'ar'          then r.ar else s.ar end,
        country     = case when p_payload ? 'country'     then r.country else s.country end,
        cc          = case when p_payload ? 'cc'          then coalesce(r.cc, '{}') else s.cc end,
        levels      = case when p_payload ? 'levels'      then coalesce(r.levels, '{}') else s.levels end,
        fields      = case when p_payload ? 'fields'      then coalesce(r.fields, '{}') else s.fields end,
        coverage    = case when p_payload ? 'coverage'    then coalesce(r.coverage, '{}') else s.coverage end,
        eligibility = case when p_payload ? 'eligibility' then coalesce(r.eligibility, '{}') else s.eligibility end,
        conditions  = case when p_payload ? 'conditions'  then coalesce(r.conditions, '{}') else s.conditions end,
        deadline    = case when p_payload ? 'deadline'    then coalesce(r.deadline, '') else s.deadline end,
        status_note = case when p_payload ? 'status_note' then r.status_note else s.status_note end,
        url         = case when p_payload ? 'url'         then r.url else s.url end,
        extra_label = case when p_payload ? 'extra_label' then r.extra_label else s.extra_label end,
        extra_url   = case when p_payload ? 'extra_url'   then r.extra_url else s.extra_url end,
        pub         = case when p_payload ? 'pub'         then coalesce(r.pub, 'published') else s.pub end,
        updated_at  = now()
      where s.id = r.id;
    end if;
  elsif p_op = 'delete' then
    if coalesce(r.id,'') = '' then raise exception 'id_required'; end if;
    delete from public.scholarships s where s.id = r.id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'op', p_op);
end $$;


--
-- Name: admin_sessions_cleanup(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_sessions_cleanup(p_hours integer DEFAULT 12) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth'
    AS $$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('logins') then raise exception 'forbidden' using errcode = '42501'; end if;
    with admins as (
        select r.user_id from public.root_admins r
        union
        select p.id from public.profiles p
          join public.admin_grants g on lower(g.email) = lower(p.email)
    ), gone as (
        delete from auth.sessions s
         using admins a
         where s.user_id = a.user_id
           and coalesce(s.refreshed_at, s.updated_at, s.created_at) < now() - make_interval(hours => p_hours)
        returning 1
    )
    select count(*) into n from gone;
    return n;
end $$;


--
-- Name: admin_sugg(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_sugg(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint := nullif(p_payload->>'id','')::bigint; v_n int; v_status text := p_payload->>'status';
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.has_tab('sugg') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then raise exception 'id_required'; end if;
  if p_op = 'status' then
    if v_status is null or v_status not in ('received','reviewing','working','done','closed') then raise exception 'bad_status'; end if;
    update public.suggestions set status = v_status, updated_at = now() where id = v_id;
  elsif p_op = 'notes' then
    update public.suggestions set admin_notes = nullif(trim(coalesce(p_payload->>'admin_notes','')), ''), updated_at = now() where id = v_id;
  elsif p_op = 'archive' then
    update public.suggestions set archived = coalesce((p_payload->>'archived')::boolean, true), updated_at = now() where id = v_id;
  elsif p_op = 'delete' then
    delete from public.suggestions where id = v_id;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'op', p_op);
end $$;


--
-- Name: admin_trash(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_trash(p_op text, p_kind text, p_id text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_n int; f public.files; j jsonb;
begin
  if not public.has_tab('trash') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('news','opportunity','scholarship','experience','suggestion','file') then raise exception 'bad_kind'; end if;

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
    if p_kind = 'news' then
      update public.news set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden'
       where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'file' then
      update public.files set deleted_prev_status = coalesce(deleted_prev_status, status), deleted_at = now(), deleted_by = auth.uid(), status = 'hidden'
       where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = now(), deleted_by = auth.uid() where id = p_id and deleted_at is null;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    else update public.suggestions set deleted_at = now(), deleted_by = auth.uid() where id = p_id::bigint and deleted_at is null;
    end if;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true, 'op', 'trash', 'kind', p_kind, 'id', p_id);
  elsif p_op = 'restore' then
    if p_id is null then raise exception 'id_required'; end if;
    if p_kind = 'news' then
      update public.news set status = coalesce(deleted_prev_status, 'live'), deleted_prev_status = null, deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'file' then
      update public.files set status = coalesce(deleted_prev_status, 'live'), deleted_prev_status = null, deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'opportunity' then update public.opportunities set deleted_at = null, deleted_by = null where id = p_id::bigint;
    elsif p_kind = 'scholarship' then update public.scholarships set deleted_at = null, deleted_by = null where id = p_id;
    elsif p_kind = 'experience' then update public.experiences set deleted_at = null, deleted_by = null where id = p_id::bigint;
    else update public.suggestions set deleted_at = null, deleted_by = null where id = p_id::bigint;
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


--
-- Name: admin_write(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_write(p_op text, p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id    bigint;
  v_n     integer;
  v_key   text;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not (
       (p_op like 'faq.%'    and public.has_tab('content'))
    or (p_op like 'switch.%' and public.has_tab('content'))
    or (p_op like 'prog.%'   and public.has_tab('content'))
    or (p_op like 'lab.%'    and public.has_tab('content'))
    or (p_op like 'res.%'    and public.has_tab('content'))
    or (p_op like 'dict.%'   and public.has_tab('content'))
    or (p_op like 'el.%'     and public.has_tab('content'))
    or (p_op like 'cat.%'    and public.has_tab('rescats'))
    or (p_op like 'doc.%'    and public.has_tab('adocs'))
  ) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_op is null then raise exception 'op_required'; end if;

  ---------------------------------------------------------------- FAQ
  if p_op = 'faq.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.site_faq (pos, q, a, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.q, v.a, coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.site_faq, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.site_faq t set
        pos        = coalesce(v.pos, t.pos),
        q          = coalesce(v.q, t.q),
        a          = coalesce(v.a, t.a),
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.site_faq, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'faq.delete' then
    delete from public.site_faq where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------------- switches (upsert by key)
  elsif p_op = 'switch.save' then
    update public.site_switches t set
      enabled    = coalesce(v.enabled, t.enabled),
      updated_at = now(),
      updated_by = auth.uid()
      from (select * from jsonb_populate_record(null::public.site_switches, p_payload)) v
     where t.key = p_payload->>'key';
    if found then return jsonb_build_object('key', p_payload->>'key'); end if;
    insert into public.site_switches (key, enabled, updated_at, updated_by)
    select v.key, coalesce(v.enabled, true), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.site_switches, p_payload)) v;
    return jsonb_build_object('key', p_payload->>'key');

  elsif p_op = 'prog.save' then
    update public.program_settings t set
      is_open         = case when jsonb_exists(p_payload, 'is_open')         then v.is_open         else t.is_open         end,
      hours           = case when jsonb_exists(p_payload, 'hours')           then v.hours           else t.hours           end,
      lang            = case when jsonb_exists(p_payload, 'lang')            then v.lang            else t.lang            end,
      duration        = case when jsonb_exists(p_payload, 'duration')        then v.duration        else t.duration        end,
      about           = case when jsonb_exists(p_payload, 'about')           then v.about           else t.about           end,
      highlight_title = case when jsonb_exists(p_payload, 'highlight_title') then v.highlight_title else t.highlight_title end,
      highlight_text  = case when jsonb_exists(p_payload, 'highlight_text')  then v.highlight_text  else t.highlight_text  end,
      why             = case when jsonb_exists(p_payload, 'why')             then v.why             else t.why             end,
      careers         = case when jsonb_exists(p_payload, 'careers')         then v.careers         else t.careers         end,
      gains           = case when jsonb_exists(p_payload, 'gains')           then v.gains           else t.gains           end,
      updated_at      = now(),
      updated_by      = auth.uid()
      from (select * from jsonb_populate_record(null::public.program_settings, p_payload)) v
     where t.program_id = p_payload->>'program_id';
    if found then return jsonb_build_object('program_id', p_payload->>'program_id'); end if;
    insert into public.program_settings
      (program_id, is_open, hours, lang, duration, about,
       highlight_title, highlight_text, why, careers, gains, updated_at, updated_by)
    select v.program_id, v.is_open, v.hours, v.lang, v.duration, v.about,
           v.highlight_title, v.highlight_text, v.why, v.careers, v.gains, now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.program_settings, p_payload)) v;
    return jsonb_build_object('program_id', p_payload->>'program_id');

  elsif p_op = 'lab.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.lab_sims
        (pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.section_id, coalesce(v.sub_id, ''), v.topic, v.kind,
             v.sim_id, v.label, v.url, v.source, coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.lab_sims, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.lab_sims t set
        pos        = coalesce(v.pos, t.pos),
        section_id = coalesce(v.section_id, t.section_id),
        sub_id     = coalesce(v.sub_id, t.sub_id),
        topic      = coalesce(v.topic, t.topic),
        kind       = coalesce(v.kind, t.kind),
        sim_id     = case when jsonb_exists(p_payload, 'sim_id') then v.sim_id else t.sim_id end,
        label      = coalesce(v.label, t.label),
        url        = case when jsonb_exists(p_payload, 'url')    then v.url    else t.url    end,
        source     = case when jsonb_exists(p_payload, 'source') then v.source else t.source end,
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.lab_sims, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'lab.delete' then
    delete from public.lab_sims where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------------- research resources
  elsif p_op = 'res.save' then
    if coalesce(p_payload->>'id', '') <> '' then
      v_key := p_payload->>'id';
      update public.research_resources t set
        pos        = coalesce(v.pos, t.pos),
        name       = coalesce(v.name, t.name),
        ar         = coalesce(v.ar, t.ar),
        url        = coalesce(v.url, t.url),
        kind       = coalesce(v.kind, t.kind),
        access     = coalesce(v.access, t.access),
        level      = coalesce(v.level, t.level),
        disc       = coalesce(v.disc, t.disc),
        about      = coalesce(v.about, t.about),
        uses       = coalesce(v.uses, t.uses),
        note       = case when jsonb_exists(p_payload, 'note') then v.note else t.note end,
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.research_resources, p_payload)) v
       where t.id = v_key;
      if found then return jsonb_build_object('id', v_key); end if;
    end if;
    insert into public.research_resources
      (id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status, updated_at, updated_by)
    select v.id, coalesce(v.pos, 0), v.name, v.ar, v.url, v.kind,
           coalesce(v.access, 'free'), coalesce(v.level, 'beginner'), v.disc, v.about,
           coalesce(v.uses, '{}'), v.note, coalesce(v.status, 'live'), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.research_resources, p_payload)) v;
    return jsonb_build_object('id', p_payload->>'id');

  elsif p_op = 'res.delete' then
    delete from public.research_resources where id = p_payload->>'id';
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------- resource categories (upsert by id)
  elsif p_op = 'cat.save' then
    if coalesce(p_payload->>'id', '') <> '' then
      v_key := p_payload->>'id';
      update public.resource_categories t set
        ar   = coalesce(v.ar, t.ar),
        en   = case when jsonb_exists(p_payload, 'en') then v.en else t.en end,
        icon = coalesce(v.icon, t.icon),
        pos  = coalesce(v.pos, t.pos)
        from (select * from jsonb_populate_record(null::public.resource_categories, p_payload)) v
       where t.id = v_key;
      if found then return jsonb_build_object('id', v_key); end if;
    end if;
    insert into public.resource_categories (id, ar, en, icon, pos)
    select v.id, v.ar, v.en, coalesce(v.icon, 'books'), coalesce(v.pos, 0)
      from (select * from jsonb_populate_record(null::public.resource_categories, p_payload)) v;
    return jsonb_build_object('id', p_payload->>'id');

  elsif p_op = 'cat.delete' then
    delete from public.resource_categories where id = p_payload->>'id';
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ---------------------------------------------------------- dictionary
  elsif p_op = 'dict.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.site_dict (pos, en, ar, def, subject, area, status, updated_at, updated_by)
      select coalesce(v.pos, 0), v.en, v.ar, v.def, v.subject, coalesce(v.area, 'عام'),
             coalesce(v.status, 'live'), now(), auth.uid()
        from (select * from jsonb_populate_record(null::public.site_dict, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.site_dict t set
        pos        = coalesce(v.pos, t.pos),
        en         = coalesce(v.en, t.en),
        ar         = coalesce(v.ar, t.ar),
        def        = coalesce(v.def, t.def),
        subject    = coalesce(v.subject, t.subject),
        area       = coalesce(v.area, t.area),
        status     = coalesce(v.status, t.status),
        updated_at = now(),
        updated_by = auth.uid()
        from (select * from jsonb_populate_record(null::public.site_dict, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'dict.delete' then
    delete from public.site_dict where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------- element names (upsert by z)
  elsif p_op = 'el.save' then
    update public.el_names t set
      ar         = coalesce(v.ar, t.ar),
      status     = coalesce(v.status, t.status),
      updated_at = now(),
      updated_by = auth.uid()
      from (select * from jsonb_populate_record(null::public.el_names, p_payload)) v
     where t.z = (p_payload->>'z')::int;
    if found then return jsonb_build_object('z', p_payload->>'z'); end if;
    insert into public.el_names (z, ar, status, updated_at, updated_by)
    select v.z, v.ar, coalesce(v.status, 'live'), now(), auth.uid()
      from (select * from jsonb_populate_record(null::public.el_names, p_payload)) v;
    return jsonb_build_object('z', p_payload->>'z');

  elsif p_op = 'el.delete' then
    delete from public.el_names where z = (p_payload->>'z')::int;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);

  ------------------------------------------ assistant documents
  elsif p_op = 'doc.save' then
    if coalesce(p_payload->>'id', '') = '' then
      insert into public.knowledge_docs (slug, title, body, source_url, updated_at)
      select v.slug, v.title, v.body, v.source_url, now()
        from (select * from jsonb_populate_record(null::public.knowledge_docs, p_payload)) v
      returning id into v_id;
    else
      v_id := (p_payload->>'id')::bigint;
      update public.knowledge_docs t set
        slug       = coalesce(v.slug, t.slug),
        title      = coalesce(v.title, t.title),
        body       = coalesce(v.body, t.body),
        source_url = case when jsonb_exists(p_payload, 'source_url') then v.source_url else t.source_url end,
        updated_at = now()
        from (select * from jsonb_populate_record(null::public.knowledge_docs, p_payload)) v
       where t.id = v_id;
      if not found then raise exception 'not_found'; end if;
    end if;
    return jsonb_build_object('id', v_id);

  elsif p_op = 'doc.delete' then
    delete from public.knowledge_docs where id = (p_payload->>'id')::bigint;
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('deleted', v_n);
  end if;

  raise exception 'unknown_op:%', p_op;
end $$;


--
-- Name: agent_feedback_counts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agent_feedback_counts() RETURNS TABLE(up bigint, down bigint, open_up bigint, open_down bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select
    count(*) filter (where rating='up'),
    count(*) filter (where rating='down'),
    count(*) filter (where rating='up' and handled_at is null),
    count(*) filter (where rating='down' and handled_at is null)
  from public.agent_feedback;
end $$;


--
-- Name: agent_feedback_handle(bigint, text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agent_feedback_handle(p_id bigint, p_note text DEFAULT NULL::text, p_handled boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_note text := nullif(trim(coalesce(p_note,'')), '');
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_id is null then raise exception 'id_required'; end if;
  if v_note is not null and char_length(v_note) > 1000 then raise exception 'note_too_long'; end if;
  update public.agent_feedback set
    handled_at = case when p_handled then now() else null end,
    handled_by = case when p_handled then auth.uid() else null end,
    note = v_note
  where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('id', p_id, 'handled', p_handled);
end $$;


--
-- Name: alumni_admin_add(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_admin_add(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint;
        v_faculty text := nullif(p_payload->>'faculty','');
        v_email   text := nullif(p_payload->>'email','');
begin
  if not (public.is_faculty_admin(v_faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not public.has_tab('alumadm') then raise exception 'forbidden' using errcode = '42501'; end if;
  -- مفيش إضافة من غير إقرار المشرف إن الخريج موافق على ظهور اسمه.
  if coalesce(p_payload->>'consent','false') <> 'true' then
    raise exception 'consent_required' using errcode = '22000';
  end if;
  if nullif(p_payload->>'full_name','') is null or v_email is null then
    raise exception 'name_and_email_required' using errcode = '22000';
  end if;
  if exists (select 1 from public.alumni_profiles where lower(email) = lower(v_email) and deleted_at is null) then
    raise exception 'already_exists' using errcode = '23505';
  end if;
  -- بيدخل مسودة دايماً: النشر من القائمة، وبيعدي على نفس حارس المحتوى.
  insert into public.alumni_profiles (
    full_name, full_name_ar, full_name_en, faculty, department, grad_year, job_title, employer, city, country,
    linkedin_url, portfolio_url, email, phone, owner_id, status,
    consent_at, consent_version, visibility, open_to_mentoring, open_to_contact)
  values (
    p_payload->>'full_name', nullif(p_payload->>'full_name_ar',''), nullif(p_payload->>'full_name_en',''),
    v_faculty, nullif(p_payload->>'department',''),
    nullif(p_payload->>'grad_year','')::smallint, nullif(p_payload->>'job_title',''),
    nullif(p_payload->>'employer',''), nullif(p_payload->>'city',''),
    coalesce(nullif(p_payload->>'country',''),'Egypt'), nullif(p_payload->>'linkedin_url',''),
    nullif(p_payload->>'portfolio_url',''), v_email, nullif(p_payload->>'phone',''),
    auth.uid(), 'draft', now(), 'admin-v1',
    coalesce(nullif(p_payload->>'visibility',''),'members'), false, false)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'draft');
end $$;


--
-- Name: alumni_admin_review(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_admin_review(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.alumni_profiles;
begin
  if p_status not in ('draft','pending','published','rejected','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if not public.has_tab('alumadm') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if p_status in ('published','archived','draft') then
    if not public.can_publish(a.faculty) then
      raise exception 'publish_forbidden' using errcode='42501';
    end if;
  elsif p_status = 'rejected' then
    if not public.can_review_content(a.faculty) then
      raise exception 'review_forbidden' using errcode='42501';
    end if;
  end if;
  update public.alumni_profiles
     set status = p_status,
         review_note = case when p_status = 'rejected'
           then nullif(trim(coalesce(p_note,'')),'') else review_note end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id
  returning * into a;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $$;


--
-- Name: alumni_contact_decide(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_contact_decide(p_id bigint, p_status text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.alumni_contact_requests; a public.alumni_profiles;
begin
  if p_status not in ('approved','declined') then raise exception 'bad_status' using errcode='22000'; end if;
  select * into r from public.alumni_contact_requests where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  select * into a from public.alumni_profiles where id = r.alumni_id;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if r.status = 'pending' and r.expires_at < now() then
    update public.alumni_contact_requests set status = 'expired' where id = p_id;
    raise exception 'request_expired' using errcode='22000';
  end if;
  if r.status <> 'pending' then raise exception 'already_decided' using errcode='22000'; end if;
  update public.alumni_contact_requests
     set status = p_status, decided_at = now(), decided_by = auth.uid(),
         decision_note = nullif(trim(coalesce(p_note,'')),'')
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $$;


--
-- Name: alumni_contact_list(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_contact_list(p_alumni_id bigint) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
    from (
      select r.id, r.alumni_id, r.from_profile_id, r.purpose, r.message, r.status,
             r.decision_note as note, r.created_at, r.expires_at,
             pr.full_name, pr.email, pr.faculty, pr.year
        from public.alumni_contact_requests r
        join public.alumni_profiles a on a.id = r.alumni_id
        left join public.profiles pr on pr.id = r.from_profile_id
       where r.alumni_id = p_alumni_id
         and (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super())
    ) x
$$;


--
-- Name: alumni_contact_request(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_contact_request(p_alumni_id bigint, p_purpose text, p_message text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.alumni_profiles; v_today int; v_id bigint;
begin
  select * into a from public.alumni_profiles where id = p_alumni_id;
  if not found or a.status <> 'published' or a.deleted_at is not null then
    raise exception 'not_found' using errcode='P0002';
  end if;
  if not a.open_to_contact then raise exception 'not_open_to_contact' using errcode='22000'; end if;
  if a.profile_id = auth.uid() then raise exception 'self_request' using errcode='22000'; end if;

  select count(*) into v_today from public.alumni_contact_requests
   where from_profile_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 3 then raise exception 'too_many_requests' using errcode='22000'; end if;

  begin
    insert into public.alumni_contact_requests (alumni_id, from_profile_id, purpose, message)
    values (a.id, auth.uid(), p_purpose, trim(p_message))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'already_requested' using errcode='23505';
  end;

  /* صاحب الملف بس هو اللي بيوصله إشعار، ومفيش اسم الطالب في نص الإشعار. */
  if a.profile_id is not null then
    perform public.notif_user(a.profile_id, 'alumni.contact',
      'طلب تواصل جديد', 'حد طلب يتواصل معاك من دليل الخريجين. افتح تاب الخريجين ووافق أو ارفض.',
      '/alumni', 'alumni.contact:' || v_id::text);
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending',
                            'reaches_alumni_in_app', a.profile_id is not null);
end $$;


--
-- Name: alumni_contacts_expire(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_contacts_expire(p_secret text DEFAULT NULL::text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n integer; v_hash text;
begin
  v_hash := (select ps.token_hash from public.push_secret ps where ps.id);
  /* sha256() المدمجة في pg_catalog — مش محتاجة امتداد ولا search_path خاص. */
  if p_secret is null or v_hash is null
     or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> v_hash then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.alumni_contact_requests
     set status = 'expired'
   where status = 'pending' and expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;


--
-- Name: alumni_post_opportunity(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_post_opportunity(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare
    a public.alumni_profiles;
    v_id bigint;
    v_url text;
    v_section text;
begin
    if auth.uid() is null then raise exception 'signin_required' using errcode = '42501'; end if;
    select * into a from public.alumni_profiles where profile_id = auth.uid() and deleted_at is null;
    if a.id is null then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
    if a.status <> 'published' then raise exception 'not_verified' using errcode = '42501'; end if;

    v_url := nullif(trim(coalesce(p_payload->>'apply_url', '')), '');
    if v_url is null or v_url !~ '^https://[^\s]{4,250}$' then
        raise exception 'bad_url' using errcode = '23514';
    end if;
    v_section := coalesce(nullif(trim(coalesce(p_payload->>'section', '')), ''), 'jobs');
    if v_section not in ('jobs', 'career', 'scholarships_training') then
        raise exception 'bad_section' using errcode = '22000';
    end if;
    if char_length(trim(coalesce(p_payload->>'title', ''))) < 4
       or char_length(trim(coalesce(p_payload->>'org', ''))) < 2
       or char_length(trim(coalesce(p_payload->>'description', ''))) < 20 then
        raise exception 'too_short' using errcode = '22000';
    end if;

    insert into public.opportunities (
        section, title, org, kind, description, specialties, audience, conditions,
        opens_at, closes_at, apply_url, source_url, last_verified, status, alumni_id, created_by)
    values (
        v_section, trim(p_payload->>'title'), trim(p_payload->>'org'),
        nullif(trim(coalesce(p_payload->>'kind', '')), ''),
        trim(p_payload->>'description'),
        coalesce((select array_agg(t) from jsonb_array_elements_text(coalesce(p_payload->'specialties', '[]'::jsonb)) t), '{}'::text[]),
        nullif(trim(coalesce(p_payload->>'audience', '')), ''),
        nullif(trim(coalesce(p_payload->>'conditions', '')), ''),
        nullif(p_payload->>'opens_at', '')::date,
        nullif(p_payload->>'closes_at', '')::date,
        v_url, v_url, current_date, 'pending', a.id, auth.uid())
    returning id into v_id;

    return jsonb_build_object('ok', true, 'id', v_id, 'section', v_section, 'status', 'pending');
end $_$;


--
-- Name: alumni_register(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_register(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint; v_token text;
begin
  if auth.uid() is null then raise exception 'signin_required' using errcode='42501'; end if;
  if coalesce(p_payload->>'consent','false') <> 'true' then
    raise exception 'consent_required' using errcode='22000';
  end if;
  if exists (select 1 from public.alumni_profiles where profile_id = auth.uid() and deleted_at is null) then
    raise exception 'already_registered' using errcode='23505';
  end if;

  /* توكن عشوائي ١٢٢ بت من مولّد UUID المدمج، من غير أي إضافة خارجية. */
  v_token := replace(gen_random_uuid()::text, '-', '');

  /* سجل قديم محذوف ناعم؟ بنرجّعه بدل ما نعمل صف تاني، عشان قيد الفريد ومنع التكرار. */
  update public.alumni_profiles set
    full_name = p_payload->>'full_name', faculty = p_payload->>'faculty',
    department = nullif(p_payload->>'department',''), grad_year = nullif(p_payload->>'grad_year','')::smallint,
    job_title = nullif(p_payload->>'job_title',''), employer = nullif(p_payload->>'employer',''),
    city = nullif(p_payload->>'city',''), country = coalesce(nullif(p_payload->>'country',''),'Egypt'),
    linkedin_url = nullif(p_payload->>'linkedin_url',''), portfolio_url = nullif(p_payload->>'portfolio_url',''),
    email = p_payload->>'email', phone = nullif(p_payload->>'phone',''),
    status = 'pending', deleted_at = null, deleted_by = null, deleted_prev_status = null,
    consent_at = now(), consent_version = coalesce(nullif(p_payload->>'consent_version',''),'v1'),
    verify_token_hash = md5(v_token), verify_sent_at = now(), verify_expires_at = now() + interval '7 days', email_verified_at = null,
    verification = 'unverified', updated_at = now(), updated_by = auth.uid()
   where profile_id = auth.uid() and deleted_at is not null
  returning id into v_id;
  if v_id is not null then
    return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending', 'verify_token', v_token);
  end if;
  insert into public.alumni_profiles (
    profile_id, full_name, faculty, department, grad_year, job_title, employer,
    city, country, linkedin_url, portfolio_url, email, phone, owner_id,
    consent_at, consent_version, verify_token_hash, verify_sent_at, verify_expires_at, status)
  values (
    auth.uid(), p_payload->>'full_name', p_payload->>'faculty',
    nullif(p_payload->>'department',''), nullif(p_payload->>'grad_year','')::smallint,
    nullif(p_payload->>'job_title',''), nullif(p_payload->>'employer',''),
    nullif(p_payload->>'city',''), coalesce(nullif(p_payload->>'country',''),'Egypt'),
    nullif(p_payload->>'linkedin_url',''), nullif(p_payload->>'portfolio_url',''),
    p_payload->>'email', nullif(p_payload->>'phone',''), auth.uid(),
    now(), coalesce(nullif(p_payload->>'consent_version',''),'v1'),
    md5(v_token), now(), now() + interval '7 days', 'pending')
  returning id into v_id;

  -- التوكن بيرجع مرة واحدة بس للواجهة اللي بتبعت الإيميل. مش بيتخزن صريح.
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending', 'verify_token', v_token);
end $$;


--
-- Name: alumni_save(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_save(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles
   where id = nullif(p_payload->>'id','')::bigint;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  update public.alumni_profiles set
    full_name    = coalesce(nullif(p_payload->>'full_name',''), full_name),
    department   = case when p_payload ? 'department' then nullif(p_payload->>'department','') else department end,
    grad_year    = case when p_payload ? 'grad_year' then nullif(p_payload->>'grad_year','')::smallint else grad_year end,
    job_title = case when p_payload ? 'job_title' then nullif(p_payload->>'job_title','') else job_title end,
    employer     = case when p_payload ? 'employer' then nullif(p_payload->>'employer','') else employer end,
    city         = case when p_payload ? 'city' then nullif(p_payload->>'city','') else city end,
    country      = coalesce(nullif(p_payload->>'country',''), country),
    linkedin_url = case when p_payload ? 'linkedin_url' then nullif(p_payload->>'linkedin_url','') else linkedin_url end,
    portfolio_url= case when p_payload ? 'portfolio_url' then nullif(p_payload->>'portfolio_url','') else portfolio_url end,
    phone        = case when p_payload ? 'phone' then nullif(p_payload->>'phone','') else phone end,
    visibility   = coalesce(nullif(p_payload->>'visibility',''), visibility),
    open_to_mentoring = coalesce((p_payload->>'open_to_mentoring')::boolean, open_to_mentoring),
    mentoring_topics  = case when p_payload ? 'mentoring_topics'
      then (select coalesce(array_agg(t), '{}'::text[])
              from jsonb_array_elements_text(p_payload->'mentoring_topics') t)
      else mentoring_topics end,
    open_to_contact   = coalesce((p_payload->>'open_to_contact')::boolean, open_to_contact),
    updated_at = now(), updated_by = auth.uid()
  where id = a.id;

  /* أي تعديل على حقول ظاهرة في سجل منشور من شخص مش عنده نشر: يرجع للمراجعة. */
  if a.status = 'published' and not public.can_publish(a.faculty)
     and (p_payload ? 'full_name' or p_payload ? 'department' or p_payload ? 'grad_year'
       or p_payload ? 'job_title' or p_payload ? 'employer' or p_payload ? 'city'
       or p_payload ? 'country' or p_payload ? 'linkedin_url' or p_payload ? 'portfolio_url'
       or p_payload ? 'visibility' or p_payload ? 'open_to_mentoring' or p_payload ? 'mentoring_topics') then
    update public.alumni_profiles set status = 'pending', updated_at = now() where id = a.id;
    return jsonb_build_object('ok', true, 'id', a.id, 'status', 'pending');
  end if;
  return jsonb_build_object('ok', true, 'id', a.id, 'status', a.status);
end $$;


--
-- Name: alumni_set_links(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_set_links(p_id bigint, p_dept text, p_program text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if nullif(p_dept, '') is not null and not exists (
       select 1 from public.academic_courses where faculty = a.faculty and dept = p_dept) then
    raise exception 'dept_not_in_faculty' using errcode = '22000';
  end if;
  if nullif(p_program, '') is not null and not exists (
       select 1 from public.program_settings where program_id = p_program) then
    raise exception 'program_not_in_catalogue' using errcode = '22000';
  end if;
  update public.alumni_profiles
     set dept_id = nullif(p_dept, ''), program_id = nullif(p_program, ''),
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;


--
-- Name: alumni_set_names(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_set_names(p_id bigint, p_name_ar text, p_name_en text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.alumni_profiles;
begin
  select * into a from public.alumni_profiles where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not (a.profile_id = auth.uid() or public.is_faculty_admin(a.faculty) or public.is_super()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.alumni_profiles
     set full_name_ar = nullif(p_name_ar, ''), full_name_en = nullif(p_name_en, ''),
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;


--
-- Name: alumni_verify(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.alumni_verify(p_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id bigint;
begin
  update public.alumni_profiles
     set email_verified_at = now(), verification = 'email', verify_token_hash = null,
         verify_expires_at = null, updated_at = now()
   where verify_token_hash = md5(p_token)
     and email_verified_at is null
     and verify_expires_at is not null
     and verify_expires_at > now()
   returning id into v_id;
  if v_id is null then
    raise exception 'invalid_token' using errcode='22000';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'verification', 'email');
end $$;


--
-- Name: approve_request(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.approve_request(p_id bigint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.admin_requests; g public.admin_grants;
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط'; end if;
  select * into r from public.admin_requests where id = p_id and status = 'pending' for update;
  if r.id is null then raise exception 'الطلب غير موجود أو تم البت فيه'; end if;
  if r.action = 'add' then
    if not public.requester_may(r.requested_by, r.scope, r.faculty, r.category, r.track) then
      update public.admin_requests set status='rejected', decided_by=auth.uid(), decided_at=now(), note='رُفض تلقائيا: صاحب الطلب لم يعد مشرفا على هذا النطاق' where id = p_id;
      return;
    end if;
    if not exists (select 1 from public.admin_grants x where lower(x.email)=r.target_email and x.scope=r.scope and x.faculty=r.faculty
                   and x.category=r.category and x.track is not distinct from r.track and x.year is not distinct from r.year) then
      insert into public.admin_grants(email,scope,faculty,category,track,year,perms,created_by)
      values (r.target_email, r.scope, r.faculty, r.category, r.track, r.year, r.perms, auth.uid());
    end if;
  else
    select * into g from public.admin_grants where id = r.grant_id;
    if g.id is not null then
      if g.scope = 'faculty' or not public.requester_may(r.requested_by, g.scope, g.faculty, g.category, g.track) then
        update public.admin_requests set status='rejected', decided_by=auth.uid(), decided_at=now(), note='رُفض تلقائيا: صاحب الطلب لم يعد مشرفا على هذا النطاق' where id = p_id;
        return;
      end if;
      delete from public.admin_grants where id = r.grant_id;
    end if;
  end if;
  update public.admin_requests set status='approved', decided_by=auth.uid(), decided_at=now() where id = p_id;
end $$;


--
-- Name: audit_ip(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.audit_ip() RETURNS text
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public'
    AS $_$
declare
  v text;
begin
  begin
    v := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
  exception when others then
    v := '';
  end;
  v := btrim(split_part(v, ',', 1));
  if v !~ '^[0-9a-fA-F:.]{3,45}$' then
    return null;
  end if;
  return v;
end $_$;


--
-- Name: audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  r jsonb; o jsonb; a uuid; d jsonb; act text; tgt text; chg text[];
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  a := coalesce(auth.uid(),
                nullif(r->>'uploaded_by','')::uuid,
                nullif(r->>'updated_by','')::uuid,
                nullif(r->>'created_by','')::uuid,
                nullif(r->>'requested_by','')::uuid);
  act := lower(tg_table_name || '.' || tg_op);

  if tg_table_name = 'files' then
    d := jsonb_build_object('id', r->'id','faculty', r->'faculty','dept', r->'department','year', r->'year','course', r->'course_code','title', r->'title','kind', r->'kind','status', r->'status');
    tgt := 'file ' || (r->>'id');

  elsif tg_table_name = 'admin_grants' then
    d := jsonb_build_object('email', r->'email','scope', r->'scope','faculty', r->'faculty','category', r->'category','track', r->'track','year', r->'year','perms', r->'perms');
    tgt := 'grant ' || (r->>'id');

  elsif tg_table_name = 'admin_requests' then
    d := jsonb_build_object('action', r->'action','target', r->'target_email','scope', r->'scope','faculty', r->'faculty','track', r->'track','year', r->'year','perms', r->'perms','status', r->'status');
    tgt := 'request ' || (r->>'id');

  elsif tg_table_name = 'profiles' then
    if tg_op <> 'UPDATE' or (o->>'role') is not distinct from (r->>'role') then return coalesce(new, old); end if;
    d := jsonb_build_object('email', r->>'email','from', o->>'role','to', r->>'role');
    tgt := 'profile ' || (r->>'id'); act := 'profiles.role_change';

  elsif tg_table_name = 'schedules' then
    d := jsonb_build_object('id', r->'id'); tgt := 'schedule ' || coalesce(r->>'id','');

  elsif tg_table_name = 'news' then
    if tg_op = 'UPDATE' then
      chg := array_remove(array[
        case when (o->>'title') is distinct from (r->>'title') then 'title' end,
        case when (o->>'body') is distinct from (r->>'body') then 'body' end,
        case when (o->'points') is distinct from (r->'points') then 'points' end,
        case when (o->>'chip') is distinct from (r->>'chip') then 'chip' end,
        case when (o->>'status') is distinct from (r->>'status') then 'status' end,
        case when (o->>'image_key') is distinct from (r->>'image_key') then 'image' end,
        case when (o->>'source_href') is distinct from (r->>'source_href') then 'source' end
      ], null);
      d := jsonb_build_object('id', r->'id','title', r->'title','status', r->'status','changed', to_jsonb(chg),
                              'from_status', o->'status','to_status', r->'status');
    else
      d := jsonb_build_object('id', r->'id','title', r->'title','status', r->'status','chip', r->'chip');
    end if;
    tgt := 'news ' || coalesce(r->>'id','');
    if tg_op = 'UPDATE' and (o->>'status') is distinct from (r->>'status') then
      act := case when r->>'status' = 'live' then 'news.publish' else 'news.hide' end;
    end if;

  elsif tg_table_name = 'opportunities' then
    d := jsonb_build_object('id', r->'id','title', r->'title','org', r->'org','section', r->'section','status', r->'status',
                            'from_status', o->'status','to_status', r->'status');
    tgt := 'opportunity ' || coalesce(r->>'id','');
    if tg_op = 'UPDATE' and (o->>'status') is distinct from (r->>'status') then
      act := case when r->>'status' = 'published' then 'opportunities.publish' else 'opportunities.hide' end;
    end if;

  elsif tg_table_name = 'site_content' then
    d := jsonb_build_object('key', r->>'key',
                            'from', case when tg_op = 'INSERT' then null else o->>'value' end,
                            'to', case when tg_op = 'DELETE' then null else r->>'value' end);
    tgt := 'content ' || coalesce(r->>'key','');
    act := 'site_content.' || case when tg_op = 'INSERT' then 'publish_new' when tg_op = 'DELETE' then 'delete' else 'publish' end;

  elsif tg_table_name = 'notifications' then
    if coalesce(r->>'source','') <> 'manual' then return coalesce(new, old); end if;
    d := jsonb_build_object('id', r->'id','title', r->'title','faculty', r->'faculty','department', r->'department','year', r->'year',
      'recipients', (select count(*) from public.profiles p
                     where p.role = 'student'
                       and (r->>'faculty' is null or p.faculty = r->>'faculty')
                       and (r->>'department' is null or p.department = r->>'department')
                       and (r->>'year' is null or p.year = (r->>'year')::smallint)));
    tgt := 'notification ' || coalesce(r->>'id','');
    act := 'notifications.send';
  end if;

  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), act, tgt, coalesce(d,'{}'::jsonb));
  return coalesce(new, old);
end $$;


--
-- Name: auto_exam_reminders(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.auto_exam_reminders() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n integer := 0; r record;
begin
  for r in
    select id, faculty, coalesce(nullif(title_ar,''), title_en, '') as t_ar, coalesce(nullif(title_en,''), title_ar, '') as t_en,
           starts_on, (starts_on - current_date) as days
    from public.academic_calendar
    where (kind ilike '%exam%' or kind ilike '%امتحان%')
      and (starts_on - current_date) in (3, 1)
  loop
    insert into public.notifications (source, event_key, title, body, link, faculty, dedupe_key, lang)
    values ('auto', 'exam_reminder',
      case when r.days = 3 then 'امتحان بعد ٣ أيام' else 'امتحان بكرة' end,
      case when r.days = 3 then format('%s — بعد ٣ أيام (%s). خصّص ساعة النهاردة تراجع فيها.', r.t_ar, to_char(r.starts_on, 'DD/MM'))
           else format('%s — بكرة (%s). راجع النقط اللي واقفة عليك ونام بدري.', r.t_ar, to_char(r.starts_on, 'DD/MM')) end,
      '/notifications', r.faculty, 'exam-' || r.days || 'd-' || r.id || '-ar', 'ar')
    on conflict (dedupe_key) do nothing;
    insert into public.notifications (source, event_key, title, body, link, faculty, dedupe_key, lang)
    values ('auto', 'exam_reminder',
      case when r.days = 3 then 'Exam in 3 days' else 'Exam tomorrow' end,
      case when r.days = 3 then format('%s — in 3 days (%s). Set aside an hour today to review.', r.t_en, to_char(r.starts_on, 'DD/MM'))
           else format('%s — tomorrow (%s). Review what still feels shaky and get some sleep.', r.t_en, to_char(r.starts_on, 'DD/MM')) end,
      '/notifications', r.faculty, 'exam-' || r.days || 'd-' || r.id || '-en', 'en')
    on conflict (dedupe_key) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;


--
-- Name: auto_scholarship_reminders(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.auto_scholarship_reminders() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n integer := 0; r record;
begin
  for r in
    select id, name, coalesce(nullif(deadline_en,''), deadline, '') as dl, deadline_on, (deadline_on - current_date) as days
    from public.scholarships
    where deadline_on is not null and coalesce(pub, 'true') <> 'false'
      and (deadline_on - current_date) in (7, 1)
  loop
    insert into public.notifications (source, event_key, title, body, link, dedupe_key, lang)
    values ('auto', 'scholarship_reminder',
      case when r.days = 7 then 'منحة قرب موعدها' else 'آخر يوم بكرة' end,
      case when r.days = 7 then format('%s — آخر موعد بعد ٧ أيام (%s). راجع الشروط والملفات المطلوبة.', r.name, to_char(r.deadline_on, 'DD/MM'))
           else format('%s — آخر موعد بكرة (%s). كمّل تقديمك النهاردة.', r.name, to_char(r.deadline_on, 'DD/MM')) end,
      '/scholarships/' || r.id, 'sch-' || r.days || 'd-' || r.id || '-ar', 'ar')
    on conflict (dedupe_key) do nothing;
    insert into public.notifications (source, event_key, title, body, link, dedupe_key, lang)
    values ('auto', 'scholarship_reminder',
      case when r.days = 7 then 'A scholarship deadline is close' else 'Last day tomorrow' end,
      case when r.days = 7 then format('%s — the deadline is in 7 days (%s). Check the conditions and the documents.', r.dl, to_char(r.deadline_on, 'DD/MM'))
           else format('%s — the deadline is tomorrow (%s). Finish your application today.', r.dl, to_char(r.deadline_on, 'DD/MM')) end,
      '/scholarships/' || r.id, 'sch-' || r.days || 'd-' || r.id || '-en', 'en')
    on conflict (dedupe_key) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;


--
-- Name: batch_links_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.batch_links_touch() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;


--
-- Name: bk_auth_identities(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bk_auth_identities() RETURNS SETOF auth.identities
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$ select * from auth.identities $$;


--
-- Name: bk_auth_users(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bk_auth_users() RETURNS SETOF auth.users
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$ select * from auth.users $$;


--
-- Name: can_create_content(text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_create_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_create, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track
               and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year
               and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;


--
-- Name: can_manage(text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_manage(p_faculty text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track)
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year))
  )
$$;


--
-- Name: can_manage_cat(text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_manage_cat(p_faculty text, p_category text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and g.category = coalesce(p_category,'basic'))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and g.category = coalesce(p_category,'basic')))
  )
$$;


--
-- Name: can_manage_full(text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_manage_full(p_faculty text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and g.perms = 'full'
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track)
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year))
  )
$$;


--
-- Name: can_manage_full_cat(text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_manage_full_cat(p_faculty text, p_category text, p_track text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and g.perms = 'full'
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and g.category = coalesce(p_category,'basic'))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and g.category = coalesce(p_category,'basic')))
  )
$$;


--
-- Name: can_own_content(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_own_content(p_faculty text, p_profile uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  /* المحتوى في التابات دي على مستوى الكلية، فالملكية محتاجة صلاحية إنشاء
     على مستوى الكلية نفسها (scope='faculty')، مش قسم أو دفعة. */
  select public.is_super() or exists (
    select 1 from public.profiles pr
    join public.admin_grants g on g.email = lower(pr.email)
    where pr.id = p_profile
      and g.faculty = p_faculty
      and g.scope = 'faculty'
      and coalesce(g.can_create, false)
  )
$$;


--
-- Name: can_publish(text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_publish(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: can_review_content(text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_review_content(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_review, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track
               and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year
               and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$$;


--
-- Name: can_review_terms(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_review_terms() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email() and g.scope = 'faculty' and g.perms = 'full')
$$;


--
-- Name: classmates(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.classmates() RETURNS TABLE(id uuid, name text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select p.id, coalesce(nullif(p.full_name,''),'زميل') as name from public.profiles p join public.profiles me on me.id = auth.uid() where p.id <> auth.uid() and p.faculty = me.faculty and coalesce(p.department,'') = coalesce(me.department,'') and p.year = me.year order by 2 limit 200 $$;


--
-- Name: clear_pending_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clear_pending_profile() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_uid   uuid := auth.uid();
    v_email text;
begin
    if v_uid is null then
        return;
    end if;
    select lower(u.email) into v_email from auth.users u where u.id = v_uid;
    if v_email is null then
        return;
    end if;
    delete from public.pending_profiles where email = v_email;
end $$;


--
-- Name: community_assign_admin(text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_assign_admin(p_faculty text, p_profile_id uuid, p_role text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_role not in ('primary','backup') then raise exception 'bad_role' using errcode='22000'; end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;
  insert into public.faculty_group_admins (faculty, profile_id, role)
  values (p_faculty, p_profile_id, p_role)
  on conflict (faculty, role) do update
    set profile_id = excluded.profile_id, assigned_at = now(), assigned_by = auth.uid();
  return jsonb_build_object('ok', true, 'faculty', p_faculty, 'role', p_role);
end $$;


--
-- Name: community_create_group(text, text, text, smallint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_create_group(p_faculty text, p_kind text, p_invite_url text, p_capacity smallint DEFAULT 1000, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_seq smallint; v_label text; v_id bigint; v_code text;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_kind not in ('students','admins') then raise exception 'bad_kind' using errcode='22000'; end if;
  -- قرار ٢ مفتوح: جروبات الطالبات مش بتتفتح غير لما المفتاح يتشغّل.
  if p_kind = 'students' and p_faculty like 'girls-%' and not public.switch_on('girls') then
    raise exception 'girls_groups_off' using errcode='22000';
  end if;

  if p_kind = 'admins'
     and exists (select 1 from public.community_groups
                  where faculty = p_faculty and kind = 'admins' and status <> 'archived') then
    raise exception 'admins_group_exists' using errcode = '22000';
  end if;

  select coalesce(max(seq), 0) + 1 into v_seq from public.community_groups
   where faculty = p_faculty and kind = p_kind;

  v_code := case p_faculty
    when 'boys-cairo' then 'SBC' when 'girls-cairo' then 'SGC'
    when 'boys-assiut' then 'SBA' else 'SGA' end;
  v_label := 'AZU-' || v_code || case when p_kind = 'admins' then '-ADMINS' else '-' || v_seq end;

  insert into public.community_groups
    (faculty, kind, seq, label, invite_url, capacity, note)
  values (p_faculty, p_kind, v_seq, v_label, p_invite_url, p_capacity,
          nullif(trim(coalesce(p_note,'')),''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'seq', v_seq, 'label', v_label);
end $$;


--
-- Name: community_group_status(bigint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_group_status(p_id bigint, p_status text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare g public.community_groups; v_count smallint; v_cleared int := 0; v_lowered boolean := false;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status not in ('open','full','paused','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if g.status = 'archived' and p_status <> 'archived' then
    raise exception 'archived_is_final' using errcode='22000';
  end if;

  if p_status = 'open' then
    /* A group that comes back is not shielded by the reports that closed it. */
    delete from public.community_group_reports r
     where r.group_id = p_id and r.report_day = (now() at time zone 'utc')::date;
    get diagnostics v_cleared = row_count;
    v_count := g.member_count;
    if v_count >= g.capacity then
      v_count := greatest(g.capacity - 1, 0)::smallint;
      v_lowered := true;
    end if;
    update public.community_groups
       set status = 'open', member_count = v_count,
           updated_at = now(), updated_by = auth.uid()
     where id = p_id;
    return jsonb_build_object('ok', true, 'id', p_id, 'status', 'open',
                              'member_count', v_count, 'count_lowered', v_lowered,
                              'reports_cleared', v_cleared);
  end if;

  update public.community_groups
     set status = p_status,
         archived_at = case when p_status = 'archived' then now() else archived_at end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status,
                            'member_count', g.member_count, 'count_lowered', false,
                            'reports_cleared', 0);
end $$;


--
-- Name: community_my_link(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_my_link() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_me public.profiles; g public.community_groups; v_open int;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  select count(*) into v_open from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity;

  select * into g from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity
   order by seq
   limit 1;

  if g.id is null then
    return jsonb_build_object('ok', true, 'has_group', false, 'faculty', v_me.faculty,
                              'open_count', v_open);
  end if;
  return jsonb_build_object('ok', true, 'has_group', true, 'faculty', v_me.faculty,
    'id', g.id, 'label', g.label, 'seq', g.seq, 'invite_url', g.invite_url,
    'member_count', g.member_count, 'capacity', g.capacity, 'open_count', v_open);
end $$;


--
-- Name: community_panel(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_panel(p_faculty text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare j jsonb; k jsonb; p jsonb;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.kind, x.seq), '[]'::jsonb) into j
    from (select g.id, g.faculty, g.kind, g.seq, g.label, g.invite_url, g.capacity,
                 g.member_count, g.count_source, g.status, g.note, g.opened_at, g.updated_at,
                 (select count(distinct r.reporter_id) from public.community_group_reports r
                   where r.group_id = g.id and r.created_at > now() - interval '24 hours') as report_count
            from public.community_groups g where g.faculty = p_faculty) x;
  select coalesce(jsonb_agg(to_jsonb(y)), '[]'::jsonb) into k
    from (select f.role, f.profile_id, pr.full_name, pr.email
            from public.faculty_group_admins f
            left join public.profiles pr on pr.id = f.profile_id
           where f.faculty = p_faculty) y;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.changed_at desc), '[]'::jsonb) into p
    from (select h.group_id, h.old_url, h.new_url, h.reason, h.changed_at
            from public.community_group_link_history h
            join public.community_groups g on g.id = h.group_id
           where g.faculty = p_faculty limit 50) z;
  return jsonb_build_object('faculty', p_faculty, 'groups', j, 'admins', k, 'link_history', p);
end $$;


--
-- Name: community_reorder(text, text, bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_reorder(p_faculty text, p_kind text, p_ids bigint[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare i smallint := 0; v_id bigint;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  foreach v_id in array p_ids loop
    i := i + 1;
    update public.community_groups set seq = i, updated_at = now()
     where id = v_id and faculty = p_faculty and kind = p_kind;
  end loop;
  return jsonb_build_object('ok', true, 'count', i);
end $$;


--
-- Name: community_report_link(bigint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_report_link(p_id bigint, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_me public.profiles; g public.community_groups; n int; v_closed boolean := false;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if g.faculty is distinct from v_me.faculty then raise exception 'forbidden' using errcode='42501'; end if;
  if g.status <> 'open' then
    return jsonb_build_object('ok', true, 'already_closed', true, 'reports', 0, 'closed', false);
  end if;

  insert into public.community_group_reports (group_id, reporter_id, faculty, note)
  values (p_id, v_me.id, g.faculty, nullif(btrim(coalesce(p_note, '')), ''))
  on conflict (group_id, reporter_id, report_day) do nothing;
  if not found then
    raise exception 'already_reported_today' using errcode='23505';
  end if;

  select count(distinct reporter_id) into n
    from public.community_group_reports
   where group_id = p_id and created_at > now() - interval '24 hours';

  if n >= 3 then
    update public.community_groups
       set status = 'full', updated_at = now(), updated_by = auth.uid()
     where id = p_id and status = 'open';
    if found then
      v_closed := true;
      perform public.notif_user(
        f.profile_id,
        'group_full',
        'جروب واتساب اتملى',
        'الجروب ' || g.label || ' اتقفل بعد ' || n::text || ' بلاغات من حسابات مختلفة في ٢٤ ساعة. الطلبة بيشوفوا الجروب اللي بعده دلوقتي.',
        '/admin',
        'group_full:' || p_id::text || ':' || f.profile_id::text
      )
      from public.faculty_group_admins f
      where f.faculty = g.faculty;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'reports', n, 'closed', v_closed, 'already_closed', false);
end $$;


--
-- Name: community_rotate_link(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_rotate_link(p_id bigint, p_new_url text, p_reason text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare g public.community_groups;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_new_url = g.invite_url then raise exception 'same_url' using errcode='22000'; end if;
  insert into public.community_group_link_history (group_id, old_url, new_url, reason)
  values (g.id, g.invite_url, p_new_url, nullif(trim(coalesce(p_reason,'')),''));
  update public.community_groups
     set invite_url = p_new_url, updated_at = now(), updated_by = auth.uid(),
         status = case when status = 'full' then status else 'open' end
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;


--
-- Name: community_set_count(bigint, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.community_set_count(p_id bigint, p_count smallint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare g public.community_groups; v_status text;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_count < 0 or p_count > g.capacity then raise exception 'bad_count' using errcode='22000'; end if;
  -- لما العدد ينزل تحت السعة، الجروب يرجع مفتوح تلقائيًا (لو مكانش موقوف).
  v_status := case when p_count >= g.capacity then 'full'
                   when g.status = 'full' then 'open'
                   else g.status end;
  update public.community_groups
     set member_count = p_count, status = v_status, count_source = 'manual',
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'member_count', p_count, 'status', v_status);
end $$;


--
-- Name: content_hist_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_hist_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end;
  k text;
  a uuid := auth.uid();
begin
  k := coalesce(n->>'key', o->>'key', n->>'program_id', o->>'program_id', n->>'id', o->>'id');
  insert into public.content_history(tbl, key, op, old_value, new_value, actor, actor_email)
  values (tg_table_name, k, lower(tg_op), o, n, a, (select email from public.profiles where id = a));
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'content.' || lower(tg_op), tg_table_name || ' ' || coalesce(k, '?'),
          jsonb_build_object('table', tg_table_name, 'key', k));
  return coalesce(new, old);
end $$;


--
-- Name: content_lifecycle_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_lifecycle_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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
      when 'pending'   then array['published','rejected','draft']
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
       and not public.can_publish(new.faculty) then
      raise exception 'publish_forbidden' using errcode = '42501';
    end if;
    if not (new.status = any(allowed)) then
      raise exception 'bad_transition:%->%', old.status, new.status using errcode = '22000';
    end if;

    if new.status = 'pending' then
      if not (who = new.owner_id
              or (to_jsonb(new)->>'profile_id')::uuid = who
              or public.is_super()
              or public.can_create_content(new.faculty)) then
        raise exception 'submit_forbidden' using errcode = '42501';
      end if;
      new.submitted_at := now(); new.submitted_by := who;
    elsif new.status in ('published','rejected') then
      if not public.can_review_content(new.faculty) then
        raise exception 'review_forbidden' using errcode = '42501';
      end if;
      new.reviewed_at := now(); new.reviewed_by := who;
      if new.status = 'published' then
        new.published_at := now(); new.published_by := who;
      end if;
    elsif new.status = 'archived' then
      if not public.can_publish(new.faculty) then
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
    if not public.can_publish(new.faculty) then
      raise exception 'edit_published_forbidden' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;


--
-- Name: content_publish(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_publish() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not public.has_tab('content') then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.site_content(key, value, updated_at, updated_by)
    select key, value, now(), auth.uid() from public.site_content_draft
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
  get diagnostics n = row_count;
  delete from public.site_content_draft;
  return n;
end $$;


--
-- Name: content_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: content_undo(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_undo(p_id bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare h public.content_history;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  if not public.has_tab('content') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into h from public.content_history where id = p_id;
  if h.id is null then raise exception 'not_found'; end if;
  if h.undone then raise exception 'already_undone'; end if;

  if h.tbl = 'site_content' then
    if h.op = 'insert' then
      delete from public.site_content where key = h.key;
    else
      insert into public.site_content(key, value, updated_at, updated_by)
        values (h.key, coalesce(h.old_value->>'value', ''), now(), auth.uid())
        on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'site_faq' then
    if h.op = 'insert' then
      delete from public.site_faq where id = h.key::bigint;
    else
      insert into public.site_faq(id, pos, q, a, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint, coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'q', h.old_value->>'a', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, q = excluded.q, a = excluded.a,
          status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.site_faq_id_seq', greatest(coalesce((select max(id) from public.site_faq), 1), 1));
    end if;

  elsif h.tbl = 'site_switches' then
    if h.op = 'insert' then
      delete from public.site_switches where key = h.key;
    else
      insert into public.site_switches(key, enabled, updated_at, updated_by)
        values (h.key, coalesce((h.old_value->>'enabled')::boolean, true), now(), auth.uid())
        on conflict (key) do update set enabled = excluded.enabled, updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'program_settings' then
    if h.op = 'insert' then
      delete from public.program_settings where program_id = h.key;
    else
      insert into public.program_settings(program_id, is_open, hours, lang, duration, about,
                 highlight_title, highlight_text, why, careers, gains, updated_at, updated_by)
        values (h.key, (h.old_value->>'is_open')::boolean, h.old_value->>'hours', h.old_value->>'lang',
                h.old_value->>'duration', h.old_value->>'about', h.old_value->>'highlight_title',
                h.old_value->>'highlight_text',
                case when h.old_value->'why' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'why') x), '{}') end,
                case when h.old_value->'careers' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'careers') x), '{}') end,
                case when h.old_value->'gains' is null then null
                     else coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'gains') x), '{}') end,
                now(), auth.uid())
        on conflict (program_id) do update set is_open = excluded.is_open, hours = excluded.hours,
          lang = excluded.lang, duration = excluded.duration, about = excluded.about,
          highlight_title = excluded.highlight_title, highlight_text = excluded.highlight_text,
          why = excluded.why, careers = excluded.careers, gains = excluded.gains,
          updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'lab_sims' then
    if h.op = 'insert' then
      delete from public.lab_sims where id = h.key::bigint;
    else
      insert into public.lab_sims(id, pos, section_id, sub_id, topic, kind, sim_id, label, url, source, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint, coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'section_id', coalesce(h.old_value->>'sub_id', ''), h.old_value->>'topic',
                h.old_value->>'kind', h.old_value->>'sim_id', h.old_value->>'label', h.old_value->>'url',
                h.old_value->>'source', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, section_id = excluded.section_id, sub_id = excluded.sub_id,
          topic = excluded.topic, kind = excluded.kind, sim_id = excluded.sim_id, label = excluded.label,
          url = excluded.url, source = excluded.source, status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.lab_sims_id_seq', greatest(coalesce((select max(id) from public.lab_sims), 1), 1));
    end if;

  elsif h.tbl = 'research_resources' then
    if h.op = 'insert' then
      delete from public.research_resources where id = h.key;
    else
      insert into public.research_resources(id, pos, name, ar, url, kind, access, level, disc, about, uses, note, status, updated_at, updated_by)
        values (h.key, coalesce((h.old_value->>'pos')::int, 0), h.old_value->>'name', h.old_value->>'ar',
                h.old_value->>'url', h.old_value->>'kind', coalesce(h.old_value->>'access', 'free'),
                coalesce(h.old_value->>'level', 'beginner'),
                coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'disc') x), '{}'),
                h.old_value->>'about',
                coalesce((select array_agg(x) from jsonb_array_elements_text(h.old_value->'uses') x), '{}'),
                h.old_value->>'note', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, name = excluded.name, ar = excluded.ar, url = excluded.url,
          kind = excluded.kind, access = excluded.access, level = excluded.level, disc = excluded.disc,
          about = excluded.about, uses = excluded.uses, note = excluded.note, status = excluded.status,
          updated_at = now(), updated_by = auth.uid();
    end if;

  elsif h.tbl = 'site_dict' then
    if h.op = 'insert' then
      delete from public.site_dict where id = h.key::bigint;
    else
      insert into public.site_dict(id, pos, en, ar, def, subject, area, status, updated_at, updated_by)
        values ((h.old_value->>'id')::bigint, coalesce((h.old_value->>'pos')::int, 0),
                h.old_value->>'en', h.old_value->>'ar', h.old_value->>'def',
                h.old_value->>'subject', h.old_value->>'area',
                coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (id) do update set pos = excluded.pos, en = excluded.en, ar = excluded.ar,
          def = excluded.def, subject = excluded.subject, area = excluded.area,
          status = excluded.status, updated_at = now(), updated_by = auth.uid();
      perform setval('public.site_dict_id_seq', greatest(coalesce((select max(id) from public.site_dict), 1), 1));
    end if;

  elsif h.tbl = 'el_names' then
    if h.op = 'insert' then
      delete from public.el_names where z = (h.key)::int;
    else
      insert into public.el_names(z, ar, status, updated_at, updated_by)
        values ((h.key)::int, h.old_value->>'ar', coalesce(h.old_value->>'status', 'live'), now(), auth.uid())
        on conflict (z) do update set ar = excluded.ar, status = excluded.status,
          updated_at = now(), updated_by = auth.uid();
    end if;

  else
    raise exception 'unknown_table';
  end if;

  update public.content_history set undone = true where id = h.id;
  return jsonb_build_object('ok', true, 'tbl', h.tbl, 'key', h.key);
end $$;


--
-- Name: cp_list(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cp_list() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); keys jsonb;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(course_key order by course_key), '[]'::jsonb) into keys
    from public.course_progress where user_id = u;
  return jsonb_build_object('keys', keys, 'count', jsonb_array_length(keys));
end $$;


--
-- Name: cp_toggle(text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cp_toggle(p_key text, p_done boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); k text := btrim(coalesce(p_key, ''));
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if char_length(k) < 3 or char_length(k) > 200 then raise exception 'مفتاح المقرر غير صحيح.' using errcode = '22023'; end if;
  if coalesce(p_done, false) then
    insert into public.course_progress (user_id, course_key) values (u, k)
    on conflict (user_id, course_key) do nothing;
  else
    delete from public.course_progress where user_id = u and course_key = k;
  end if;
  return jsonb_build_object('ok', true, 'key', k, 'done', coalesce(p_done, false));
end $$;


--
-- Name: deck_asset_cap(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.deck_asset_cap() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
declare n integer;
begin
    select count(*) into n from public.deck_assets where user_id = new.user_id;
    if n >= 20 then
        raise exception 'deck_asset_cap' using errcode = 'check_violation';
    end if;
    return new;
end $$;


--
-- Name: deck_storage_used(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.deck_storage_used() RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'storage'
    AS $$
    select count(*)::int
      from storage.objects o
     where o.bucket_id = 'deck-assets'
       and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;


--
-- Name: decks_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.decks_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
    new.updated_at = now();
    return new;
end $$;


--
-- Name: dict_set_linkable(bigint, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dict_set_linkable(p_id bigint, p_linkable boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ begin
  if not public.is_super() then raise exception 'forbidden' using errcode='42501'; end if;
  if not public.has_tab('content') then raise exception 'forbidden' using errcode='42501'; end if;
  update public.site_dict set linkable = p_linkable where id = p_id; if not found then raise exception 'not_found'; end if; end $$;


--
-- Name: email_verified(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.email_verified() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    select exists (
        select 1 from public.profiles p
         where p.id = auth.uid() and p.email_verified_at is not null
    );
$$;


--
-- Name: email_verify_mark(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.email_verify_mark() RETURNS timestamp with time zone
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_uid uuid := auth.uid();
    v_at  timestamp with time zone;
begin
    if v_uid is null then
        raise exception 'سجّل دخولك أولًا' using errcode = '42501';
    end if;
    update public.profiles
       set email_verified_at = coalesce(email_verified_at, now())
     where id = v_uid
     returning email_verified_at into v_at;
    return v_at;
end;
$$;


--
-- Name: error_log_add(text, integer, text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.error_log_add(p_route text, p_status integer DEFAULT 500, p_msg text DEFAULT NULL::text, p_user uuid DEFAULT NULL::uuid, p_ua text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions'
    AS $$
declare
  v_route text := left(coalesce(p_route,'?'),120);
  v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json->>'x-azu-rl';
begin
  if v_hdr is null or encode(digest(v_hdr,'sha256'),'hex') is distinct from (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if (select count(*) from public.error_logs where ts > now() - interval '1 minute' and route = v_route) > 120 then return; end if;
  insert into public.error_logs(route, status, user_id, msg, ua)
  values (v_route, coalesce(p_status,500), p_user, left(coalesce(p_msg,''),900), left(coalesce(p_ua,''),200));
  if random() < 0.02 then delete from public.error_logs where ts < now() - interval '30 days'; end if;
end $$;


--
-- Name: error_logs_list(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.error_logs_list(p_limit integer DEFAULT 200) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare items jsonb;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id, 'ts', e.ts, 'route', e.route, 'status', e.status,
    'user', e.user_id, 'msg', e.msg, 'ua', e.ua
  ) order by e.ts desc), '[]'::jsonb) into items
  from (select * from public.error_logs order by ts desc limit greatest(1, least(coalesce(p_limit,200), 500))) e;
  return items;
end $$;


--
-- Name: error_logs_trim(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.error_logs_trim(p_days integer DEFAULT 30) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n integer;
begin
  delete from public.error_logs where ts < now() - (greatest(7, least(coalesce(p_days,30), 365)) || ' days')::interval;
  get diagnostics n = row_count;
  return n;
end $$;


--
-- Name: exp_heart_counts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.exp_heart_counts() RETURNS TABLE(exp_id bigint, n integer, mine boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select e.id, count(h.user_id)::int, coalesce(bool_or(h.user_id = auth.uid()), false)
  from public.experiences e left join public.experience_hearts h on h.exp_id = e.id
  where e.status = 'published'
  group by e.id
$$;


--
-- Name: exp_heart_toggle(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.exp_heart_toggle(p_id bigint) RETURNS TABLE(n integer, mine boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); had boolean;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تتفاعل.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || ':' || p_id::text, 0));
  if not exists (select 1 from public.experiences where id = p_id and status = 'published') then
    raise exception 'التجربة غير متاحة.' using errcode = '22023';
  end if;
  delete from public.experience_hearts where exp_id = p_id and user_id = u returning true into had;
  if had is null then insert into public.experience_hearts(exp_id, user_id) values (p_id, u) on conflict do nothing; end if;
  return query select (select count(*)::int from public.experience_hearts where exp_id = p_id), (had is null);
end $$;


--
-- Name: experiences_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.experiences_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    if not public.is_super() then
      new.status := 'pending';
      new.reviewed_at := null;
      new.user_id := auth.uid();
      if (select count(*) from public.experiences where user_id = auth.uid() and status = 'pending') >= 5 then
        raise exception 'عندك 5 تجارب بانتظار المراجعة. استنى لما تتراجع.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end $$;


--
-- Name: faculty_ids(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.faculty_ids() RETURNS text[]
    LANGUAGE sql IMMUTABLE
    AS $$ select array['boys-cairo','girls-cairo','boys-assiut','girls-assiut']::text[] $$;


--
-- Name: file_insert(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.file_insert(p_payload jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id bigint;
  v_status text := coalesce(nullif(p_payload->>'status',''), 'live');
  v_faculty text := nullif(p_payload->>'faculty','');
  v_category text := coalesce(nullif(p_payload->>'category',''), 'basic');
  v_department text := nullif(p_payload->>'department','');
  v_year smallint := nullif(p_payload->>'year','')::smallint;
begin
  if not (public.is_super() or public.can_manage_cat(v_faculty, v_category, v_department, v_year)) then
    raise exception 'ليس لديك صلاحية على هذا النطاق.' using errcode = '42501';
  end if;
  if v_status = 'live' and not public.can_publish(v_faculty, v_category, v_department, v_year) then
    v_status := 'hidden';
  end if;
  insert into public.files(faculty, category, department, year, course_code, title, kind, ext, b2_key, size_bytes, status, sort_order, uploaded_by)
  values (v_faculty, v_category, v_department, v_year,
          nullif(p_payload->>'course_code',''), nullif(p_payload->>'title',''), nullif(p_payload->>'kind',''),
          nullif(p_payload->>'ext',''), nullif(p_payload->>'b2_key',''), nullif(p_payload->>'size_bytes','')::bigint,
          v_status, coalesce(nullif(p_payload->>'sort_order','')::int, 1), auth.uid())
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', v_status);
end $$;


--
-- Name: file_share_create(bigint, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.file_share_create(p_file_id bigint, p_days integer DEFAULT 7) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ declare f public.files; v_token text; v_exp timestamptz; v_days int; begin select * into f from public.files where id = p_file_id; if not found then raise exception 'not_found'; end if; if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if; v_days := greatest(1, least(coalesce(p_days,7), 90)); v_exp := now() + (v_days || ' days')::interval; v_token := replace(gen_random_uuid()::text,'-','') || substr(replace(gen_random_uuid()::text,'-',''),1,8); insert into public.file_share_links (file_id, token, days, expires_at, created_by) values (p_file_id, v_token, v_days, v_exp, auth.uid()); return jsonb_build_object('token', v_token, 'expires_at', v_exp, 'days', v_days); end $$;


--
-- Name: file_share_open(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.file_share_open(p_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ declare l public.file_share_links; f public.files; begin select * into l from public.file_share_links where token = p_token; if not found then raise exception 'not_found'; end if; if l.revoked_at is not null or l.expires_at < now() then raise exception 'expired'; end if; select * into f from public.files where id = l.file_id; if not found or f.status <> 'live' then raise exception 'not_found'; end if; return jsonb_build_object('b2_key', f.b2_key, 'title', f.title, 'expires_at', l.expires_at); end $$;


--
-- Name: file_share_revoke(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.file_share_revoke(p_token text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ declare l public.file_share_links; f public.files; begin select * into l from public.file_share_links where token = p_token; if not found then raise exception 'not_found'; end if; select * into f from public.files where id = l.file_id; if not public.can_manage_cat(f.faculty, f.category, f.department, f.year) then raise exception 'forbidden' using errcode='42501'; end if; update public.file_share_links set revoked_at = now() where token = p_token; end $$;


--
-- Name: files_insert_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.files_insert_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_pref text;
begin
  if new.faculty is null or new.department is null or new.year is null or new.category is null or new.kind is null then
    raise exception 'أكمل كل الحقول المطلوبة.' using errcode = '22023';
  end if;
  if not public.is_super() then
    if not public.can_manage_cat(new.faculty, new.category, new.department, new.year) then
      raise exception 'ليس لديك صلاحية على هذا النطاق.' using errcode = '42501';
    end if;
    v_pref := regexp_replace(new.faculty||'/'||new.category||'/'||new.department||'/y'||new.year::text||'/','[^A-Za-z0-9_./-]','_','g');
    if regexp_replace(coalesce(new.b2_key,''),'[^A-Za-z0-9_./-]','_','g') not like v_pref||'%' then
      raise exception 'مسار الملف لازم يكون داخل نطاقك.' using errcode = '42501';
    end if;
    if new.status = 'live' and not public.can_publish(new.faculty, new.category, new.department, new.year) then
      new.status := 'hidden';
    end if;
  end if;
  if new.uploaded_by is null then new.uploaded_by := auth.uid(); end if;
  return new;
end $$;


--
-- Name: get_pending_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_pending_profile() RETURNS TABLE(faculty text, department text, year integer, track text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_uid      uuid := auth.uid();
    v_email    text;
    v_complete boolean := false;
begin
    if v_uid is null then
        return;
    end if;

    select lower(u.email) into v_email from auth.users u where u.id = v_uid;
    if v_email is null then
        return;
    end if;

    select (p.faculty is not null and p.faculty <> ''
            and p.department is not null and p.department <> ''
            and p.year is not null)
      into v_complete
      from public.profiles p where p.id = v_uid;
    if coalesce(v_complete, false) then
        return;
    end if;

    return query
        select s.faculty, s.department, s.year, nullif(s.track, '')
          from public.pending_profiles s
         where s.email = v_email and s.expires_at > now()
         limit 1;
end $$;


--
-- Name: haemo_delete(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.haemo_delete(p_id bigint) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me uuid := auth.uid(); n int;
begin
    if me is null then raise exception 'auth_required'; end if;
    delete from public.haemo_results where id = p_id and user_id = me;
    get diagnostics n = row_count;
    return n > 0;
end $$;


--
-- Name: haemo_list(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.haemo_list(p_limit integer DEFAULT 50) RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'mode', r.mode, 'squares', r.squares, 'dilution', r.dilution,
        'cells1', r.cells1, 'cells2', r.cells2,
        'result1', r.result1, 'result2', r.result2, 'result_final', r.result_final,
        'note', r.note, 'created_at', r.created_at) order by r.created_at desc), '[]'::jsonb)
      from (select * from public.haemo_results
             where user_id = auth.uid()
             order by created_at desc
             limit greatest(1, least(coalesce(p_limit, 50), 200))) r;
$$;


--
-- Name: haemo_save(text, integer, numeric, integer, numeric, integer, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.haemo_save(p_mode text, p_squares integer, p_dilution numeric, p_cells1 integer, p_result1 numeric, p_cells2 integer DEFAULT NULL::integer, p_result2 numeric DEFAULT NULL::numeric, p_result_final numeric DEFAULT NULL::numeric, p_note text DEFAULT NULL::text) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me uuid := auth.uid(); new_id bigint;
begin
    if me is null then raise exception 'auth_required'; end if;
    if p_mode not in ('rbc', 'wbc', 'plt') then raise exception 'bad_mode'; end if;
    if p_squares is null or p_squares not in (4, 5, 25) then raise exception 'bad_squares'; end if;
    if (p_mode = 'wbc') <> (p_squares = 4) then raise exception 'squares_mode_mismatch'; end if;
    if p_dilution is null or p_dilution < 1 then raise exception 'dilution_required'; end if;
    if p_cells1 is null or p_cells1 <= 0 or p_result1 is null or p_result1 <= 0 then raise exception 'count_required'; end if;
    if p_cells2 is not null and (p_cells2 <= 0 or p_result2 is null or p_result2 <= 0) then raise exception 'bad_second_count'; end if;

    insert into public.haemo_results(user_id, mode, squares, dilution, cells1, cells2, result1, result2, result_final, note)
    values (me, p_mode, p_squares, p_dilution, p_cells1, p_cells2, p_result1, p_result2,
            coalesce(p_result_final, p_result1), nullif(left(coalesce(p_note, ''), 300), ''))
    returning id into new_id;
    return new_id;
end $$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_kind text := coalesce(new.raw_user_meta_data->>'account_kind', 'student');
  v_type text := coalesce(new.raw_user_meta_data->>'account_type', '');
begin
  if v_kind not in ('student', 'alumni') then v_kind := 'student'; end if;
  if v_type not in ('student_azhar','student_other','alumni_azhar','alumni_other','parent','professor') then
    v_type := case when v_kind = 'alumni' then 'alumni_azhar' else 'student_azhar' end;
  end if;
  insert into public.profiles (id, full_name, email, role, account_kind, account_type)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'student', v_kind, v_type);
  return new;
end $$;


--
-- Name: has_any_tab(text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_any_tab(p_tabs text[]) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs && p_tabs)
  end
$$;


--
-- Name: has_scope(text, text, text, smallint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_scope(p_tab text, p_faculty text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_committee text DEFAULT NULL::text, p_item text DEFAULT NULL::text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    else exists (
      select 1 from public.admin_grants g
      where g.email = public.my_email()
        and (g.tabs is null or p_tab = any(g.tabs))
        and (
          case
            when p_tab = 'actadm' then
              g.kind = 'family_officer'
              and g.faculty = p_faculty
              and (g.scope = 'faculty' or (g.scope = 'committee' and p_committee is not null and g.committee = p_committee))
            else
              g.kind in ('faculty_admin','tab_admin')
              and (
                (g.scope = 'all' and g.kind = 'tab_admin')
                or (g.scope = 'faculty' and p_faculty is not null and g.faculty = p_faculty)
                or (g.scope = 'track' and p_faculty is not null and g.faculty = p_faculty and p_track is not null and g.track = p_track)
                or (g.scope = 'cohort' and p_faculty is not null and g.faculty = p_faculty and p_track is not null and g.track = p_track and p_year is not null and g.year = p_year)
                or (g.scope = 'item' and g.kind = 'tab_admin' and p_item is not null and g.item = p_item)
              )
          end
        )
    )
  end
$$;


--
-- Name: has_section(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_section(p_section text, p_item text DEFAULT NULL::text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select exists (select 1 from public.admin_grants g join public.profiles p on p.email = g.email where p.id = auth.uid() and g.scope = 'section' and g.section = p_section and (p_item is null or g.item is null or g.item = p_item)) $$;


--
-- Name: has_tab(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_tab(p_tab text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when public.is_root() then true
    when not exists (select 1 from public.admin_grants g where g.email = public.my_email()) then public.is_super()
    when exists (select 1 from public.admin_grants g where g.email = public.my_email() and g.tabs is null) then true
    else exists (select 1 from public.admin_grants g where g.email = public.my_email() and p_tab = any(g.tabs))
  end
$$;


--
-- Name: home_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.home_stats() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    select jsonb_build_object(
        'faculties', (select count(distinct faculty) from public.academic_courses),
        'departments', (select count(distinct dept) from public.academic_courses),
        'programs', (select count(*) from public.program_settings),
        'students', (select count(*) from public.profiles where role = 'student' and account_kind = 'student'),
        'alumni', (select count(*) from public.alumni_profiles
                    where status = 'published' and deleted_at is null
                      and visibility in ('public','members') and public.switch_on('alumnidir'))
    );
$$;


--
-- Name: hook_password_verification_attempt(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hook_password_verification_attempt(event jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_uid   text := coalesce(event ->> 'user_id', '');
    v_valid boolean := coalesce((event ->> 'valid')::boolean, false);
    v_wait  integer;
begin
    if v_uid = '' then
        return jsonb_build_object('decision', 'continue');
    end if;

    if v_valid then
        delete from public.login_guard where key = 'u:' || v_uid;
        return jsonb_build_object('decision', 'continue');
    end if;

    v_wait := public.login_guard_bump('u:' || v_uid, 5, 900, 900);

    if v_wait > 0 then
        return jsonb_build_object(
            'decision', 'reject',
            'message', 'عدد محاولات كلمة السر الغلط كبير. استنى ١٥ دقيقة وجرّب تاني.',
            'should_logout_user', false
        );
    end if;

    return jsonb_build_object('decision', 'continue');
end $$;


--
-- Name: inbox_faculty_of(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.inbox_faculty_of(p_user uuid) RETURNS text
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_fac text;
begin
  if v_uid is null or p_user is null then
    return null;
  end if;
  select p.faculty into v_fac from public.profiles p where p.id = p_user;
  if v_fac is null then
    return null;
  end if;
  if v_uid = p_user then
    return v_fac;
  end if;
  if public.is_super() or public.is_faculty_admin(v_fac) then
    return v_fac;
  end if;
  return null;
end $$;


--
-- Name: inbox_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.inbox_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_count int;
begin
  if new.hp is not null and btrim(new.hp) <> '' then
    raise exception 'الرسالة اترفضت.' using errcode = '42501';
  end if;

  if new.body ~* '(https?://|www\.|\bt\.me/|\bwa\.me/)' then
    raise exception 'الرسالة فيها رابط. شيل الروابط وابعت تاني.' using errcode = '22023';
  end if;

  select count(*) into v_count
    from public.inbox_messages
   where user_id = new.user_id
     and created_at > now() - interval '1 day';

  if v_count >= 5 then
    raise exception 'وصلت لحد الرسائل في اليوم. جرّب تاني بكرة.' using errcode = '22023';
  end if;

  return new;
end $$;


--
-- Name: interest_suggest(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.interest_suggest(p_text text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v text := btrim(coalesce(p_text,''));
begin
  if auth.uid() is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if length(v) < 2 or length(v) > 60 then raise exception 'الاقتراح لازم يكون من 2 لـ60 حرف.'; end if;
  if (select count(*) from public.interest_suggestions where user_id = auth.uid() and ts > now() - interval '1 day') >= 5 then
    raise exception 'وصلت لحد الاقتراحات اليومي.';
  end if;
  insert into public.interest_suggestions(user_id, text) values (auth.uid(), v);
end $$;


--
-- Name: interest_suggestions_list(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.interest_suggestions_list(p_limit integer DEFAULT 200) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'ts', s.ts, 'text', s.text, 'status', s.status) order by s.ts desc)
    from (select * from public.interest_suggestions order by ts desc limit greatest(1, least(coalesce(p_limit,200),500))) s), '[]'::jsonb);
end $$;


--
-- Name: is_active_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_active_user() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and (
        p.role = 'admin'
        or exists (select 1 from public.admin_grants g where lower(g.email) = lower(p.email))
        or (p.faculty is not null and p.department is not null and p.year is not null)
      )
  )
$$;


--
-- Name: is_faculty_admin(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_faculty_admin(p_faculty text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email() and g.faculty = p_faculty
      and g.scope = 'faculty' and g.perms = 'full'
  )
$$;


--
-- Name: is_faculty_admin_of(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_faculty_admin_of(p_profile_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.profiles p where p.id = p_profile_id and public.is_faculty_admin(p.faculty))
$$;


--
-- Name: is_faculty_group_admin(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_faculty_group_admin(p_faculty text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super()
      or public.is_faculty_admin(p_faculty)
      or exists (select 1 from public.faculty_group_admins f
                  where f.faculty = p_faculty and f.profile_id = auth.uid())
$$;


--
-- Name: is_root(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_root() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_super() and exists(select 1 from public.root_admins where user_id = auth.uid())
$$;


--
-- Name: is_super(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_super() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin')
     and coalesce(auth.jwt()->>'aal','') = 'aal2'
     and exists (
       select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) a
       where a->>'method' = 'totp'
         and (a->>'timestamp')::bigint > extract(epoch from now())::bigint - 3600)
$$;


--
-- Name: is_track_admin(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_track_admin(p_faculty text, p_category text, p_track text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email() and g.faculty = p_faculty
      and g.scope = 'track' and g.perms = 'full'
      and g.category = coalesce(p_category,'basic') and g.track = p_track
  )
$$;


--
-- Name: list_agent_feedback(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_agent_feedback(p_rating text DEFAULT NULL::text, p_limit integer DEFAULT 50) RETURNS TABLE(id bigint, created_at timestamp with time zone, rating text, question text, answer text, comment text, handled_at timestamp with time zone, note text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select f.id, f.created_at, f.rating, f.question, f.answer, f.comment, f.handled_at, f.note
    from public.agent_feedback f
    where (p_rating is null or f.rating = p_rating)
    order by f.created_at desc limit least(greatest(p_limit,1),200);
end $$;


--
-- Name: log_login(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_login() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_role text;
  v_email text;
  v_grants int;
begin
  if auth.uid() is null then return; end if;
  select p.role, p.email into v_role, v_email from public.profiles p where p.id = auth.uid();
  if v_role is null then return; end if;
  select count(*) into v_grants from public.admin_grants g where g.email = v_email;
  -- students with no admin grant are not logged; everyone with an admin role or a grant is.
  if v_role = 'student' and v_grants = 0 then return; end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (auth.uid(), v_email, 'sign_in', 'admin panel',
          jsonb_build_object('role', v_role, 'grants', v_grants));
end $$;


--
-- Name: log_sign_in_session(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_sign_in_session() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_role text;
  v_email text;
  v_grants int;
  v_has_factor boolean;
begin
  begin
    if NEW.user_id is null then return NEW; end if;
    select p.role, p.email into v_role, v_email from public.profiles p where p.id = NEW.user_id;
    if v_role is null then return NEW; end if;
    select count(*) into v_grants from public.admin_grants g where g.email = v_email;
    -- students with no admin grant are not logged; everyone with an admin role or a grant is.
    if v_role = 'student' and v_grants = 0 then return NEW; end if;
    -- an account with a verified authenticator is logged only once the second step is done.
    select exists (
      select 1 from auth.mfa_factors f
      where f.user_id = NEW.user_id and f.factor_type = 'totp' and f.status = 'verified'
    ) into v_has_factor;
    -- aal is the enum auth.aal_level: comparing it with '' raises at plan time and the
    -- exception handler below would swallow it, so the trigger would never log.
    if v_has_factor and NEW.aal is distinct from 'aal2' then return NEW; end if;
    insert into public.admin_audit(actor, actor_email, action, target, detail)
    values (NEW.user_id, v_email, 'sign_in', 'admin panel',
            jsonb_build_object('role', v_role, 'grants', v_grants, 'session', NEW.id,
                               'aal', NEW.aal, 'ip', NEW.ip, 'ua', NEW.user_agent));
  exception when others then
    null;  -- a failed log write must never block the sign-in
  end;
  return NEW;
end $$;


--
-- Name: log_term_miss(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_term_miss(p_q text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare k text := lower(btrim(regexp_replace(coalesce(p_q,''), '\s+', ' ', 'g')));
begin
  if char_length(k) < 2 or char_length(k) > 60 then return; end if;
  if k ~ '[@/\\<>]' then return; end if;
  if not exists (select 1 from public.term_misses where q = k) and (select count(*) from public.term_misses) >= 3000 then return; end if;
  insert into public.term_misses(q) values (k)
  on conflict (q) do update set n = public.term_misses.n + 1, last_at = now();
end $$;


--
-- Name: login_guard_bump(text, integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.login_guard_bump(p_key text, p_cap integer, p_window_s integer, p_lock_s integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_now timestamptz := now();
    v_row public.login_guard;
begin
    if p_key is null or length(p_key) > 200 then return 0; end if;

    -- تنظيف قديم رخيص: صفوف ساكنة من أكتر من أسبوع
    delete from public.login_guard
     where window_start < v_now - interval '7 days'
       and (locked_until is null or locked_until < v_now);

    insert into public.login_guard(key) values (p_key) on conflict (key) do nothing;
    select * into v_row from public.login_guard where key = p_key for update;

    -- مقفول دلوقتي؟ رجّع المتبقي وما تزوّدش
    if v_row.locked_until is not null and v_row.locked_until > v_now then
        return ceil(extract(epoch from (v_row.locked_until - v_now)))::int;
    end if;

    -- النافذة خلصت: ابدأ واحدة جديدة
    if v_row.window_start < v_now - make_interval(secs => p_window_s) then
        v_row.fails := 0;
        v_row.window_start := v_now;
    end if;

    v_row.fails := v_row.fails + 1;

    if v_row.fails >= p_cap then
        update public.login_guard
           set fails = 0, window_start = v_now,
               locked_until = v_now + make_interval(secs => p_lock_s)
         where key = p_key;
        return p_lock_s;
    end if;

    update public.login_guard
       set fails = v_row.fails, window_start = v_row.window_start, locked_until = null
     where key = p_key;
    return 0;
end $$;


--
-- Name: login_guard_clear(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.login_guard_clear(p_key text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
  if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.login_guard where key = p_key;
end $$;


--
-- Name: login_guard_hit(text, integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.login_guard_hit(p_key text, p_cap integer, p_window_s integer, p_lock_s integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
  if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_cap < 1 or p_cap > 1000 or p_window_s < 60 or p_window_s > 86400 or p_lock_s < 1 or p_lock_s > 86400 then
    raise exception 'bad args';
  end if;
  return public.login_guard_bump(p_key, p_cap, p_window_s, p_lock_s);
end $$;


--
-- Name: login_guard_wait(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.login_guard_wait(p_key text) RETURNS integer
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    select coalesce(max(greatest(0, ceil(extract(epoch from (locked_until - now())))::int)), 0)
      from public.login_guard
     where key = p_key and locked_until is not null and locked_until > now();
$$;


--
-- Name: my_email(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_email() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select email from public.profiles where id = auth.uid() $$;


--
-- Name: my_faculty(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_faculty() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select nullif(trim(faculty), '') from public.profiles where id = auth.uid()
$$;


--
-- Name: my_scope(text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_scope(p_faculty text, p_department text, p_year smallint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.profiles
    where id = auth.uid() and status = 'active' and faculty = p_faculty and department = p_department and year = p_year)
$$;


--
-- Name: news_audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.news_audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'news.' || lower(tg_op), 'news ' || (r->>'id'),
          jsonb_build_object('title', r->'title', 'status', r->'status'));
  return coalesce(new, old);
end $$;


--
-- Name: news_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.news_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: notif_activity(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_activity() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if new.status = 'published' and coalesce(old.status,'') <> 'published' then
    perform public.notif_auto('activity.new', 'نشاط جديد: '||coalesce(new.title_ar, new.title_en, ''),
      '', '/activities', 'activities:'||new.id::text, new.faculty, null, null);
  end if;
  return new;
end $$;


--
-- Name: notif_alumni_new(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_alumni_new() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r record;
begin
  if new.status <> 'pending' then return new; end if;
  for r in
    select p.id from public.profiles p
     where p.role = 'admin'
        or exists (select 1 from public.admin_grants g
                    where lower(g.email) = lower(p.email)
                      and g.faculty = new.faculty
                      and g.scope = 'faculty' and g.perms = 'full')
  loop
    perform public.notif_user(r.id, 'alumni.signup', 'خريج جديد مستني الموافقة',
      coalesce(new.full_name, '') || ' سجّل في دليل الخريجين ومستني المراجعة.',
      '/admin', 'alumni.signup:' || new.id::text || ':' || r.id::text);
  end loop;
  return new;
end $$;


--
-- Name: notif_audience_count(text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_audience_count(p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS integer
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n integer;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  select count(*) into n
  from public.profiles p
  where p.role = 'student'
    and (p_faculty is null or p.faculty = p_faculty)
    and (p_department is null or p.department = p_department)
    and (p_year is null or p.year = p_year);
  return coalesce(n, 0);
end $$;


--
-- Name: notif_audit_auto(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_audit_auto() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  act text := 'notifications.auto';
  tgt text;
  d jsonb;
begin
  if coalesce(new.source, 'manual') = 'manual' then return new; end if;
  d := jsonb_build_object('id', new.id, 'title', new.title, 'source', new.source,
    'faculty', new.faculty, 'department', new.department, 'year', new.year,
    'event_key', new.event_key,
    'recipients', (select count(*) from public.profiles p where p.role = 'student'
      and (new.faculty is null or p.faculty = new.faculty)
      and (new.department is null or p.department = new.department)
      and (new.year is null or p.year = new.year)));
  tgt := 'notification ' || coalesce(new.id::text, '');
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (null, 'النظام', act, tgt, d);
  return new;
end $$;


--
-- Name: notif_auto(text, text, text, text, text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_auto(p_event text, p_title text, p_body text, p_link text, p_dedupe text, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare cap int; today int;
begin
  select daily_cap into cap from public.notify_settings where id;
  select count(*) into today from public.notifications n
   where n.source = 'auto' and n.created_at >= date_trunc('day', now())
     and coalesce(n.faculty,'') = coalesce(p_faculty,'')
     and coalesce(n.department,'') = coalesce(p_department,'')
     and coalesce(n.year::text,'') = coalesce(p_year::text,'');
  if today >= coalesce(cap, 5) then return; end if;
  insert into public.notifications(source, event_key, title, body, link, faculty, department, year, dedupe_key)
  values ('auto', p_event, p_title, coalesce(p_body,''), p_link, p_faculty, p_department, p_year, p_dedupe)
  on conflict (dedupe_key) do nothing;
end $$;


--
-- Name: notif_digest_ensure(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_digest_ensure() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare p public.profiles; s public.notify_settings; wk text; cnt int; firsts text; dk text;
begin
  select * into s from public.notify_settings where id;
  if not coalesce(s.digest_enabled, false) then return; end if;
  select * into p from public.profiles where id = auth.uid();
  if p.id is null then return; end if;
  wk := to_char(date_trunc('week', now()), 'IYYY-IW');
  dk := 'digest:'||wk||':'||coalesce(p.faculty,'')||':'||coalesce(p.department,'')||':'||coalesce(p.year::text,'');
  if exists (select 1 from public.notifications n where n.source = 'digest' and n.dedupe_key = dk) then return; end if;
  select count(*) into cnt from public.notifications n
   where n.source = 'auto' and n.status = 'live'
     and n.created_at >= date_trunc('week', now()) - interval '7 days'
     and n.created_at < date_trunc('week', now())
     and coalesce(n.faculty, p.faculty) = p.faculty
     and (n.department is null or n.department = p.department)
     and (n.year is null or n.year = p.year);
  if cnt = 0 then return; end if;
  select string_agg(t, ' · ') into firsts from (
    select distinct n.title as t from public.notifications n
     where n.source = 'auto' and n.status = 'live'
       and n.created_at >= date_trunc('week', now()) - interval '7 days'
       and n.created_at < date_trunc('week', now())
       and coalesce(n.faculty, p.faculty) = p.faculty
       and (n.department is null or n.department = p.department)
       and (n.year is null or n.year = p.year)
     order by 1 limit 3) q;
  insert into public.notifications(source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by)
  values ('digest', 'digest.weekly', 'ملخص الأسبوع',
          'نزل '||cnt||' تحديث في أسبوعك: '||coalesce(firsts,''), '/notifications',
          p.faculty, p.department, p.year, dk, null)
  on conflict (dedupe_key) do nothing;
end $$;


--
-- Name: notif_digest_run(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_digest_run(p_secret text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions'
    AS $$
declare s public.notify_settings; wk text; n integer := 0;
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  select * into s from public.notify_settings where notify_settings.id;
  if not coalesce(s.digest_enabled, false) then return 0; end if;
  wk := to_char(date_trunc('week', now()), 'IYYY-IW');
  insert into public.notifications(source, event_key, title, body, link, faculty, department, year, dedupe_key)
  select 'digest', 'digest.weekly', 'ملخص الأسبوع',
         'نزل ' || count(*) || ' تحديث في أسبوعك: ' || left(string_agg(title, ' · '), 300),
         '/notifications', faculty, department, year,
         'digest:' || wk || ':' || coalesce(faculty,'') || ':' || coalesce(department,'') || ':' || coalesce(year::text,'')
  from (
    select distinct title, faculty, department, year
    from public.notifications
    where source = 'auto' and status = 'live'
      and created_at >= date_trunc('week', now()) - interval '7 days'
      and created_at < date_trunc('week', now())
  ) x
  group by faculty, department, year
  on conflict (dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;


--
-- Name: notif_exam_ensure(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_exam_ensure() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  today_c date := (now() at time zone 'Africa/Cairo')::date;
  cfg public.notif_exam_settings;
  r record;
  days int;
  due_at timestamptz;
  lg text;
  ttl text;
  bdy text;
begin
  select * into cfg from public.notif_exam_settings where id;
  if cfg.id is null or not cfg.enabled then return; end if;
  for r in
    select s.id, s.faculty, s.department, s.year, s.track, s.course, s.exam_date, s.start_time, s.room
      from public.schedules s
     where s.sched_type = 'exam' and s.exam_date is not null
       and s.exam_date between today_c and today_c + 3
  loop
    days := r.exam_date - today_c;
    if days not in (1, 3) then continue; end if;
    due_at := ((r.exam_date - days)::timestamp + cfg.due_hour) at time zone 'Africa/Cairo';
    if now() < due_at then continue; end if;
    foreach lg in array array['ar','en'] loop
      if lg = 'ar' then
        ttl := case when days = 3 then 'امتحانك بعد ٣ أيام' else 'امتحانك بكرة' end;
        bdy := 'امتحان ' || r.course || case when days = 3 then ' يوم ' else ' بكرة ' end || to_char(r.exam_date, 'DD/MM/YYYY')
               || ' الساعة ' || substr(r.start_time::text, 1, 5) || coalesce(' في ' || r.room, '') || '. راجع من صفحة المادة.';
      else
        ttl := case when days = 3 then 'Exam in 3 days' else 'Exam tomorrow' end;
        bdy := r.course || case when days = 3 then ' exam in 3 days — ' else ' exam tomorrow — ' end || to_char(r.exam_date, 'DD/MM/YYYY')
               || ' at ' || substr(r.start_time::text, 1, 5) || coalesce(', ' || r.room, '') || '. Review from the course page.';
      end if;
      insert into public.notifications (source, event_key, title, body, link, faculty, department, year, track, lang, dedupe_key, created_by, created_at, pushed_at)
      values ('auto', 'exam', ttl, bdy, '/tools/schedule', r.faculty, r.department, r.year, r.track, lg,
              'exam:' || r.id || ':d' || days || ':' || lg, null, due_at, now())
      on conflict (dedupe_key) do nothing;
    end loop;
  end loop;
end $$;


--
-- Name: notif_exp_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_exp_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_state text; v_title text;
begin
  if new.status is not distinct from old.status then return new; end if;
  v_state := case new.status when 'published' then 'اتنشرت' when 'rejected' then 'اترفضت' else new.status end;
  v_title := case new.status when 'published' then 'تجربتك اتنشرت' when 'rejected' then 'تجربتك اترفضت' else 'تحديث على تجربتك' end;
  perform public.notif_user(
    new.user_id, 'experience', v_title,
    'تجربة «' || left(new.title, 60) || '» ' || v_state || '.',
    '/experiences',
    'exp:' || new.id::text || ':' || new.status
  );
  return new;
end $$;


--
-- Name: notif_feed(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_feed(p_limit integer DEFAULT 50) RETURNS TABLE(id bigint, created_at timestamp with time zone, source text, event_key text, title text, body text, link text, is_read boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  perform public.notif_digest_ensure();
  perform public.notif_weekly_ensure();
  perform public.notif_scheduled_ensure();
  perform public.notif_exam_ensure();
  return query
    select n.id, n.created_at, n.source, n.event_key, n.title, n.body, n.link,
           (r.user_id is not null) as is_read
    from public.notifications n
    left join public.notification_reads r on r.notification_id = n.id and r.user_id = auth.uid()
    where n.status = 'live' and public.notif_matches(n)
    order by n.created_at desc, n.id desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;


--
-- Name: notif_files(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_files() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if coalesce(new.status,'live') = 'live' then
    perform public.notif_auto('file.new', 'ملف جديد: '||coalesce(new.title,''),
      coalesce(new.course_code,'')||case when new.kind is null then '' else ' · '||new.kind end,
      null, 'file:'||new.id, new.faculty, new.department, new.year);
  end if;
  return new;
end $$;


--
-- Name: notif_mark_read(bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_mark_read(p_ids bigint[]) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare c int := 0;
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  insert into public.notification_reads(notification_id, user_id)
  select n.id, auth.uid() from public.notifications n
   where n.id = any(p_ids) and n.status = 'live' and public.notif_matches(n)
  on conflict do nothing;
  get diagnostics c = row_count;
  return c;
end $$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    source text NOT NULL,
    event_key text NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text,
    faculty text,
    department text,
    year smallint,
    track text,
    dedupe_key text,
    created_by uuid DEFAULT auth.uid(),
    status text DEFAULT 'live'::text NOT NULL,
    pushed_at timestamp with time zone,
    user_id uuid,
    push_attempts integer DEFAULT 0 NOT NULL,
    lang text,
    CONSTRAINT notifications_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT notifications_event_key_check CHECK (((char_length(event_key) >= 2) AND (char_length(event_key) <= 40))),
    CONSTRAINT notifications_lang_check CHECK (((lang IS NULL) OR (lang = ANY (ARRAY['ar'::text, 'en'::text])))),
    CONSTRAINT notifications_link_check CHECK (((link IS NULL) OR ((char_length(link) <= 200) AND (link ~~ '/%'::text)))),
    CONSTRAINT notifications_source_check CHECK ((source = ANY (ARRAY['manual'::text, 'auto'::text, 'digest'::text]))),
    CONSTRAINT notifications_status_check CHECK ((status = ANY (ARRAY['live'::text, 'deleted'::text]))),
    CONSTRAINT notifications_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 140)))
);


--
-- Name: notif_matches(public.notifications); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_matches(n public.notifications) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (n.user_id is null or n.user_id = p.id)
      and coalesce(n.faculty, p.faculty) = p.faculty
      and (n.department is null or n.department = p.department)
      and (n.year is null or n.year = p.year)
      and (n.track is null or n.track = coalesce(p.track, ''))
      and (n.lang is null or n.lang = coalesce(p.lang, 'ar'))
  );
$$;


--
-- Name: notif_program_open(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_program_open() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if new.is_open is true and coalesce(old.is_open, false) is not true then
    perform public.notif_auto('program.open', 'برنامج متميز اتفتح', new.program_id, null,
      'program:'||new.program_id||':open', null, null, null);
  end if;
  return new;
end $$;


--
-- Name: notif_req_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_req_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_decision text; v_target uuid;
begin
  if new.status is not distinct from old.status or new.status = 'pending' then return new; end if;
  v_decision := case new.status when 'approved' then 'اتوافق عليه' when 'rejected' then 'اترفض' else new.status end;

  perform public.notif_user(
    new.requested_by, 'admin_request',
    case new.status when 'approved' then 'طلبك اتوافق عليه' else 'طلبك اترفض' end,
    'طلب «' || case new.action when 'add' then 'إضافة مشرف' else 'إزالة مشرف' end || '» لـ' || new.target_email || ' ' || v_decision || '.',
    '/admin',
    'req:' || new.id::text || ':' || new.status
  );

  if new.status = 'approved' then
    select p.id into v_target from public.profiles p where lower(p.email) = lower(new.target_email) limit 1;
    if v_target is not null then
      perform public.notif_user(
        v_target, 'grant_change',
        case new.action when 'add' then 'اتضافت لك صلاحيات إشراف' else 'اتشالت صلاحياتك الإشرافية' end,
        'التغيير ده اتعمل من إدارة المنصة. لو مش متوقع، كلّم فريق المنصة.',
        '/admin',
        'grantchg:' || new.id::text
      );
    end if;
  end if;
  return new;
end $$;


--
-- Name: notif_scheduled_ensure(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_scheduled_ensure() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r public.scheduled_notifications; nid bigint;
begin
  for r in select * from public.scheduled_notifications
            where status = 'pending' and send_at <= now()
            order by send_at loop
    nid := null;
    insert into public.notifications (source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by, created_at, pushed_at)
    values ('manual', 'sched.' || r.id, r.title, r.body, r.link, r.faculty, r.department, r.year,
            'sched:' || r.id, r.created_by, r.send_at, now())
    on conflict (dedupe_key) do nothing
    returning id into nid;
    update public.scheduled_notifications
       set status = 'sent', sent_at = now(), sent_notification_id = coalesce(nid, sent_notification_id)
     where id = r.id;
  end loop;
end $$;


--
-- Name: notif_schedules(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_schedules() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare is_exam boolean := coalesce(new.sched_type,'') = 'exam';
begin
  if tg_op = 'INSERT' then
    perform public.notif_auto(case when is_exam then 'exam.new' else 'schedule.new' end,
      case when is_exam then 'جدول امتحانات جديد' else 'جدول دراسي جديد' end,
      coalesce(new.department,'')||' · '||coalesce(new.course,''),
      null, 'sched:'||new.id||':new', new.faculty, new.department, new.year);
  elsif tg_op = 'UPDATE' then
    if (old.start_time is distinct from new.start_time) or (old.end_time is distinct from new.end_time)
       or (old.day is distinct from new.day) or (old.exam_date is distinct from new.exam_date)
       or (old.course is distinct from new.course) or (old.room is distinct from new.room) then
      perform public.notif_auto(case when is_exam then 'exam.changed' else 'schedule.changed' end,
        case when is_exam then 'تغيّر في جدول الامتحانات' else 'تغيّر في الجدول الدراسي' end,
        coalesce(new.department,'')||' · '||coalesce(new.course,''),
        null, 'sched:'||new.id||':chg:'||extract(epoch from now())::bigint, new.faculty, new.department, new.year);
    end if;
  end if;
  return new;
end $$;


--
-- Name: notif_send(text, text, text, text, text, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_send(p_title text, p_body text, p_link text, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare new_id bigint;
begin
  /* SEC-010: كان بيقارن auth.uid() بـ UUID ثابت — أي حساب بيعرف الرقم ده كان بيبعت إشعارات.
     بقى نفس شرط السوبر في باقي النظام (aal2 + TOTP حديث). */
  if not public.is_super() then raise exception 'forbidden'; end if;
  if char_length(coalesce(trim(p_title),'')) < 2 then raise exception 'title_required'; end if;
  insert into public.notifications(source, event_key, title, body, link, faculty, department, year, created_by)
  values ('manual', 'manual.send', trim(p_title), coalesce(trim(p_body),''),
          case when p_link is null or trim(p_link) = '' then null else trim(p_link) end,
          nullif(trim(coalesce(p_faculty,'')),''), nullif(trim(coalesce(p_department,'')),''), p_year, auth.uid())
  returning id into new_id;
  return new_id;
end $$;


--
-- Name: notif_simple(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_simple() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare ev text; ttl text; lnk text; fac text; dep text; yr smallint;
begin
  if tg_table_name = 'scholarships' then
    ev := 'scholarship.new'; ttl := 'منحة جديدة: '||coalesce(new.ar, new.name, ''); lnk := '/scholarships';
  elsif tg_table_name = 'opportunities' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'opportunity.new'; ttl := 'فرصة جديدة: '||coalesce(new.title,''); lnk := '/opportunities';
  elsif tg_table_name = 'news' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'news.new'; ttl := 'خبر جديد: '||coalesce(new.title,''); lnk := '/news';
  elsif tg_table_name = 'research_resources' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'research.new'; ttl := 'مصدر جديد: '||coalesce(new.ar, new.name, ''); lnk := '/research';
  elsif tg_table_name = 'lab_sims' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'lab.new'; ttl := 'تجربة جديدة: '||coalesce(new.label,''); lnk := '/tools/lab';
  elsif tg_table_name = 'academic_courses' then
    ev := 'course.new'; ttl := 'مقرر جديد: '||coalesce(new.name,'');
    fac := new.faculty; dep := new.dept; yr := new.year;
  else
    return new;
  end if;
  perform public.notif_auto(ev, ttl, '', lnk, tg_table_name||':'||coalesce(new.id::text,'0'), fac, dep, yr);
  return new;
end $$;


--
-- Name: notif_sugg_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_sugg_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_user uuid := new.user_id;
  ar_old text;
  ar_new text;
  lnk text;
  nm text;
begin
  if new.status is not distinct from old.status then return new; end if;

  if tg_table_name = 'term_suggestions' then
    ar_old := case old.status when 'pending' then 'قيد المراجعة' when 'accepted' then 'مقبول' when 'rejected' then 'مرفوض' else old.status end;
    ar_new := case new.status when 'pending' then 'قيد المراجعة' when 'accepted' then 'مقبول' when 'rejected' then 'مرفوض' else new.status end;
    nm := coalesce(new.en, '');
    lnk := '/tools/dictionary';
  elsif tg_table_name = 'suggestions' then
    ar_old := case old.status when 'received' then 'وصل' when 'reviewing' then 'تحت المراجعة' when 'working' then 'جاري العمل عليه' when 'done' then 'تم' when 'closed' then 'مغلق' else old.status end;
    ar_new := case new.status when 'received' then 'وصل' when 'reviewing' then 'تحت المراجعة' when 'working' then 'جاري العمل عليه' when 'done' then 'تم' when 'closed' then 'مغلق' else new.status end;
    nm := coalesce(new.ref, '');
    lnk := '/suggestions';
  else
    ar_old := case old.status when 'new' then 'جديد' when 'approved' then 'مقبول' when 'rejected' then 'مرفوض' else old.status end;
    ar_new := case new.status when 'new' then 'جديد' when 'approved' then 'مقبول' when 'rejected' then 'مرفوض' else new.status end;
    nm := coalesce(new.text, '');
    lnk := '/tools/portfolio';
  end if;

  perform public.notif_user(
    v_user,
    'suggestion',
    'تحديث على اقتراحك',
    'اقتراح «' || left(nm, 60) || '» بقى: ' || ar_new || ' (كان: ' || ar_old || ').',
    lnk,
    'sugg:' || tg_table_name || ':' || new.id::text || ':' || new.status
  );
  return new;
end $$;


--
-- Name: notif_unread(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_unread() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare c int;
begin
  if auth.uid() is null then return 0; end if;
  perform public.notif_weekly_ensure();
  perform public.notif_scheduled_ensure();
  perform public.notif_exam_ensure();
  select count(*) into c from public.notifications n
   where n.status = 'live' and public.notif_matches(n)
     and not exists (select 1 from public.notification_reads r where r.notification_id = n.id and r.user_id = auth.uid());
  return c;
end $$;


--
-- Name: notif_user(uuid, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_user(p_user uuid, p_event text, p_title text, p_body text, p_link text, p_dedupe text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare today int;
begin
  if p_user is null then return; end if;
  select count(*) into today from public.notifications n
   where n.user_id = p_user and n.created_at >= date_trunc('day', now());
  if today >= 20 then return; end if;
  insert into public.notifications(source, event_key, title, body, link, user_id, dedupe_key)
  values ('auto', p_event, p_title, coalesce(p_body, ''), p_link, p_user, p_dedupe)
  on conflict (dedupe_key) do nothing;
end $$;


--
-- Name: notif_weekly_ensure(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_weekly_ensure() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare s public.weekly_notice; ln timestamp; d date; due_l timestamp; due_at timestamptz;
begin
  select * into s from public.weekly_notice where id;
  if s.id is null or not s.enabled then return; end if;
  ln := now() at time zone s.tz;
  d := ln::date - ((extract(isodow from ln)::int - s.weekday + 7) % 7);
  due_l := d + s.at_time;
  if due_l > ln then due_l := due_l - interval '7 days'; end if;
  due_at := due_l at time zone s.tz;
  if due_at < s.first_at then return; end if;
  insert into public.notifications (source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by, created_at, pushed_at)
  values ('manual', 'weekly.fixed', s.title, s.body, null, null, null, null,
          'weekly:' || to_char(due_l, 'YYYY-MM-DD'), null, due_at, now())
  on conflict (dedupe_key) do nothing;
end $$;


--
-- Name: notif_weekly_get(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_weekly_get() RETURNS TABLE(enabled boolean, title text, body text, link text, dow smallint, hour smallint, minute smallint, next_at timestamp with time zone, last_week text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare w public.notif_weekly; local_now timestamp; target timestamp; tz_offset interval;
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into w from public.notif_weekly where id = 1;
  local_now := now() at time zone 'Africa/Cairo';
  target := date_trunc('day', local_now) + make_interval(hours => w.hour, mins => w.minute);
  while extract(dow from target) <> w.dow or target <= local_now loop
    target := target + interval '1 day';
  end loop;
  tz_offset := (target at time zone 'Africa/Cairo') - target;
  return query select w.enabled, w.title, w.body, w.link, w.dow, w.hour, w.minute,
    (target - tz_offset) at time zone 'UTC',
    (select max(dedupe_key) from public.notifications where source='manual' and event_key='weekly');
end $$;


--
-- Name: notif_weekly_run(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_weekly_run() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  w public.notif_weekly;
  local_now timestamp;
  target timestamp;
  wk text;
  n int := 0;
begin
  select * into w from public.notif_weekly where id = 1;
  if not found or not w.enabled or btrim(w.title) = '' then return 0; end if;
  local_now := now() at time zone 'Africa/Cairo';
  target := date_trunc('day', local_now) + make_interval(hours => w.hour, mins => w.minute);
  /* Only the scheduled minute, with a short 30-minute catch-up, and never for a
     moment that had already passed when the setting was saved. */
  if local_now < target or local_now >= target + interval '30 minutes' then return 0; end if;
  if target <= (w.updated_at at time zone 'Africa/Cairo') then return 0; end if;
  wk := 'weekly-' || to_char(local_now, 'IYYY-"W"IW');
  insert into public.notifications (source, event_key, title, body, link, dedupe_key, status)
  values ('manual', 'weekly', w.title, w.body, nullif(btrim(w.link), ''), wk, 'live')
  on conflict (dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;


--
-- Name: notif_weekly_set(boolean, text, text, text, smallint, smallint, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notif_weekly_set(p_enabled boolean, p_title text, p_body text, p_link text, p_dow smallint, p_hour smallint, p_minute smallint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_enabled and btrim(coalesce(p_title,'')) = '' then raise exception 'title required' using errcode = '22023'; end if;
  if coalesce(p_dow,4) not between 0 and 6 or coalesce(p_hour,19) not between 0 and 23 or coalesce(p_minute,0) not between 0 and 59 then
    raise exception 'bad schedule' using errcode = '22023';
  end if;
  update public.notif_weekly set enabled = coalesce(p_enabled,false), title = btrim(coalesce(p_title,'')),
    body = coalesce(p_body,''), link = btrim(coalesce(p_link,'')), dow = coalesce(p_dow,4), hour = coalesce(p_hour,19),
    minute = coalesce(p_minute,0), updated_at = now() where id = 1;
end $$;


--
-- Name: opp_audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.opp_audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'opportunities.' || lower(tg_op), 'opportunity ' || (r->>'id'),
          jsonb_build_object('title', r->'title', 'status', r->'status'));
  return coalesce(new, old);
end $$;


--
-- Name: opp_state(date, date, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.opp_state(p_opens date, p_closes date, p_today date DEFAULT ((now() AT TIME ZONE 'Africa/Cairo'::text))::date) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
    select case
        when p_closes is not null and p_closes < p_today then 'closed'
        when p_opens is not null and p_opens > p_today then 'upcoming'
        when p_closes is null then 'review'
        when p_closes - p_today <= 7 then 'closing'
        else 'open'
    end;
$$;


--
-- Name: FUNCTION opp_state(p_opens date, p_closes date, p_today date); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.opp_state(p_opens date, p_closes date, p_today date) IS 'open / closing (7 days or fewer) / closed / upcoming / review. Cairo date unless a date is passed.';


--
-- Name: opp_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.opp_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: pf_clean_list(text[], integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pf_clean_list(p_in text[], p_max integer, p_len integer) RETURNS text[]
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select coalesce(array_agg(distinct x order by x), '{}')
  from (
    select btrim(v) as x
    from unnest(coalesce(p_in, '{}'::text[])) as v
    where char_length(btrim(coalesce(v, ''))) between 1 and p_len
    limit p_max
  ) s;
$$;


--
-- Name: pf_item_delete(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pf_item_delete(p_id bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  delete from public.portfolio_items where id = p_id and user_id = u;
  if not found then raise exception 'العنصر مش موجود أو مش بتاعك.' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true);
end $$;


--
-- Name: pf_item_save(bigint, text, text, text, text, date, date, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pf_item_save(p_id bigint, p_kind text, p_title text, p_org text, p_role text, p_start date, p_end date, p_desc text, p_link text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare
  u uuid := auth.uid();
  k text := lower(btrim(coalesce(p_kind, '')));
  t text := btrim(coalesce(p_title, ''));
  o text := nullif(btrim(coalesce(p_org, '')), '');
  r text := nullif(btrim(coalesce(p_role, '')), '');
  d text := nullif(btrim(coalesce(p_desc, '')), '');
  l text := nullif(btrim(coalesce(p_link, '')), '');
  rec public.portfolio_items;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if k not in ('course','certificate','project','research','volunteer','award','skill','work') then
    raise exception 'نوع العنصر غير معروف.' using errcode = '22023';
  end if;
  if char_length(t) < 2 or char_length(t) > 200 then raise exception 'العنوان لازم يكون من 2 لـ 200 حرف.' using errcode = '22023'; end if;
  if o is not null and char_length(o) > 200 then raise exception 'اسم الجهة أطول من 200 حرف.' using errcode = '22023'; end if;
  if r is not null and char_length(r) > 120 then raise exception 'الدور أطول من 120 حرف.' using errcode = '22023'; end if;
  if d is not null and char_length(d) > 2000 then raise exception 'الوصف أطول من 2000 حرف.' using errcode = '22023'; end if;
  if l is not null and (char_length(l) > 400 or l !~* '^https?://[^\s]+$') then
    raise exception 'اللينك لازم يبدأ بـ http:// أو https://' using errcode = '22023';
  end if;
  if p_start is not null and (p_start < date '1990-01-01' or p_start > (current_date + interval '6 years')::date) then
    raise exception 'تاريخ البداية غير منطقي.' using errcode = '22023';
  end if;
  if p_end is not null and (p_end < date '1990-01-01' or p_end > (current_date + interval '6 years')::date) then
    raise exception 'تاريخ النهاية غير منطقي.' using errcode = '22023';
  end if;
  if p_end is not null and p_start is not null and p_end < p_start then
    raise exception 'تاريخ النهاية قبل تاريخ البداية.' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.portfolio_items (user_id, kind, title, org, role, start_date, end_date, description, link)
    values (u, k, t, o, r, p_start, p_end, d, l)
    returning * into rec;
  else
    update public.portfolio_items
       set kind = k, title = t, org = o, role = r, start_date = p_start, end_date = p_end,
           description = d, link = l, updated_at = now()
     where id = p_id and user_id = u
     returning * into rec;
    if not found then raise exception 'العنصر مش موجود أو مش بتاعك.' using errcode = '42501'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', rec.id);
end $_$;


--
-- Name: pf_load(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pf_load() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  u uuid := auth.uid();
  pr public.portfolio_profile;
  items jsonb;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select * into pr from public.portfolio_profile where user_id = u;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', i.id, 'kind', i.kind, 'title', i.title, 'org', i.org, 'role', i.role,
           'start_date', i.start_date, 'end_date', i.end_date,
           'description', i.description, 'link', i.link, 'updated_at', i.updated_at
         ) order by i.start_date desc nulls last, i.id desc), '[]'::jsonb)
    into items
    from public.portfolio_items i where i.user_id = u;
  return jsonb_build_object(
    'profile', jsonb_build_object(
      'headline', pr.headline, 'summary', pr.summary,
      'skills', coalesce(to_jsonb(pr.skills), '[]'::jsonb),
      'interests', coalesce(to_jsonb(pr.interests), '[]'::jsonb),
      'goal', pr.goal, 'show_email', coalesce(pr.show_email, false), 'updated_at', pr.updated_at
    ),
    'items', items
  );
end $$;


--
-- Name: pf_profile_save(text, text, text[], text[], text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pf_profile_save(p_headline text, p_summary text, p_skills text[], p_interests text[], p_goal text, p_show_email boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  u uuid := auth.uid();
  h text := nullif(btrim(coalesce(p_headline, '')), '');
  s text := nullif(btrim(coalesce(p_summary, '')), '');
  g text := nullif(btrim(coalesce(p_goal, '')), '');
  sk text[] := public.pf_clean_list(p_skills, 40, 40);
  it text[] := public.pf_clean_list(p_interests, 20, 40);
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if h is not null and char_length(h) > 160 then raise exception 'العنوان المختصر أطول من 160 حرف.' using errcode = '22023'; end if;
  if s is not null and char_length(s) > 1200 then raise exception 'النبذة أطول من 1200 حرف.' using errcode = '22023'; end if;
  if g is not null and char_length(g) > 300 then raise exception 'الهدف أطول من 300 حرف.' using errcode = '22023'; end if;
  insert into public.portfolio_profile as pp (user_id, headline, summary, skills, interests, goal, show_email, updated_at)
  values (u, h, s, sk, it, g, coalesce(p_show_email, false), now())
  on conflict (user_id) do update
    set headline = excluded.headline, summary = excluded.summary, skills = excluded.skills,
        interests = excluded.interests, goal = excluded.goal, show_email = excluded.show_email, updated_at = now();
  return jsonb_build_object('ok', true, 'skills', to_jsonb(sk), 'interests', to_jsonb(it), 'show_email', coalesce(p_show_email, false));
end $$;


--
-- Name: profile_admin_set(uuid, text, text, smallint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_admin_set(p_profile_id uuid, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  s public.profiles;
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
begin
  select * into s from public.profiles where id = p_profile_id;
  if s.id is null then raise exception 'الطالب غير موجود' using errcode = '22023'; end if;
  if not (public.is_super() or public.is_faculty_admin(s.faculty)) then
    raise exception 'مالكش صلاحية على الكلية دي' using errcode = '42501';
  end if;
  if not public.has_tab('accounts') then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  update public.profiles set
    faculty = coalesce(v_fac, faculty), department = coalesce(v_dept, department),
    year = coalesce(p_year, year), track = coalesce(v_track, track)
  where id = p_profile_id;
  return (select jsonb_build_object('id', p.id, 'faculty', p.faculty, 'department', p.department,
            'year', p.year, 'track', p.track) from public.profiles p where p.id = p_profile_id);
end $$;


--
-- Name: profile_change_decide(bigint, boolean, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_change_decide(p_id bigint, p_approve boolean, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  r public.profile_change_requests;
  s public.profiles;
  u uuid := auth.uid();
begin
  select * into r from public.profile_change_requests where id = p_id for update;
  if r.id is null then raise exception 'الطلب غير موجود' using errcode = '22023'; end if;
  if r.status <> 'pending' then raise exception 'الطلب اتحسم قبل كده' using errcode = '22023'; end if;
  select * into s from public.profiles where id = r.profile_id;
  if not (public.is_super() or public.is_faculty_admin(s.faculty)) then
    raise exception 'مالكش صلاحية على الكلية دي' using errcode = '42501';
  end if;
  if p_approve then
    update public.profiles set
      faculty = coalesce(r.req_faculty, faculty), department = coalesce(r.req_department, department),
      year = coalesce(r.req_year, year), track = coalesce(r.req_track, track)
    where id = r.profile_id;
  end if;
  update public.profile_change_requests set
    status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = u, decided_at = now(), decision_note = left(coalesce(p_note,''), 500)
  where id = p_id;
  return jsonb_build_object('id', p_id, 'status', case when p_approve then 'approved' else 'rejected' end);
end $$;


--
-- Name: profile_change_list(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_change_list() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'profile_id', r.profile_id,
    'student_name', p.full_name, 'student_email', p.email,
    'faculty', p.faculty, 'department', p.department, 'year', p.year, 'track', p.track,
    'req_faculty', r.req_faculty, 'req_department', r.req_department, 'req_year', r.req_year,
    'req_track', r.req_track, 'note', r.note, 'status', r.status,
    'created_at', r.created_at, 'decision_note', r.decision_note) order by r.created_at desc), '[]'::jsonb)
  from public.profile_change_requests r join public.profiles p on p.id = r.profile_id
  where public.is_super() or public.is_faculty_admin(p.faculty)
$$;


--
-- Name: profile_change_request(text, text, smallint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_change_request(p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text, p_note text DEFAULT NULL::text) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  u uuid := auth.uid();
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_id bigint;
begin
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.status = 'active') then
    raise exception 'الحساب غير متاح' using errcode = '42501';
  end if;
  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  if v_fac is null and v_dept is null and p_year is null and v_track is null then
    raise exception 'مفيش تغيير مطلوب' using errcode = '22023';
  end if;
  if exists (select 1 from public.profile_change_requests r where r.profile_id = u and r.status = 'pending') then
    raise exception 'عندك طلب مفتوح بالفعل' using errcode = '22023';
  end if;
  insert into public.profile_change_requests (profile_id, req_faculty, req_department, req_year, req_track, note)
  values (u, v_fac, v_dept, p_year, v_track, left(coalesce(p_note,''), 500)) returning id into v_id;
  return v_id;
end $$;


--
-- Name: profile_save(text, text, text, smallint, text, text, text, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_save(p_full_name text DEFAULT NULL::text, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text, p_lang text DEFAULT NULL::text, p_avatar_path text DEFAULT NULL::text, p_clear text[] DEFAULT '{}'::text[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  u uuid := auth.uid();
  v_name text := nullif(btrim(coalesce(p_full_name,'')), '');
  v_fac text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_lang text := nullif(btrim(coalesce(p_lang,'')), '');
  v_av text := nullif(btrim(coalesce(p_avatar_path,'')), '');
  cur public.profiles;
begin
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  select * into cur from public.profiles p where p.id = u;
  if cur.id is null or cur.status <> 'active' then raise exception 'الحساب غير متاح' using errcode = '42501'; end if;

  if p_clear is not null and exists (select 1 from unnest(p_clear) k
     where k not in ('full_name','faculty','department','year','track','lang','avatar_path')) then
    raise exception 'طلب غير صالح' using errcode = '22023';
  end if;

  -- مسح البيانات الأكاديمية معناه إنه يقدر يعيد كتابتها من جديد، فممنوع على غير الأدمن.
  if p_clear is not null and p_clear && array['faculty','department','year','track']::text[]
     and not (public.is_super() or public.is_faculty_admin(cur.faculty)) then
    raise exception 'مش مسموح تمسح بياناتك الدراسية — ابعت طلب تغيير' using errcode = '42501';
  end if;

  if p_full_name is not null and (v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80
     or v_name ~ '[@<>/\\]' or v_name ~* 'https?:|www\.' or v_name ~ '[[:cntrl:]]') then
    raise exception 'الاسم غير مقبول' using errcode = '22023';
  end if;

  if v_fac is not null and not (v_fac = any (public.faculty_ids())) then
    raise exception 'الكلية غير معروفة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~* 'https?:|www\.' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~* 'https?:|www\.' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;
  if v_lang is not null and v_lang not in ('ar','en') then raise exception 'اللغة غير مقبولة' using errcode = '22023'; end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then raise exception 'السنة غير مقبولة' using errcode = '22023'; end if;
  if v_av is not null and (v_av not like u::text || '/%' or v_av ~ '\.\.' or v_av ~ '[[:cntrl:]]') then
    raise exception 'مسار الصورة غير مقبول' using errcode = '22023';
  end if;

    if v_fac is not null and cur.faculty is not null and v_fac <> cur.faculty then
      raise exception 'تغيير الكلية محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if v_dept is not null and cur.department is not null and v_dept <> cur.department then
      raise exception 'تغيير القسم محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if v_track is not null and cur.track is not null and v_track <> cur.track then
      raise exception 'تغيير الشعبة محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;
    if p_year is not null and cur.year is not null and p_year <> cur.year then
      raise exception 'تغيير السنة محتاج موافقة الكلية — اطلب تغيير من صفحة حسابك' using errcode = '42501';
    end if;

  update public.profiles set
    full_name = case when 'full_name' = any(p_clear) then null else coalesce(v_name, full_name) end,
    faculty = case when 'faculty' = any(p_clear) then null else coalesce(v_fac, faculty) end,
    department = case when 'department' = any(p_clear) then null else coalesce(v_dept, department) end,
    year = case when 'year' = any(p_clear) then null else coalesce(p_year, year) end,
    track = case when 'track' = any(p_clear) then null else coalesce(v_track, track) end,
    lang = case when 'lang' = any(p_clear) then null else coalesce(v_lang, lang) end,
    avatar_path = case when 'avatar_path' = any(p_clear) then null else coalesce(v_av, avatar_path) end
  where id = u;

  return (select jsonb_build_object('id', p.id, 'full_name', p.full_name, 'faculty', p.faculty,
            'department', p.department, 'year', p.year, 'track', p.track, 'lang', p.lang,
            'avatar_path', p.avatar_path) from public.profiles p where p.id = u);
end $$;


--
-- Name: profiles_audit_academic(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profiles_audit_academic() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if (old.faculty, old.department, old.year, old.track)
     is distinct from (new.faculty, new.department, new.year, new.track) then
    insert into public.admin_audit(actor, actor_email, action, target, detail)
    values (auth.uid(), (select p.email from public.profiles p where p.id = auth.uid()),
            'profiles.academic_change', 'profile ' || new.id,
            jsonb_build_object(
              'from', jsonb_build_object('faculty',old.faculty,'department',old.department,'year',old.year,'track',old.track),
              'to', jsonb_build_object('faculty',new.faculty,'department',new.department,'year',new.year,'track',new.track)));
  end if;
  return new;
end $$;


--
-- Name: profiles_guard_academic(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profiles_guard_academic() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
begin
  if new.faculty    is not distinct from old.faculty
     and new.department is not distinct from old.department
     and new.year     is not distinct from old.year
     and new.track    is not distinct from old.track then
    return new;
  end if;

  if v_uid is null then
    return new;
  end if;

  if public.is_super() or public.is_faculty_admin(old.faculty) then
    return new;
  end if;

  if v_uid = new.id
     and (old.faculty    is null or new.faculty    is not distinct from old.faculty)
     and (old.department is null or new.department is not distinct from old.department)
     and (old.year       is null or new.year       is not distinct from old.year)
     and (old.track      is null or new.track      is not distinct from old.track) then
    return new;
  end if;

  raise exception 'academic details can only be changed through a change request'
    using errcode = '42501';
end $$;


--
-- Name: profiles_guard_status_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profiles_guard_status_role() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_claims text := nullif(current_setting('request.jwt.claims', true), '');
  v_role   text;
begin
  if v_claims is not null then
    begin v_role := (v_claims::json ->> 'role'); exception when others then v_role := null; end;
  end if;
  v_role := coalesce(v_role, current_user);
  if v_role in ('service_role', 'postgres', 'supabase_admin', 'supabase_auth_admin') then return new; end if;
  if public.is_super() then return new; end if;
  if new.status is distinct from old.status then
    raise exception 'you are not allowed to change the status of an account' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    raise exception 'you are not allowed to change the role of an account' using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: promote_grant(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.promote_grant(p_grant_id bigint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare g public.admin_grants; ns text; nt text;
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط'; end if;
  select * into g from public.admin_grants where id = p_grant_id for update;
  if g.id is null then raise exception 'الصلاحية غير موجودة'; end if;
  if g.scope = 'cohort' then ns := 'track'; nt := g.track;
  elsif g.scope = 'track' then ns := 'faculty'; nt := null;
  else raise exception 'لا توجد ترقية أعلى من هذا المستوى بهذه الطريقة'; end if;
  if not exists (select 1 from public.admin_grants x where lower(x.email) = lower(g.email) and x.scope = ns and x.faculty = g.faculty
                 and x.category = g.category and x.track is not distinct from nt and x.year is null) then
    insert into public.admin_grants(email, scope, faculty, category, track, year, perms, created_by)
    values (g.email, ns, g.faculty, g.category, nt, null, 'full', auth.uid());
  end if;
  delete from public.admin_grants where id = g.id;
end $$;


--
-- Name: push_done(text, bigint, bigint[], bigint[], bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_done(p_secret text, p_notification_id bigint, p_ok bigint[] DEFAULT '{}'::bigint[], p_dead bigint[] DEFAULT '{}'::bigint[], p_gone bigint[] DEFAULT '{}'::bigint[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden';
  end if;

  update public.notifications
     set pushed_at = now(), push_attempts = push_attempts + 1
   where notifications.id = p_notification_id and notifications.pushed_at is null
     and coalesce(array_length(p_ok, 1), 0) > 0;

  update public.notifications
     set push_attempts = push_attempts + 1
   where notifications.id = p_notification_id and notifications.pushed_at is null;

  update public.notifications
     set pushed_at = now()
   where notifications.id = p_notification_id and notifications.pushed_at is null and notifications.push_attempts >= 5;

  delete from public.push_subscriptions where push_subscriptions.id = any(coalesce(p_gone, '{}'::bigint[]));

  update public.push_subscriptions set failed_count = push_subscriptions.failed_count + 1
   where push_subscriptions.id = any(coalesce(p_dead, '{}'::bigint[]));
  delete from public.push_subscriptions where push_subscriptions.failed_count >= 5;

  update public.push_subscriptions set last_ok_at = now(), failed_count = 0
   where push_subscriptions.id = any(coalesce(p_ok, '{}'::bigint[]));
end $$;


--
-- Name: push_pending(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_pending(p_secret text, p_limit integer DEFAULT 20) RETURNS TABLE(id bigint, title text, body text, link text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden';
  end if;
  return query
    select n.id, n.title, n.body, n.link
    from public.notifications n
    where n.status = 'live' and n.pushed_at is null and n.push_attempts < 5
    order by n.id
    limit greatest(1, least(coalesce(p_limit, 20), 100));
end $$;


--
-- Name: push_targets(text, bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_targets(p_secret text, p_notification_id bigint) RETURNS TABLE(sub_id bigint, endpoint text, p256dh text, auth_key text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_secret is null or coalesce((select ps.token_hash from public.push_secret ps where ps.id), '') <> encode(extensions.digest(p_secret,'sha256'),'hex') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select s.id, s.endpoint, s.p256dh, s.auth_key
    from public.notifications n
    join public.profiles pr on n.user_id is null or pr.id = n.user_id
    join public.push_subscriptions s on s.user_id = pr.id
    where n.id = p_notification_id
      and n.status = 'live'
      and pr.status = 'active'
      and s.failed_count < 5
      and (n.faculty is null or pr.faculty = n.faculty)
      and (n.department is null or pr.department = n.department)
      and (n.year is null or pr.year = n.year)
      and (n.track is null or pr.track = n.track)
      and (n.user_id is not null or (
        n.event_key not in ('suggestion','push.canary')
        and n.event_key not like 'private.%'
        and n.event_key not like 'push.canary.%'
      ));
end $$;


--
-- Name: rate_cleanup(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rate_cleanup() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE removed integer;
BEGIN
    UPDATE public.rate_buckets b
       SET hits = COALESCE((SELECT array_agg(h) FROM unnest(b.hits) AS h WHERE h > now() - interval '24 hours'), '{}'::timestamptz[])
     WHERE cardinality(b.hits) > 0;

    DELETE FROM public.rate_buckets WHERE cardinality(hits) = 0;
    GET DIAGNOSTICS removed = ROW_COUNT;
    RETURN removed;
END $$;


--
-- Name: rate_hit(text, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rate_hit(p_key text, p_cap integer, p_window_ms integer) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions'
    AS $$
declare
  v_now timestamptz := now();
  v_hits timestamptz[];
  v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json->>'x-azu-rl';
begin
  if v_hdr is null or encode(digest(v_hdr,'sha256'),'hex') <> (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_cap < 1 or p_cap > 100000 or p_window_ms < 1000 or p_window_ms > 86400000 or length(p_key) > 200 then
    raise exception 'bad args';
  end if;
  insert into rate_buckets(key, hits) values (p_key, '{}') on conflict (key) do nothing;
  select hits into v_hits from rate_buckets where key = p_key for update;
  v_hits := array(select h from unnest(coalesce(v_hits, '{}')) as h where v_now - h < (p_window_ms || ' milliseconds')::interval);
  if coalesce(array_length(v_hits, 1), 0) >= p_cap then
    update rate_buckets set hits = v_hits where key = p_key;
    return true;
  end if;
  update rate_buckets set hits = v_hits || v_now where key = p_key;
  return false;
end $$;


--
-- Name: reject_request(bigint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reject_request(p_id bigint, p_note text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط'; end if;
  update public.admin_requests set status='rejected', decided_by=auth.uid(), decided_at=now(), note=p_note
  where id = p_id and status = 'pending';
  if not found then raise exception 'الطلب غير موجود أو تم البت فيه'; end if;
end $$;


--
-- Name: request_grant_add(text, text, text, text, text, smallint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.request_grant_add(p_email text, p_scope text, p_faculty text, p_category text, p_track text, p_year smallint, p_perms text) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare rid bigint; em text := lower(trim(p_email));
begin
  if p_scope = 'faculty' then
    raise exception 'إضافة مشرف على مستوى الكلية من اختصاص السوبر أدمن فقط';
  end if;
  if public.is_faculty_admin(p_faculty) then
    null;
  elsif p_scope = 'cohort' and public.is_track_admin(p_faculty, p_category, p_track) then
    null;
  else
    raise exception 'ليست لديك صلاحية على هذا النطاق';
  end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'البريد غير صالح'; end if;
  if p_track is null or (p_scope = 'cohort' and p_year is null) or (p_scope = 'track' and p_year is not null) then
    raise exception 'بيانات النطاق ناقصة أو غير صحيحة';
  end if;
  if exists (select 1 from public.admin_grants g where lower(g.email)=em and g.scope=p_scope and g.faculty=p_faculty
             and g.category=coalesce(p_category,'basic') and g.track is not distinct from p_track and g.year is not distinct from p_year) then
    raise exception 'هذا المشرف موجود بالفعل في هذا النطاق';
  end if;
  if exists (select 1 from public.admin_requests r where r.status='pending' and r.action='add' and r.target_email=em and r.scope=p_scope
             and r.faculty=p_faculty and r.category=coalesce(p_category,'basic') and r.track is not distinct from p_track and r.year is not distinct from p_year) then
    raise exception 'يوجد طلب معلّق لنفس الإضافة';
  end if;
  insert into public.admin_requests(action,target_email,scope,faculty,category,track,year,perms,requested_by)
  values ('add', em, p_scope, p_faculty, coalesce(p_category,'basic'), p_track, p_year, p_perms, auth.uid())
  returning id into rid;
  return rid;
end $_$;


--
-- Name: request_grant_remove(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.request_grant_remove(p_grant_id bigint) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare g public.admin_grants; rid bigint;
begin
  select * into g from public.admin_grants where id = p_grant_id;
  if g.id is null then raise exception 'المشرف غير موجود'; end if;
  if g.scope = 'faculty' then
    raise exception 'إزالة مشرف كلية من اختصاص السوبر أدمن فقط';
  end if;
  if public.is_faculty_admin(g.faculty) then
    null;
  elsif g.scope = 'cohort' and public.is_track_admin(g.faculty, g.category, g.track) then
    null;
  else
    raise exception 'ليست لديك صلاحية على هذا المشرف';
  end if;
  if exists (select 1 from public.admin_requests r where r.status='pending' and r.action='remove' and r.grant_id = g.id) then
    raise exception 'يوجد طلب إزالة معلّق لهذا المشرف';
  end if;
  insert into public.admin_requests(action,target_email,scope,faculty,category,track,year,perms,grant_id,requested_by)
  values ('remove', g.email, g.scope, g.faculty, g.category, g.track, g.year, g.perms, g.id, auth.uid())
  returning id into rid;
  return rid;
end $$;


--
-- Name: requester_may(uuid, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.requester_may(p_requester uuid, p_scope text, p_faculty text, p_category text, p_track text, p_grant_scope text DEFAULT NULL::text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles p join public.admin_grants g on lower(g.email) = lower(p.email)
    where p.id = p_requester and g.faculty = p_faculty and g.perms = 'full'
      and ( g.scope = 'faculty'
         or (g.scope = 'track' and p_scope = 'cohort' and g.category = coalesce(p_category,'basic') and g.track = p_track) )
  )
$$;


--
-- Name: rescat_audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rescat_audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'rescat.' || lower(tg_op), 'category ' || (r->>'id'),
          jsonb_build_object('ar', r->'ar', 'icon', r->'icon', 'pos', r->'pos'));
  return coalesce(new, old);
end $$;


--
-- Name: save_pending_profile(text, text, text, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.save_pending_profile(p_email text, p_faculty text, p_department text, p_year integer, p_track text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_track text := btrim(coalesce(p_track, ''));
    v_ip    text := 'unknown';
    v_hits  int;
    v_hdr   text;
begin
    -- email shape only; the address itself is proven later by the confirmation email
    if length(v_email) > 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
        raise exception 'invalid email' using errcode = '22023';
    end if;

    -- the caller's address, as Supabase forwards it
    begin
        v_hdr := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
        if btrim(split_part(v_hdr, ',', 1)) <> '' then
            v_ip := btrim(split_part(v_hdr, ',', 1));
        end if;
    exception when others then
        v_ip := 'unknown';
    end;

    -- housekeeping: expired rows and log lines older than a day
    delete from public.pending_profiles       where expires_at < now();
    delete from public.pending_profile_writes where at < now() - interval '1 day';

    -- rate limits, per email and per IP
    select count(*) into v_hits from public.pending_profile_writes
     where email = v_email and at > now() - interval '1 hour';
    if v_hits >= 10 then
        raise exception 'too many attempts for this email' using errcode = '53400';
    end if;
    select count(*) into v_hits from public.pending_profile_writes
     where ip = v_ip and at > now() - interval '1 hour';
    if v_hits >= 30 then
        raise exception 'too many attempts from this address' using errcode = '53400';
    end if;

    -- every value must be one of the approved combinations
    if not exists (
        select 1 from public.profile_scopes s
         where s.faculty = p_faculty and s.department = p_department
           and s.year = p_year and s.track = v_track
    ) then
        raise exception 'value not allowed' using errcode = '22023';
    end if;

    insert into public.pending_profile_writes (email, ip) values (v_email, v_ip);

    insert into public.pending_profiles (email, faculty, department, year, track)
    values (v_email, p_faculty, p_department, p_year, v_track)
    on conflict (email) do update
       set faculty    = excluded.faculty,
           department = excluded.department,
           year       = excluded.year,
           track      = excluded.track,
           expires_at = now() + interval '14 days';
end $_$;


--
-- Name: sch_audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sch_audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'scholarships.' || lower(tg_op), 'scholarship ' || (r->>'id'),
          jsonb_build_object('name', r->'name', 'pub', r->'pub'));
  return coalesce(new, old);
end $$;


--
-- Name: sch_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sch_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: session_touch(uuid, uuid, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.session_touch(p_session uuid, p_user uuid, p_idle_days integer, p_max_days integer) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
    v_row public.session_activity;
    v_now timestamptz := now();
    v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-azu-rl';
begin
    if v_hdr is null or encode(extensions.digest(v_hdr, 'sha256'), 'hex') <> (select token_hash from public.rate_secret where id = 1) then
        raise exception 'forbidden' using errcode = '42501';
    end if;
    if p_session is null or p_user is null then return 'ok'; end if;
    if p_idle_days < 1 or p_idle_days > 365 or p_max_days < 1 or p_max_days > 3650 then
        raise exception 'bad args';
    end if;

    -- تنظيف قديم رخيص
    delete from public.session_activity where last_seen < v_now - interval '400 days';

    select * into v_row from public.session_activity where session_id = p_session;
    if not found then
        insert into public.session_activity(session_id, user_id) values (p_session, p_user)
        on conflict (session_id) do nothing;
        return 'ok';
    end if;

    if v_now - v_row.last_seen > make_interval(days => p_idle_days) then
        delete from public.session_activity where session_id = p_session;
        return 'idle';
    end if;

    if v_now - v_row.first_seen > make_interval(days => p_max_days) then
        delete from public.session_activity where session_id = p_session;
        return 'max';
    end if;

    update public.session_activity set last_seen = v_now, user_id = p_user where session_id = p_session;
    return 'ok';
end $$;


--
-- Name: set_super(text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_super(p_email text, p_on boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare t public.profiles;
begin
  if not public.is_root() then raise exception 'هذا الإجراء للسوبر أدمن الأساسي فقط'; end if;
  if not public.has_tab('admins') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into t from public.profiles where lower(email) = lower(trim(p_email));
  if t.id is null then raise exception 'لا يوجد حساب بهذا البريد. يجب أن يسجّل أولًا.'; end if;
  if exists(select 1 from public.root_admins where user_id = t.id) then
    raise exception 'لا يمكن تغيير صلاحية السوبر أدمن الأساسي';
  end if;
  update public.profiles set role = case when p_on then 'admin' else 'student' end where id = t.id;
end $$;


--
-- Name: student_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_count() RETURNS bigint
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select count(*)::bigint from public.profiles $$;


--
-- Name: study_admin_board(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_admin_board() RETURNS TABLE(user_id uuid, name text, total_minutes bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select b.user_id, coalesce(public.study_name_of(b.user_id), b.nickname), coalesce((select sum(d.seconds) from public.study_daily d where d.user_id = b.user_id), 0) / 60
    from public.study_board b order by 3 desc, 2 limit 500;
end $$;


--
-- Name: study_admin_remove(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_admin_remove(p_nick text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.study_board where lower(nickname) = lower(btrim(p_nick));
  get diagnostics n = row_count;
  return n;
end $$;


--
-- Name: study_admin_remove_user(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_admin_remove_user(p_user uuid) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n int;
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  if not public.has_tab('community') then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.study_board where user_id = p_user;
  get diagnostics n = row_count; return n;
end $$;


--
-- Name: study_is_moderator(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_is_moderator() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.is_root()
$$;


--
-- Name: study_join(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_join(p_nick text DEFAULT NULL::text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n text;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  n := public.study_name_of(auth.uid());
  if n is null or char_length(n) < 2 then raise exception 'اكتب اسمك الكامل في صفحة حسابك أولًا ثم انضم للسباق'; end if;
  if n ~ '[@<>/\\]' or n ~* 'https?:|www\.' then raise exception 'اسم حسابك فيه رموز أو روابط غير مقبولة. عدّله من صفحة حسابك ثم انضم'; end if;
  insert into public.study_board(user_id, nickname) values (auth.uid(), n)
  on conflict (user_id) do update set nickname = excluded.nickname;
  return n;
end $$;


--
-- Name: study_leaderboard(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_leaderboard(p_period text) RETURNS TABLE(rank bigint, nickname text, minutes bigint, is_me boolean)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  return query
  with t as (
    select b.user_id, coalesce(public.study_name_of(b.user_id), b.nickname) as nm, coalesce(sum(d.seconds) filter (where p_period = 'all' or d.day >= wk), 0) / 60 as m
    from public.study_board b left join public.study_daily d on d.user_id = b.user_id group by b.user_id, b.nickname
  ), r as (select t.user_id, t.nm, t.m, rank() over (order by t.m desc) rk from t where t.m > 0 or t.user_id = auth.uid())
  select r.rk, r.nm, r.m::bigint, (r.user_id = auth.uid()) from r where r.rk <= 20 or r.user_id = auth.uid() order by r.rk, r.nm;
end $$;


--
-- Name: study_leave(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_leave() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  delete from public.study_board where user_id = auth.uid(); -- cascades to active + daily
end $$;


--
-- Name: study_me(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_me() RETURNS TABLE(joined boolean, nickname text, week_minutes bigint, total_minutes bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare today date := (now() at time zone 'Africa/Cairo')::date; wk date; nk text;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  wk := today - ((extract(dow from today)::int + 1) % 7);
  select coalesce(public.study_name_of(b.user_id), b.nickname) into nk from public.study_board b where b.user_id = auth.uid();
  return query select nk is not null, nk,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid() and day >= wk), 0) / 60,
    coalesce((select sum(seconds) from public.study_daily where user_id = auth.uid()), 0) / 60;
end $$;


--
-- Name: study_name_of(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_name_of(p_user uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select nullif(left(btrim(regexp_replace(coalesce(p.full_name, ''), '\s+', ' ', 'g')), 100), '') from public.profiles p where p.id = p_user
$$;


--
-- Name: study_start(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_start(p_seconds integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.study_board where user_id = auth.uid()) then raise exception 'انضم للسباق الأول' using errcode = '42501'; end if;
  insert into public.study_active(user_id, started_at, planned_seconds) values (auth.uid(), now(), least(7200, greatest(60, coalesce(p_seconds, 1500))))
  on conflict (user_id) do update set started_at = now(), planned_seconds = excluded.planned_seconds; -- an unfinished segment earns nothing
end $$;


--
-- Name: study_stop(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_stop() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.study_active; secs int; d date := (now() at time zone 'Africa/Cairo')::date; have int; room int;
begin
  if auth.uid() is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  delete from public.study_active where user_id = auth.uid() returning * into a;
  if a.user_id is null then return 0; end if;
  secs := least(a.planned_seconds, floor(extract(epoch from (now() - a.started_at)))::int);
  select coalesce(seconds, 0) into have from public.study_daily where user_id = auth.uid() and day = d;
  room := greatest(0, 57600 - coalesce(have, 0));
  secs := least(secs, room);
  if secs <= 0 then return 0; end if;
  insert into public.study_daily(user_id, day, seconds) values (auth.uid(), d, secs)
  on conflict (user_id, day) do update set seconds = public.study_daily.seconds + excluded.seconds;
  return secs;
end $$;


--
-- Name: submit_agent_feedback(text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.submit_agent_feedback(p_rating text, p_question text, p_answer text, p_comment text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions'
    AS $$
declare v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json->>'x-azu-rl';
begin
  if v_hdr is null or encode(digest(v_hdr,'sha256'),'hex') is distinct from (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.agent_feedback(rating, question, answer, comment)
  values (p_rating, left(p_question, 600), left(p_answer, 4000), left(p_comment, 600));
end $$;


--
-- Name: sugg_submit(text, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sugg_submit(p_title text, p_category text, p_target_section text, p_description text, p_attachment_key text, p_contact_name text, p_contact_email text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); r text; i int;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تبعت مقترحك.' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = u and faculty is not null and department is not null and year is not null) then
    raise exception 'كمّل بياناتك الدراسية من صفحة حسابك الأول عشان تقدر تبعت مقترح.' using errcode = '42501';
  end if;
  if (select count(*) from public.suggestions where user_id = u and created_at > now() - interval '1 day') >= 5 then
    raise exception 'وصلت للحد اليومي (5 رسائل). جرّب بكرة.' using errcode = '42501';
  end if;
  for i in 1..10 loop
    r := 'AZS-' || upper(substr(md5(random()::text || clock_timestamp()::text || u::text), 1, 6));
    begin
      insert into public.suggestions (ref, title, category, target_section, description, attachment_key, user_id, contact_name, contact_email)
      values (r, btrim(p_title), p_category, btrim(p_target_section), btrim(p_description), p_attachment_key, u, btrim(p_contact_name), lower(btrim(p_contact_email)));
      insert into public.suggestion_status_history (suggestion_id, status, changed_by)
        select id, 'received', u from public.suggestions where ref = r;
      return r;
    exception when unique_violation then continue;
    end;
  end loop;
  raise exception 'حدث خطأ. أعد المحاولة.' using errcode = 'XX000';
end $$;


--
-- Name: sugg_track(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sugg_track(p_ref text) RETURNS TABLE(title text, category text, status text, created_at timestamp with time zone, history jsonb)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  return query
    select s.title, s.category, s.status, s.created_at,
      (select jsonb_agg(jsonb_build_object('status', h.status, 'at', h.created_at) order by h.created_at)
       from public.suggestion_status_history h where h.suggestion_id = s.id)
    from public.suggestions s where s.ref = upper(btrim(p_ref)) and not s.archived;
  if not found then raise exception 'الرقم المرجعي غير موجود.' using errcode = '22023'; end if;
end $$;


--
-- Name: suggestions_status_log(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.suggestions_status_log() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if new.status is distinct from old.status then
    insert into public.suggestion_status_history (suggestion_id, status, changed_by) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;


--
-- Name: suggestions_touch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.suggestions_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin new.updated_at := now(); return new; end $$;


--
-- Name: switch_on(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.switch_on(p_key text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce((select enabled from public.site_switches where key = p_key), false)
$$;


--
-- Name: term_answer(integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_answer(p_term integer, p_choice integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me uuid := auth.uid(); ok boolean; st smallint; nxt date; pts smallint := 0;
begin
    if me is null then raise exception 'auth_required'; end if;
    ok := (p_choice = p_term);
    select stage into st from public.term_srs where user_id = me and term_id = p_term;
    st := coalesce(st, 0);
    /* ١٠ نقط صح، ٢ نقط لو حاول وغلط — النقط ماتضيعش أبدًا. */
    pts := case when ok then 10 else 2 end;
    st := case when ok then least(st + 1, 4) else 0 end;
    nxt := current_date + (array[1,3,7,21,45])[st + 1];
    insert into public.term_srs(user_id, term_id, stage, due_on, asked, correct, answered_at)
    values (me, p_term, st, nxt, 1, case when ok then 1 else 0 end, now())
    on conflict (user_id, term_id) do update
       set stage = excluded.stage, due_on = excluded.due_on,
           asked = public.term_srs.asked + 1,
           correct = public.term_srs.correct + excluded.correct,
           answered_at = now();
    insert into public.term_answers(user_id, term_id, correct, points) values (me, p_term, ok, pts);
    return jsonb_build_object('correct', ok, 'points', pts,
        'total', (select coalesce(sum(points),0) from public.term_answers where user_id = me));
end $$;


--
-- Name: term_board(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_board(p_period text DEFAULT 'week'::text, p_limit integer DEFAULT 20) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me uuid := auth.uid(); wk timestamptz := public.term_week_start();
begin
    if me is null then raise exception 'auth_required'; end if;
    return coalesce((
        select jsonb_agg(jsonb_build_object('name', x.name, 'points', x.points, 'me', x.id = me) order by x.points desc, x.name)
          from (
            select p.id, coalesce(nullif(trim(p.full_name), ''), '—') as name,
                   coalesce(sum(a.points) filter (where p_period <> 'week' or a.answered_at >= wk), 0)::int as points
              from public.term_answers a
              join public.profiles p on p.id = a.user_id
             where (p_period <> 'week' or a.answered_at >= wk)
             group by p.id, p.full_name
             having coalesce(sum(a.points) filter (where p_period <> 'week' or a.answered_at >= wk), 0) > 0
             order by points desc, name
             limit greatest(1, least(coalesce(p_limit, 20), 100))
          ) x
    ), '[]'::jsonb);
end $$;


--
-- Name: term_notify_run(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_notify_run(p_secret text, p_max integer DEFAULT 500) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare cap int; sent int := 0; r record; today_cnt int;
begin
    /* sha256() من pg_catalog: مش محتاجين امتداد pgcrypto، وموجود في كل نسخ Postgres. */
    if p_secret is null or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
        raise exception 'forbidden';
    end if;
    select daily_cap into cap from public.notify_settings where id;
    cap := coalesce(cap, 5);

    for r in
        with cand as (
            select a.user_id,
                   max(a.answered_at) as last_answer,
                   (select max(n.created_at) from public.notifications n
                     where n.user_id = a.user_id and n.event_key = 'term.review') as last_sent,
                   (select count(*) from public.notifications n
                     where n.user_id = a.user_id and n.event_key = 'term.review'
                       and n.created_at >= now() - interval '7 days') as week_sent
              from public.term_answers a
             group by a.user_id
        )
        select c.user_id, c.last_answer, c.last_sent, c.week_sent, p.faculty, p.department, p.year
          from cand c
          join public.profiles p on p.id = c.user_id
         /* اللي تجاهل آخر إشعار مالوش إشعار تاني */
         where (c.last_sent is null or c.last_answer > c.last_sent)
           /* ٣ في الأسبوع بالكتير، وبفاصل ٤٨ ساعة على الأقل */
           and c.week_sent < 3
           and (c.last_sent is null or c.last_sent < now() - interval '48 hours')
           /* لازم يكون فيه حاجة نسأله عنها: مصطلح مستحق أو مصطلح لسه ماشافهوش */
           and (exists (select 1 from public.term_srs s
                         where s.user_id = c.user_id and s.due_on <= current_date)
                or exists (select 1 from public.site_dict d
                            where d.status = 'live'
                              and not exists (select 1 from public.term_srs s2
                                               where s2.user_id = c.user_id and s2.term_id = d.id)))
         order by c.last_answer asc
         limit greatest(1, least(coalesce(p_max, 500), 2000))
    loop
        select count(*) into today_cnt
          from public.notifications n
         where n.status = 'live'
           and n.created_at >= date_trunc('day', now())
           and (n.user_id = r.user_id
                or (n.user_id is null
                    and coalesce(n.faculty, r.faculty) = r.faculty
                    and (n.department is null or n.department = r.department)
                    and (n.year is null or n.year = r.year)));
        continue when today_cnt >= cap;

        insert into public.notifications(source, event_key, title, body, link, user_id, dedupe_key, created_by)
        values ('auto', 'term.review',
                'سؤال مصطلح مستني إجابتك · A term question is waiting',
                'جاوب سؤال النهاردة من معجم المنصة واكسب ١٠ نقط · Answer today''s term question and earn 10 points',
                '/review', r.user_id,
                'term:' || r.user_id::text || ':' || to_char(now(), 'IYYY-IW') || ':' || r.week_sent,
                null)
        on conflict (dedupe_key) do nothing;
        if found then sent := sent + 1; end if;
    end loop;
    return sent;
end $$;


--
-- Name: term_points_me(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_points_me() RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    select jsonb_build_object(
        'total', coalesce(sum(points), 0),
        'answered', count(*),
        'correct', count(*) filter (where correct),
        'week', coalesce(sum(points) filter (where answered_at >= public.term_week_start()), 0))
      from public.term_answers where user_id = auth.uid();
$$;


--
-- Name: term_question_next(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_question_next() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me public.profiles; row public.site_dict; alt jsonb;
begin
    if auth.uid() is null then raise exception 'auth_required'; end if;
    select * into me from public.profiles where id = auth.uid();
    if me.id is null then raise exception 'profile_required'; end if;

    /* الأولوية لمصطلحات مجال/مادة قسم الطالب، ولو مفيش تطابق نرجع للمعجم كله. */
    select d.* into row
      from public.site_dict d
      left join public.term_srs s on s.term_id = d.id and s.user_id = me.id
     where coalesce(s.due_on, current_date) <= current_date
       and (d.area ilike '%' || coalesce(me.department,'') || '%' or d.subject ilike '%' || coalesce(me.department,'') || '%')
     order by coalesce(s.asked, 0) asc, coalesce(s.due_on, current_date) asc, d.pos asc
     limit 1;
    if row.id is null then
        select d.* into row
          from public.site_dict d
          left join public.term_srs s on s.term_id = d.id and s.user_id = me.id
         where coalesce(s.due_on, current_date) <= current_date
         order by coalesce(s.asked, 0) asc, coalesce(s.due_on, current_date) asc, d.pos asc
         limit 1;
    end if;
    if row.id is null then return null; end if;

    /* ثلاثة اختيارات: المصطلح الصح + اتنين من نفس المجال لو أمكن. */
    select jsonb_agg(x) into alt from (
        select jsonb_build_object('id', o.id, 'ar', o.ar, 'en', o.en) as x
          from public.site_dict o
         where o.id <> row.id
         order by (o.area = row.area) desc, o.pos asc
         limit 2
    ) q;

    insert into public.term_srs(user_id, term_id, stage, due_on, asked)
    values (me.id, row.id, 0, current_date, 0)
    on conflict (user_id, term_id) do nothing;

    return jsonb_build_object(
        'term_id', row.id, 'en', row.en, 'ar', row.ar, 'def', row.def,
        'subject', row.subject, 'area', row.area, 'options', coalesce(alt, '[]'::jsonb));
end $$;


--
-- Name: term_reports_limit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_reports_limit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if (select count(*) from public.term_reports where user_id = new.user_id and status = 'open') >= 20 then
    raise exception 'وصلت للحد الأقصى من البلاغات المفتوحة (20)';
  end if;
  new.status := 'open';
  return new;
end $$;


--
-- Name: term_suggestions_limit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_suggestions_limit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if (select count(*) from public.term_suggestions where user_id = new.user_id and status = 'pending') >= 10 then
    raise exception 'وصلت للحد الأقصى من الاقتراحات المعلقة (10)';
  end if;
  new.status := 'pending'; new.reviewed_by := null; new.reviewed_at := null;
  return new;
end $$;


--
-- Name: term_week_start(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.term_week_start() RETURNS timestamp with time zone
    LANGUAGE sql STABLE
    AS $$
    select ((date_trunc('week', (now() at time zone 'Africa/Cairo') - interval '2 days') + interval '2 days')
            at time zone 'Africa/Cairo');
$$;


--
-- Name: yt_announce(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_announce(p_label text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); lab text := coalesce(nullif(btrim(coalesce(p_label, '')), ''), 'العام الدراسي الجديد'); c public.yt_cycles; nid bigint;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  if exists (select 1 from public.yt_cycles where status in ('announced', 'executed')) then
    raise exception 'فيه دورة مفتوحة بالفعل. اقفلها الأول (تنفيذ أو تراجع) قبل إعلان جديد.' using errcode = '22023';
  end if;
  insert into public.yt_cycles (label, status, created_by, announced_at) values (lab, 'announced', u, now()) returning * into c;
  insert into public.notifications (source, event_key, title, body, link, dedupe_key, created_by)
  values ('auto', 'year.transfer', 'بدأ العام الدراسي الجديد',
          'سجّل حالتك من صفحة «سجّل حالتك»: انتقلت للسنة التالية، ولا لسه في سنتي، ولا تخرجت. ده اللي بيحدد سنتك ومسارك على المنصة.',
          '/year-status', 'year.transfer.' || c.id, u)
  returning id into nid;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'year_transfer.announce', lab,
          jsonb_build_object('cycle_id', c.id, 'notification_id', nid));
  return jsonb_build_object('ok', true, 'cycle_id', c.id, 'label', lab, 'notification_id', nid);
end $$;


--
-- Name: yt_execute(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_execute(p_confirm text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.yt_cycles; n_changed int := 0; n_rep int := 0; n_skip int := 0;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  if p_confirm is distinct from 'تنفيذ' then raise exception 'للتأكيد اكتب كلمة: تنفيذ' using errcode = '22023'; end if;
  select * into c from public.yt_cycles where status = 'announced' order by id desc limit 1;
  if c.id is null then raise exception 'مفيش دورة معلنة مستنية تنفيذ.' using errcode = '22023'; end if;

  /* نسخة بيانات كل حساب هيتغيّر، قبل أي تغيير. */
  insert into public.yt_snapshot (cycle_id, user_id, old_year, old_track, old_role, old_status, new_year, new_track)
  select c.id, p.id, p.year, p.track, p.role, p.status,
         case when r.choice = 'promoted' then least(coalesce(p.year, 1) + 1, 4) else p.year end,
         coalesce(nullif(btrim(coalesce(r.new_track, '')), ''), p.track)
  from public.yt_replies r join public.profiles p on p.id = r.user_id
  where r.cycle_id = c.id and p.role = 'student' and coalesce(p.status, 'active') = 'active'
  on conflict (cycle_id, user_id) do nothing;

  /* التنفيذ: سنة اللي اختار "انتقلت" تزيد واحدة (بحد أقصى ٤)، والمسار يتحدّث لو اختار مسار.
     "لسه في سنتي" و"تخرجت": سنة الطالب زي ما هي — بس بنسجّل ردّه. */
  with upd as (
    update public.profiles p
       set year  = s.new_year,
           track = coalesce(s.new_track, p.track)
      from public.yt_snapshot s
     where s.cycle_id = c.id and s.user_id = p.id and p.role = 'student'
       and (p.year is distinct from s.new_year or p.track is distinct from s.new_track)
    returning 1
  ) select count(*)::int into n_changed from upd;

  select count(*)::int into n_rep from public.yt_replies where cycle_id = c.id;
  select count(*)::int into n_skip
    from public.yt_replies r join public.profiles p on p.id = r.user_id
   where r.cycle_id = c.id and (p.role <> 'student' or coalesce(p.status, 'active') <> 'active');

  update public.yt_replies set applied = true where cycle_id = c.id;
  update public.yt_cycles set status = 'executed', executed_at = now(), executed_by = u, executed_count = n_changed where id = c.id;

  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'year_transfer.execute', c.label,
          jsonb_build_object('cycle_id', c.id, 'changed', n_changed, 'replies', n_rep, 'skipped', n_skip));

  return jsonb_build_object('ok', true, 'changed', n_changed, 'replies', n_rep, 'skipped', n_skip);
end $$;


--
-- Name: yt_is_super(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_is_super() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;


--
-- Name: yt_my(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_my() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.yt_cycles; r public.yt_replies;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select * into c from public.yt_cycles where status in ('announced', 'executed', 'undone') order by id desc limit 1;
  if c.id is null then return jsonb_build_object('cycle', null, 'reply', null); end if;
  select * into r from public.yt_replies where cycle_id = c.id and user_id = u;
  return jsonb_build_object(
    'cycle', jsonb_build_object('id', c.id, 'label', c.label, 'status', c.status),
    'reply', case when r.id is null then null else jsonb_build_object('choice', r.choice, 'new_track', r.new_track, 'replied_at', r.replied_at) end
  );
end $$;


--
-- Name: yt_reply(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_reply(p_choice text, p_track text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.yt_cycles; p public.profiles; tr text := nullif(btrim(coalesce(p_track, '')), '');
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if p_choice not in ('promoted', 'stayed', 'graduated') then
    raise exception 'اختيار غير معروف.' using errcode = '22023';
  end if;
  select * into p from public.profiles where id = u;
  if p.role is distinct from 'student' then raise exception 'الصفحة دي للطلبة بس.' using errcode = '42501'; end if;
  select * into c from public.yt_cycles where status = 'announced' order by id desc limit 1;
  if c.id is null then raise exception 'مفيش إعلان مفتوح للتسجيل دلوقتي.' using errcode = '22023'; end if;
  if tr is not null and char_length(tr) > 120 then raise exception 'اسم المسار طويل.' using errcode = '22023'; end if;
  insert into public.yt_replies (cycle_id, user_id, choice, new_track)
  values (c.id, u, p_choice, tr)
  on conflict (cycle_id, user_id) do update set choice = excluded.choice, new_track = excluded.new_track, replied_at = now();
  return jsonb_build_object('ok', true, 'choice', p_choice, 'new_track', tr);
end $$;


--
-- Name: yt_state(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_state() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare c public.yt_cycles; students int; replied int; pr int; st int; gr int; pend int; log jsonb;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select * into c from public.yt_cycles order by id desc limit 1;
  select count(*)::int into students from public.profiles where role = 'student' and coalesce(status, 'active') = 'active';
  if c.id is null then
    return jsonb_build_object('cycle', null, 'counts', jsonb_build_object('students', students, 'replied', 0, 'pending', students, 'promoted', 0, 'stayed', 0, 'graduated', 0), 'log', '[]'::jsonb);
  end if;
  select count(*)::int,
         count(*) filter (where r.choice = 'promoted')::int,
         count(*) filter (where r.choice = 'stayed')::int,
         count(*) filter (where r.choice = 'graduated')::int
    into replied, pr, st, gr
  from public.yt_replies r join public.profiles p on p.id = r.user_id
  where r.cycle_id = c.id and p.role = 'student' and coalesce(p.status, 'active') = 'active';
  pend := greatest(students - replied, 0);
  select coalesce(jsonb_agg(jsonb_build_object('ts', a.ts, 'action', a.action, 'actor_email', a.actor_email, 'detail', a.detail) order by a.ts desc), '[]'::jsonb)
    into log
  from public.admin_audit a
  where a.action like 'year_transfer.%' and (a.detail ->> 'cycle_id')::bigint = c.id;
  return jsonb_build_object(
    'cycle', jsonb_build_object('id', c.id, 'label', c.label, 'status', c.status, 'created_at', c.created_at,
                                'executed_at', c.executed_at, 'executed_count', c.executed_count, 'undone_at', c.undone_at),
    'counts', jsonb_build_object('students', students, 'replied', replied, 'pending', pend,
                                 'promoted', pr, 'stayed', st, 'graduated', gr),
    'log', log
  );
end $$;


--
-- Name: yt_undo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.yt_undo() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare u uuid := auth.uid(); c public.yt_cycles; n int := 0;
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  select * into c from public.yt_cycles where status = 'executed' order by id desc limit 1;
  if c.id is null then raise exception 'مفيش تنفيذ ممكن نتراجع عنه.' using errcode = '22023'; end if;
  with back as (
    update public.profiles p
       set year = s.old_year, track = s.old_track
      from public.yt_snapshot s
     where s.cycle_id = c.id and s.user_id = p.id and p.role = 'student'
       and (p.year is distinct from s.old_year or p.track is distinct from s.old_track)
    returning 1
  ) select count(*)::int into n from back;
  update public.yt_replies set applied = false where cycle_id = c.id;
  update public.yt_cycles set status = 'undone', undone_at = now(), undone_by = u where id = c.id;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'year_transfer.undo', c.label,
          jsonb_build_object('cycle_id', c.id, 'restored', n));
  return jsonb_build_object('ok', true, 'restored', n);
end $$;


--
-- Name: about_comment_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_comment_reports (
    id bigint NOT NULL,
    comment_id bigint NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE about_comment_reports; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.about_comment_reports IS 'إبلاغات الطلبة عن تعليق: واحد لكل طالب لكل تعليق.';


--
-- Name: about_comment_reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.about_comment_reports ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.about_comment_reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: about_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_comments (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    moderated_by uuid,
    moderated_at timestamp with time zone,
    CONSTRAINT about_comments_body_check CHECK (((char_length(body) >= 2) AND (char_length(body) <= 800))),
    CONSTRAINT about_comments_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text, 'deleted'::text])))
);


--
-- Name: TABLE about_comments; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.about_comments IS 'تعليقات صفحة About. الحالة: ظاهر / مخفي / ممسوح (مسح ناعم).';


--
-- Name: about_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.about_comments ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.about_comments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: about_hearts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_hearts (
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: academic_calendar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.academic_calendar (
    id bigint NOT NULL,
    faculty text NOT NULL,
    kind text NOT NULL,
    title_ar text NOT NULL,
    title_en text NOT NULL,
    starts_on date NOT NULL,
    ends_on date,
    is_approximate boolean DEFAULT false NOT NULL,
    note_ar text,
    source_ar text DEFAULT 'الخريطة الزمنية للسنة الدراسية — جامعة الأزهر'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    note_en text,
    CONSTRAINT academic_calendar_check CHECK (((ends_on IS NULL) OR (ends_on >= starts_on))),
    CONSTRAINT academic_calendar_kind_check CHECK ((kind = ANY (ARRAY['study'::text, 'exam'::text, 'holiday'::text])))
);


--
-- Name: academic_calendar_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.academic_calendar ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.academic_calendar_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: academic_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.academic_courses (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    faculty text NOT NULL,
    dept text NOT NULL,
    year integer NOT NULL,
    track text NOT NULL,
    track_pos integer DEFAULT 0 NOT NULL,
    term integer NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    code text DEFAULT ''::text NOT NULL,
    name text NOT NULL,
    CONSTRAINT academic_courses_code_check CHECK ((char_length(code) <= 30)),
    CONSTRAINT academic_courses_dept_check CHECK ((dept ~ '^[a-z][a-z-]{1,40}$'::text)),
    CONSTRAINT academic_courses_faculty_check CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT academic_courses_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 200))),
    CONSTRAINT academic_courses_pos_check CHECK (((pos >= 0) AND (pos <= 199))),
    CONSTRAINT academic_courses_term_check CHECK ((term = ANY (ARRAY[1, 2]))),
    CONSTRAINT academic_courses_track_check CHECK (((char_length(track) >= 1) AND (char_length(track) <= 120))),
    CONSTRAINT academic_courses_track_pos_check CHECK (((track_pos >= 0) AND (track_pos <= 99))),
    CONSTRAINT academic_courses_year_check CHECK (((year >= 1) AND (year <= 4)))
);


--
-- Name: academic_courses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.academic_courses ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.academic_courses_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activities (
    id bigint NOT NULL,
    faculty text NOT NULL,
    committee text NOT NULL,
    title_en text NOT NULL,
    title_ar text,
    summary_en text,
    summary_ar text,
    body_en text,
    body_ar text,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    all_day boolean DEFAULT false NOT NULL,
    place text,
    is_online boolean DEFAULT false NOT NULL,
    meeting_url text,
    cover_path text,
    seats smallint,
    join_mode text DEFAULT 'none'::text NOT NULL,
    join_url text,
    contact_name text,
    contact_email text,
    owner_id uuid,
    status text DEFAULT 'draft'::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    submitted_at timestamp with time zone,
    submitted_by uuid,
    reviewed_at timestamp with time zone,
    reviewed_by uuid,
    review_note text,
    published_at timestamp with time zone,
    published_by uuid,
    archived_at timestamp with time zone,
    archived_by uuid,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    is_shared boolean DEFAULT false NOT NULL,
    CONSTRAINT activities_body_en_check CHECK (((body_en IS NULL) OR (char_length(body_en) <= 6000))),
    CONSTRAINT activities_check CHECK (((ends_at IS NULL) OR (starts_at IS NULL) OR (ends_at >= starts_at))),
    CONSTRAINT activities_check1 CHECK (((status <> 'published'::text) OR ((starts_at IS NOT NULL) AND (place IS NOT NULL) AND (summary_en IS NOT NULL) AND (char_length(summary_en) >= 20)))),
    CONSTRAINT activities_contact_email_check CHECK (((contact_email IS NULL) OR (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'::text))),
    CONSTRAINT activities_faculty_check CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT activities_join_mode_check CHECK ((join_mode = ANY (ARRAY['none'::text, 'request'::text, 'link'::text]))),
    CONSTRAINT activities_join_url_check CHECK (((join_url IS NULL) OR (join_url ~ '^https://[^\s]{4,300}$'::text))),
    CONSTRAINT activities_meeting_url_check CHECK (((meeting_url IS NULL) OR (meeting_url ~ '^https://[^\s]{4,300}$'::text))),
    CONSTRAINT activities_seats_check CHECK (((seats IS NULL) OR ((seats >= 1) AND (seats <= 1000)))),
    CONSTRAINT activities_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'pending'::text, 'published'::text, 'rejected'::text, 'archived'::text]))),
    CONSTRAINT activities_summary_en_check CHECK (((summary_en IS NULL) OR (char_length(summary_en) <= 400))),
    CONSTRAINT activities_title_en_check CHECK (((char_length(title_en) >= 4) AND (char_length(title_en) <= 160)))
);


--
-- Name: activities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.activities ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.activities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: activity_committees; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_committees (
    id text NOT NULL,
    name_en text NOT NULL,
    name_ar text NOT NULL,
    sort smallint NOT NULL,
    active boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT activity_committees_id_check CHECK ((id = ANY (ARRAY['scientific'::text, 'cultural'::text, 'artistic'::text, 'sports'::text, 'social'::text, 'scouts'::text])))
);


--
-- Name: activity_join_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_join_requests (
    id bigint NOT NULL,
    activity_id bigint NOT NULL,
    profile_id uuid NOT NULL,
    note text,
    status text DEFAULT 'pending'::text NOT NULL,
    decided_by uuid,
    decided_at timestamp with time zone,
    decision_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT activity_join_requests_note_check CHECK (((note IS NULL) OR (char_length(note) <= 300))),
    CONSTRAINT activity_join_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'waitlisted'::text, 'canceled'::text])))
);


--
-- Name: activity_join_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.activity_join_requests ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.activity_join_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: admin_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_audit (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    actor uuid,
    actor_email text,
    action text NOT NULL,
    target text NOT NULL,
    detail jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: admin_audit_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.admin_audit ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.admin_audit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: admin_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_grants (
    id bigint NOT NULL,
    email text NOT NULL,
    scope text NOT NULL,
    faculty text NOT NULL,
    track text,
    year smallint,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    perms text DEFAULT 'full'::text NOT NULL,
    can_create boolean DEFAULT false NOT NULL,
    can_review boolean DEFAULT false NOT NULL,
    can_publish boolean DEFAULT false NOT NULL,
    section text,
    item text,
    tabs text[],
    kind text DEFAULT 'faculty_admin'::text NOT NULL,
    committee text,
    CONSTRAINT admin_grants_kind_chk CHECK ((kind = ANY (ARRAY['faculty_admin'::text, 'family_officer'::text, 'tab_admin'::text]))),
    CONSTRAINT admin_grants_perms_check CHECK ((perms = ANY (ARRAY['full'::text, 'upload_only'::text]))),
    CONSTRAINT admin_grants_scope_check CHECK ((scope = ANY (ARRAY['cohort'::text, 'track'::text, 'faculty'::text, 'section'::text, 'committee'::text, 'item'::text, 'all'::text]))),
    CONSTRAINT admin_grants_scope_kind_chk CHECK ((((kind = 'faculty_admin'::text) AND (scope = ANY (ARRAY['faculty'::text, 'track'::text, 'cohort'::text, 'section'::text]))) OR ((kind = 'family_officer'::text) AND (scope = ANY (ARRAY['faculty'::text, 'committee'::text, 'section'::text]))) OR ((kind = 'tab_admin'::text) AND (scope = ANY (ARRAY['all'::text, 'faculty'::text, 'track'::text, 'cohort'::text, 'item'::text, 'section'::text]))))),
    CONSTRAINT admin_grants_tabs_check CHECK (((tabs IS NULL) OR ((cardinality(tabs) >= 1) AND (tabs <@ ARRAY['overview'::text, 'stats'::text, 'community'::text, 'actadm'::text, 'alumadm'::text, 'upload'::text, 'files'::text, 'schedule'::text, 'batch'::text, 'admins'::text, 'team'::text, 'approvals'::text, 'changes'::text, 'grades'::text, 'misses'::text, 'content'::text, 'news'::text, 'opps'::text, 'sch'::text, 'exp'::text, 'sugg'::text, 'msgs'::text, 'notifs'::text, 'acad'::text, 'rescats'::text, 'accounts'::text, 'feedback'::text, 'adocs'::text, 'trash'::text, 'audit'::text, 'logins'::text, 'tools'::text]))))
);


--
-- Name: admin_grants_backup_20261220; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_grants_backup_20261220 (
    id bigint,
    email text,
    scope text,
    faculty text,
    track text,
    year smallint,
    created_by uuid,
    created_at timestamp with time zone,
    category text,
    perms text,
    can_create boolean,
    can_review boolean,
    can_publish boolean,
    section text,
    item text,
    tabs text[]
);


--
-- Name: admin_grants_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.admin_grants ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.admin_grants_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: admin_notif_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_notif_reads (
    user_id uuid NOT NULL,
    notif_key text NOT NULL,
    read_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT admin_notif_reads_notif_key_check CHECK (((char_length(notif_key) >= 3) AND (char_length(notif_key) <= 80)))
);


--
-- Name: admin_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_requests (
    id bigint NOT NULL,
    action text NOT NULL,
    target_email text NOT NULL,
    scope text,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    track text,
    year smallint,
    perms text DEFAULT 'upload_only'::text NOT NULL,
    grant_id bigint,
    requested_by uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    decided_by uuid,
    decided_at timestamp with time zone,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT admin_requests_action_check CHECK ((action = ANY (ARRAY['add'::text, 'remove'::text]))),
    CONSTRAINT admin_requests_perms_check CHECK ((perms = ANY (ARRAY['full'::text, 'upload_only'::text]))),
    CONSTRAINT admin_requests_scope_check CHECK ((scope = ANY (ARRAY['cohort'::text, 'track'::text, 'faculty'::text]))),
    CONSTRAINT admin_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: admin_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.admin_requests ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.admin_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: agent_feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agent_feedback (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    rating text NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    comment text,
    handled_at timestamp with time zone,
    handled_by uuid,
    note text,
    CONSTRAINT agent_feedback_answer_check CHECK ((length(answer) <= 4000)),
    CONSTRAINT agent_feedback_comment_check CHECK (((comment IS NULL) OR (length(comment) <= 600))),
    CONSTRAINT agent_feedback_note_check CHECK (((note IS NULL) OR (char_length(note) <= 1000))),
    CONSTRAINT agent_feedback_question_check CHECK ((length(question) <= 600)),
    CONSTRAINT agent_feedback_rating_check CHECK ((rating = ANY (ARRAY['up'::text, 'down'::text])))
);


--
-- Name: agent_feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.agent_feedback_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_feedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_feedback_id_seq OWNED BY public.agent_feedback.id;


--
-- Name: alumni_contact_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alumni_contact_requests (
    id bigint NOT NULL,
    alumni_id bigint NOT NULL,
    from_profile_id uuid NOT NULL,
    purpose text NOT NULL,
    message text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    decided_at timestamp with time zone,
    decided_by uuid,
    decision_note text,
    relayed_at timestamp with time zone,
    relayed_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '14 days'::interval) NOT NULL,
    CONSTRAINT alumni_contact_requests_message_check CHECK (((char_length(message) >= 10) AND (char_length(message) <= 600))),
    CONSTRAINT alumni_contact_requests_purpose_check CHECK ((purpose = ANY (ARRAY['job'::text, 'mentoring'::text, 'question'::text, 'collaboration'::text]))),
    CONSTRAINT alumni_contact_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'declined'::text, 'expired'::text, 'canceled'::text])))
);


--
-- Name: alumni_contact_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.alumni_contact_requests ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.alumni_contact_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: alumni_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alumni_profiles (
    id bigint NOT NULL,
    profile_id uuid,
    full_name text NOT NULL,
    faculty text NOT NULL,
    department text,
    grad_year smallint,
    job_title text,
    employer text,
    city text,
    country text DEFAULT 'Egypt'::text,
    linkedin_url text,
    portfolio_url text,
    email text NOT NULL,
    phone text,
    email_verified_at timestamp with time zone,
    verify_token_hash text,
    verify_sent_at timestamp with time zone,
    verification text DEFAULT 'unverified'::text NOT NULL,
    verified_by uuid,
    verified_at timestamp with time zone,
    visibility text DEFAULT 'members'::text NOT NULL,
    open_to_mentoring boolean DEFAULT false NOT NULL,
    mentoring_topics text[] DEFAULT '{}'::text[] NOT NULL,
    open_to_contact boolean DEFAULT true NOT NULL,
    consent_at timestamp with time zone,
    consent_version text,
    status text DEFAULT 'pending'::text NOT NULL,
    owner_id uuid,
    submitted_at timestamp with time zone,
    submitted_by uuid,
    reviewed_at timestamp with time zone,
    reviewed_by uuid,
    review_note text,
    published_at timestamp with time zone,
    published_by uuid,
    archived_at timestamp with time zone,
    archived_by uuid,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    verify_expires_at timestamp with time zone,
    dept_id text,
    program_id text,
    full_name_ar text,
    full_name_en text,
    CONSTRAINT alumni_profiles_check CHECK (((status <> 'published'::text) OR (consent_at IS NOT NULL))),
    CONSTRAINT alumni_profiles_email_check CHECK ((email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'::text)),
    CONSTRAINT alumni_profiles_faculty_check CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT alumni_profiles_full_name_check CHECK (((char_length(full_name) >= 3) AND (char_length(full_name) <= 120))),
    CONSTRAINT alumni_profiles_grad_year_check CHECK (((grad_year IS NULL) OR ((grad_year >= 1990) AND (grad_year <= 2035)))),
    CONSTRAINT alumni_profiles_linkedin_url_check CHECK (((linkedin_url IS NULL) OR (linkedin_url ~ '^https://([a-z]{2,3}\.)?linkedin\.com/[^\s]{2,200}$'::text))),
    CONSTRAINT alumni_profiles_mentoring_topics_check CHECK ((COALESCE(array_length(mentoring_topics, 1), 0) <= 8)),
    CONSTRAINT alumni_profiles_phone_check CHECK (((phone IS NULL) OR (phone ~ '^\+?[0-9][0-9 \-]{7,18}$'::text))),
    CONSTRAINT alumni_profiles_portfolio_url_check CHECK (((portfolio_url IS NULL) OR (portfolio_url ~ '^https://[^\s]{4,250}$'::text))),
    CONSTRAINT alumni_profiles_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'pending'::text, 'published'::text, 'rejected'::text, 'archived'::text]))),
    CONSTRAINT alumni_profiles_verification_check CHECK ((verification = ANY (ARRAY['unverified'::text, 'email'::text, 'manual'::text]))),
    CONSTRAINT alumni_profiles_visibility_check CHECK ((visibility = ANY (ARRAY['public'::text, 'members'::text, 'private'::text])))
);


--
-- Name: alumni_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.alumni_profiles ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.alumni_profiles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: batch_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.batch_links (
    id bigint NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text DEFAULT ''::text NOT NULL,
    whatsapp_url text,
    telegram_url text,
    updated_by uuid DEFAULT auth.uid(),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT batch_links_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT batch_links_telegram_url_check CHECK (((telegram_url IS NULL) OR ((char_length(telegram_url) <= 300) AND (telegram_url ~ '^https://(t\.me|telegram\.me)/[A-Za-z0-9_/?=&.%+-]+$'::text)))),
    CONSTRAINT batch_links_track_check CHECK ((char_length(track) <= 60)),
    CONSTRAINT batch_links_whatsapp_url_check CHECK (((whatsapp_url IS NULL) OR ((char_length(whatsapp_url) <= 300) AND (whatsapp_url ~ '^https://(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)/[A-Za-z0-9_/?=&.%-]+$'::text)))),
    CONSTRAINT batch_links_year_check CHECK (((year >= 1) AND (year <= 4)))
);


--
-- Name: batch_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.batch_links ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.batch_links_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: calc_saves; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.calc_saves (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    kind text NOT NULL,
    summary text NOT NULL,
    detail jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT calc_saves_kind_check CHECK ((kind = ANY (ARRAY['gpa'::text, 'target'::text])))
);


--
-- Name: calc_saves_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.calc_saves_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: calc_saves_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.calc_saves_id_seq OWNED BY public.calc_saves.id;


--
-- Name: classmate_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.classmate_notes (
    id bigint NOT NULL,
    from_user uuid NOT NULL,
    to_user uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    read_at timestamp with time zone,
    CONSTRAINT classmate_notes_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 500)))
);


--
-- Name: classmate_notes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.classmate_notes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: classmate_notes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.classmate_notes_id_seq OWNED BY public.classmate_notes.id;


--
-- Name: community_group_link_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.community_group_link_history (
    id bigint NOT NULL,
    group_id bigint NOT NULL,
    old_url text NOT NULL,
    new_url text,
    reason text,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    changed_by uuid DEFAULT auth.uid()
);


--
-- Name: community_group_link_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.community_group_link_history ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.community_group_link_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: community_group_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.community_group_reports (
    id bigint NOT NULL,
    group_id bigint NOT NULL,
    reporter_id uuid NOT NULL,
    faculty text NOT NULL,
    note text,
    report_day date DEFAULT ((now() AT TIME ZONE 'utc'::text))::date NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: community_group_reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.community_group_reports ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.community_group_reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: community_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.community_groups (
    id bigint NOT NULL,
    faculty text NOT NULL,
    kind text NOT NULL,
    seq smallint NOT NULL,
    label text NOT NULL,
    invite_url text NOT NULL,
    capacity smallint DEFAULT 1000 NOT NULL,
    member_count smallint DEFAULT 0 NOT NULL,
    count_source text DEFAULT 'manual'::text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    note text,
    opened_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT community_groups_capacity_check CHECK (((capacity >= 10) AND (capacity <= 1024))),
    CONSTRAINT community_groups_check CHECK (((member_count >= 0) AND (member_count <= capacity))),
    CONSTRAINT community_groups_count_source_check CHECK ((count_source = ANY (ARRAY['manual'::text, 'estimate'::text]))),
    CONSTRAINT community_groups_faculty_check CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT community_groups_invite_url_check CHECK (((char_length(invite_url) <= 300) AND (invite_url ~ '^https://(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)/[A-Za-z0-9_/?=&.%-]+$'::text))),
    CONSTRAINT community_groups_kind_check CHECK ((kind = ANY (ARRAY['students'::text, 'admins'::text]))),
    CONSTRAINT community_groups_label_check CHECK (((char_length(label) >= 3) AND (char_length(label) <= 60))),
    CONSTRAINT community_groups_seq_check CHECK (((seq >= 1) AND (seq <= 99))),
    CONSTRAINT community_groups_status_check CHECK ((status = ANY (ARRAY['open'::text, 'full'::text, 'paused'::text, 'archived'::text])))
);


--
-- Name: community_groups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.community_groups ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.community_groups_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: content_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_history (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    tbl text NOT NULL,
    key text,
    op text NOT NULL,
    old_value jsonb,
    new_value jsonb,
    actor uuid,
    actor_email text,
    undone boolean DEFAULT false NOT NULL,
    CONSTRAINT content_history_op_check CHECK ((op = ANY (ARRAY['insert'::text, 'update'::text, 'delete'::text])))
);


--
-- Name: content_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.content_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: content_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.content_history_id_seq OWNED BY public.content_history.id;


--
-- Name: course_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.course_progress (
    user_id uuid NOT NULL,
    course_key text NOT NULL,
    done_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT course_progress_key_check CHECK (((char_length(course_key) >= 3) AND (char_length(course_key) <= 200)))
);


--
-- Name: TABLE course_progress; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.course_progress IS 'المقررات اللي الطالب علّم إنه خلصها. الطالب هو اللي بيعلّم بنفسه، والمنصة مش بتتحقق من الدرجات.';


--
-- Name: deck_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deck_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    deck_id uuid,
    path text NOT NULL,
    bytes integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT deck_assets_bytes_check CHECK ((bytes >= 0))
);


--
-- Name: decks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.decks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT decks_data_size CHECK ((length((data)::text) <= 262144)),
    CONSTRAINT decks_title_len CHECK ((char_length(title) <= 200))
);


--
-- Name: el_names; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.el_names (
    z integer NOT NULL,
    ar text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT el_names_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 60))),
    CONSTRAINT el_names_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT el_names_z_check CHECK (((z >= 1) AND (z <= 118)))
);


--
-- Name: error_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_logs (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    route text,
    status integer,
    user_id uuid,
    msg text,
    ua text
);


--
-- Name: error_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.error_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: error_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.error_logs_id_seq OWNED BY public.error_logs.id;


--
-- Name: experience_hearts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.experience_hearts (
    exp_id bigint NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: experiences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.experiences (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    title text NOT NULL,
    field text NOT NULL,
    place text NOT NULL,
    body text NOT NULL,
    author_name text,
    author_kind text DEFAULT 'student'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewed_at timestamp with time zone,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    CONSTRAINT experiences_author_kind_check CHECK ((author_kind = ANY (ARRAY['student'::text, 'graduate'::text]))),
    CONSTRAINT experiences_author_name_check CHECK (((author_name IS NULL) OR (char_length(author_name) <= 60))),
    CONSTRAINT experiences_body_check CHECK (((char_length(body) >= 40) AND (char_length(body) <= 4000))),
    CONSTRAINT experiences_field_check CHECK (((char_length(field) >= 2) AND (char_length(field) <= 60))),
    CONSTRAINT experiences_place_check CHECK (((char_length(place) >= 2) AND (char_length(place) <= 80))),
    CONSTRAINT experiences_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'published'::text, 'rejected'::text]))),
    CONSTRAINT experiences_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 120)))
);


--
-- Name: experiences_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.experiences_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: experiences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.experiences_id_seq OWNED BY public.experiences.id;


--
-- Name: faculty_group_admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.faculty_group_admins (
    faculty text NOT NULL,
    profile_id uuid NOT NULL,
    role text NOT NULL,
    assigned_at timestamp with time zone DEFAULT now() NOT NULL,
    assigned_by uuid DEFAULT auth.uid(),
    CONSTRAINT fga_faculty_chk CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT fga_role_chk CHECK ((role = ANY (ARRAY['primary'::text, 'backup'::text])))
);


--
-- Name: file_share_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.file_share_links (
    id bigint NOT NULL,
    file_id bigint NOT NULL,
    token text NOT NULL,
    days integer DEFAULT 7 NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: file_share_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.file_share_links_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: file_share_links_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.file_share_links_id_seq OWNED BY public.file_share_links.id;


--
-- Name: files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files (
    id bigint NOT NULL,
    faculty text NOT NULL,
    department text,
    year smallint,
    course_code text,
    title text NOT NULL,
    kind text DEFAULT 'pdf'::text NOT NULL,
    b2_key text NOT NULL,
    size_bytes bigint,
    uploaded_by uuid,
    status text DEFAULT 'published'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    ext text,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text
);


--
-- Name: files_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.files ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.files_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: grade_scale; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.grade_scale (
    id bigint NOT NULL,
    letter text NOT NULL,
    points numeric(3,1) NOT NULL,
    min_percent numeric(5,2) NOT NULL,
    max_percent numeric(5,2) NOT NULL,
    label_en text,
    label_ar text
);


--
-- Name: grade_scale_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.grade_scale_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: grade_scale_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.grade_scale_id_seq OWNED BY public.grade_scale.id;


--
-- Name: haemo_results; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.haemo_results (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    mode text NOT NULL,
    dilution numeric NOT NULL,
    cells1 integer NOT NULL,
    cells2 integer,
    result1 numeric NOT NULL,
    result2 numeric,
    result_final numeric NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    squares integer DEFAULT 5 NOT NULL,
    CONSTRAINT haemo_results_cells1_check CHECK ((cells1 > 0)),
    CONSTRAINT haemo_results_dilution_check CHECK ((dilution >= (1)::numeric)),
    CONSTRAINT haemo_results_mode_check CHECK ((mode = ANY (ARRAY['rbc'::text, 'wbc'::text, 'plt'::text]))),
    CONSTRAINT haemo_results_result1_check CHECK ((result1 > (0)::numeric)),
    CONSTRAINT haemo_results_result_final_check CHECK ((result_final > (0)::numeric)),
    CONSTRAINT haemo_results_squares_check CHECK ((squares = ANY (ARRAY[4, 5, 25])))
);


--
-- Name: haemo_results_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.haemo_results_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: haemo_results_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.haemo_results_id_seq OWNED BY public.haemo_results.id;


--
-- Name: inbox_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_messages (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    kind text NOT NULL,
    name text NOT NULL,
    email text,
    phone text,
    subject text,
    body text NOT NULL,
    page text,
    user_id uuid,
    read_at timestamp with time zone,
    hp text,
    CONSTRAINT inbox_messages_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 5000))),
    CONSTRAINT inbox_messages_email_check CHECK (((email IS NULL) OR (char_length(email) <= 160))),
    CONSTRAINT inbox_messages_kind_check CHECK ((kind = ANY (ARRAY['contact'::text, 'report'::text, 'suggestion'::text]))),
    CONSTRAINT inbox_messages_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 120))),
    CONSTRAINT inbox_messages_page_check CHECK (((page IS NULL) OR (char_length(page) <= 500))),
    CONSTRAINT inbox_messages_phone_check CHECK (((phone IS NULL) OR (char_length(phone) <= 40))),
    CONSTRAINT inbox_messages_subject_check CHECK (((subject IS NULL) OR (char_length(subject) <= 200)))
);


--
-- Name: inbox_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.inbox_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inbox_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.inbox_messages_id_seq OWNED BY public.inbox_messages.id;


--
-- Name: interest_suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interest_suggestions (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    text text NOT NULL,
    status text DEFAULT 'new'::text NOT NULL
);


--
-- Name: interest_suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.interest_suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: interest_suggestions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.interest_suggestions_id_seq OWNED BY public.interest_suggestions.id;


--
-- Name: knowledge_docs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_docs (
    id bigint NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_url text
);


--
-- Name: knowledge_docs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_docs ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.knowledge_docs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: lab_sims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_sims (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    section_id text NOT NULL,
    sub_id text DEFAULT ''::text NOT NULL,
    topic text NOT NULL,
    kind text NOT NULL,
    sim_id text,
    label text NOT NULL,
    url text,
    source text,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT lab_sims_kind_check CHECK ((kind = ANY (ARRAY['phet'::text, 'fendt'::text, 'ray'::text, 'link'::text]))),
    CONSTRAINT lab_sims_label_check CHECK (((char_length(label) >= 2) AND (char_length(label) <= 120))),
    CONSTRAINT lab_sims_pos_check CHECK (((pos >= 0) AND (pos <= 9999))),
    CONSTRAINT lab_sims_section_id_check CHECK ((section_id ~ '^[a-z]{3,20}$'::text)),
    CONSTRAINT lab_sims_shape CHECK ((((kind = ANY (ARRAY['phet'::text, 'fendt'::text])) AND (sim_id IS NOT NULL)) OR ((kind = 'link'::text) AND (url IS NOT NULL)) OR (kind = 'ray'::text))),
    CONSTRAINT lab_sims_sim_id_check CHECK (((sim_id IS NULL) OR (sim_id ~ '^[A-Za-z0-9._-]{2,80}$'::text))),
    CONSTRAINT lab_sims_source_check CHECK (((source IS NULL) OR (char_length(source) <= 120))),
    CONSTRAINT lab_sims_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT lab_sims_sub_id_check CHECK (((sub_id = ''::text) OR (sub_id ~ '^[a-z0-9_-]{1,40}$'::text))),
    CONSTRAINT lab_sims_topic_check CHECK (((char_length(topic) >= 3) AND (char_length(topic) <= 200))),
    CONSTRAINT lab_sims_url_check CHECK (((url IS NULL) OR (url ~ '^https://[^\s]{4,255}$'::text)))
);


--
-- Name: lab_sims_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_sims_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_sims_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_sims_id_seq OWNED BY public.lab_sims.id;


--
-- Name: lecture_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lecture_links (
    id bigint NOT NULL,
    faculty text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    term smallint NOT NULL,
    track_index smallint DEFAULT 0 NOT NULL,
    course_index smallint NOT NULL,
    course_name text NOT NULL,
    lecture_no smallint NOT NULL,
    title text,
    drive_url text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    broken boolean DEFAULT false NOT NULL,
    checked_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT lecture_links_no_chk CHECK (((lecture_no >= 1) AND (lecture_no <= 60))),
    CONSTRAINT lecture_links_title_chk CHECK (((title IS NULL) OR (char_length(title) <= 120))),
    CONSTRAINT lecture_links_url_chk CHECK ((drive_url ~ '^https://(drive|docs)\.google\.com/'::text))
);


--
-- Name: lecture_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.lecture_links ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.lecture_links_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: login_guard; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.login_guard (
    key text NOT NULL,
    fails integer DEFAULT 0 NOT NULL,
    window_start timestamp with time zone DEFAULT now() NOT NULL,
    locked_until timestamp with time zone
);


--
-- Name: TABLE login_guard; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.login_guard IS 'عدّاد محاولات الدخول الفاشلة وقفلها المؤقت. لا يُقرأ من المتصفح: الدوال فقط.';


--
-- Name: my_schedule; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.my_schedule (
    user_id uuid DEFAULT auth.uid() NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT my_schedule_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT my_schedule_track_check CHECK (((track IS NULL) OR (char_length(track) <= 60))),
    CONSTRAINT my_schedule_year_check CHECK (((year >= 1) AND (year <= 4)))
);


--
-- Name: news; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.news (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    news_date date DEFAULT CURRENT_DATE NOT NULL,
    chip text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    points text[] DEFAULT '{}'::text[] NOT NULL,
    image_key text,
    image_alt text,
    source_label text,
    source_href text,
    status text DEFAULT 'live'::text NOT NULL,
    lang text DEFAULT 'ar'::text NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    deleted_prev_status text,
    CONSTRAINT news_body_check CHECK (((char_length(body) >= 10) AND (char_length(body) <= 4000))),
    CONSTRAINT news_chip_check CHECK (((char_length(chip) >= 2) AND (char_length(chip) <= 40))),
    CONSTRAINT news_image_alt_check CHECK (((image_alt IS NULL) OR (char_length(image_alt) <= 300))),
    CONSTRAINT news_image_key_check CHECK (((image_key IS NULL) OR (image_key ~ '^news/[A-Za-z0-9._-]{1,120}$'::text))),
    CONSTRAINT news_points_check CHECK ((COALESCE(array_length(points, 1), 0) <= 12)),
    CONSTRAINT news_source_href_check CHECK (((source_href IS NULL) OR (source_href ~ '^https://[^\s]{4,255}$'::text))),
    CONSTRAINT news_source_label_check CHECK (((source_label IS NULL) OR (char_length(source_label) <= 120))),
    CONSTRAINT news_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT news_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 200)))
);


--
-- Name: COLUMN news.lang; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.news.lang IS 'Language of this row: ar or en. One row per language.';


--
-- Name: news_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.news_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: news_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.news_id_seq OWNED BY public.news.id;


--
-- Name: notif_exam_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notif_exam_settings (
    id boolean DEFAULT true NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    due_hour time without time zone DEFAULT '09:00:00'::time without time zone NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notif_exam_settings_id_check CHECK (id)
);


--
-- Name: notif_weekly; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notif_weekly (
    id integer DEFAULT 1 NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text DEFAULT ''::text NOT NULL,
    dow smallint DEFAULT 4 NOT NULL,
    hour smallint DEFAULT 19 NOT NULL,
    minute smallint DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notif_weekly_dow_check CHECK (((dow >= 0) AND (dow <= 6))),
    CONSTRAINT notif_weekly_hour_check CHECK (((hour >= 0) AND (hour <= 23))),
    CONSTRAINT notif_weekly_id_check CHECK ((id = 1)),
    CONSTRAINT notif_weekly_minute_check CHECK (((minute >= 0) AND (minute <= 59)))
);


--
-- Name: notification_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_reads (
    notification_id bigint NOT NULL,
    user_id uuid NOT NULL,
    read_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.notifications ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: notify_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notify_settings (
    id boolean DEFAULT true NOT NULL,
    daily_cap integer DEFAULT 5 NOT NULL,
    digest_enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT notify_settings_daily_cap_check CHECK (((daily_cap >= 1) AND (daily_cap <= 50))),
    CONSTRAINT notify_settings_id_check CHECK (id)
);


--
-- Name: opportunities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.opportunities (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    section text NOT NULL,
    title text NOT NULL,
    org text NOT NULL,
    kind text,
    description text NOT NULL,
    specialties text[] DEFAULT '{}'::text[] NOT NULL,
    audience text,
    conditions text,
    opens_at date,
    closes_at date,
    apply_url text,
    source_url text NOT NULL,
    last_verified date DEFAULT CURRENT_DATE NOT NULL,
    status text DEFAULT 'published'::text NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    alumni_id bigint,
    CONSTRAINT opportunities_apply_url_check CHECK (((apply_url IS NULL) OR (apply_url ~ '^https://[^\s]{4,250}$'::text))),
    CONSTRAINT opportunities_audience_check CHECK (((audience IS NULL) OR (char_length(audience) <= 200))),
    CONSTRAINT opportunities_check CHECK (((opens_at IS NULL) OR (closes_at IS NULL) OR (closes_at >= opens_at))),
    CONSTRAINT opportunities_conditions_check CHECK (((conditions IS NULL) OR (char_length(conditions) <= 2000))),
    CONSTRAINT opportunities_description_check CHECK (((char_length(description) >= 10) AND (char_length(description) <= 4000))),
    CONSTRAINT opportunities_kind_check CHECK (((kind IS NULL) OR (char_length(kind) <= 60))),
    CONSTRAINT opportunities_org_check CHECK (((char_length(org) >= 2) AND (char_length(org) <= 160))),
    CONSTRAINT opportunities_section_check CHECK ((section = ANY (ARRAY['scholarships_training'::text, 'jobs'::text, 'conferences_competitions'::text, 'career'::text]))),
    CONSTRAINT opportunities_source_url_check CHECK ((source_url ~ '^https://[^\s]{4,250}$'::text)),
    CONSTRAINT opportunities_specialties_check CHECK ((COALESCE(array_length(specialties, 1), 0) <= 20)),
    CONSTRAINT opportunities_status_check CHECK ((status = ANY (ARRAY['published'::text, 'hidden'::text, 'pending'::text]))),
    CONSTRAINT opportunities_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 200)))
);


--
-- Name: opportunities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.opportunities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: opportunities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.opportunities_id_seq OWNED BY public.opportunities.id;


--
-- Name: opportunities_live; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.opportunities_live WITH (security_invoker='on') AS
 SELECT id,
    created_at,
    updated_at,
    created_by,
    section,
    title,
    org,
    kind,
    description,
    specialties,
    audience,
    conditions,
    opens_at,
    closes_at,
    apply_url,
    source_url,
    last_verified,
    status,
    deleted_at,
    deleted_by,
    alumni_id,
    public.opp_state(opens_at, closes_at) AS state,
    (closes_at - ((now() AT TIME ZONE 'Africa/Cairo'::text))::date) AS days_left
   FROM public.opportunities o
  WHERE ((status = 'published'::text) AND (deleted_at IS NULL));


--
-- Name: pending_profile_writes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_profile_writes (
    id bigint NOT NULL,
    email text NOT NULL,
    ip text NOT NULL,
    at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: pending_profile_writes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pending_profile_writes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pending_profile_writes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pending_profile_writes_id_seq OWNED BY public.pending_profile_writes.id;


--
-- Name: pending_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_profiles (
    email text NOT NULL,
    faculty text NOT NULL,
    department text NOT NULL,
    year integer NOT NULL,
    track text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '14 days'::interval) NOT NULL
);


--
-- Name: portfolio_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.portfolio_items (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    kind text NOT NULL,
    title text NOT NULL,
    org text,
    role text,
    start_date date,
    end_date date,
    description text,
    link text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT portfolio_items_dates_check CHECK (((end_date IS NULL) OR (start_date IS NULL) OR (end_date >= start_date))),
    CONSTRAINT portfolio_items_desc_check CHECK (((description IS NULL) OR (char_length(description) <= 2000))),
    CONSTRAINT portfolio_items_kind_check CHECK ((kind = ANY (ARRAY['course'::text, 'certificate'::text, 'project'::text, 'research'::text, 'volunteer'::text, 'award'::text, 'skill'::text, 'work'::text]))),
    CONSTRAINT portfolio_items_link_check CHECK (((link IS NULL) OR ((char_length(link) <= 400) AND (link ~* '^https?://[^\s]+$'::text)))),
    CONSTRAINT portfolio_items_org_check CHECK (((org IS NULL) OR (char_length(org) <= 200))),
    CONSTRAINT portfolio_items_role_check CHECK (((role IS NULL) OR (char_length(role) <= 120))),
    CONSTRAINT portfolio_items_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 200)))
);


--
-- Name: TABLE portfolio_items; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.portfolio_items IS 'عناصر الملف العلمي اللي بيدخلها الطالب بنفسه. مفيش بيانات مولّدة أو مزوّدة من المنصة.';


--
-- Name: portfolio_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.portfolio_items ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.portfolio_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: portfolio_profile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.portfolio_profile (
    user_id uuid NOT NULL,
    headline text,
    summary text,
    skills text[] DEFAULT '{}'::text[] NOT NULL,
    interests text[] DEFAULT '{}'::text[] NOT NULL,
    goal text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    show_email boolean DEFAULT false NOT NULL,
    CONSTRAINT portfolio_profile_goal_check CHECK (((goal IS NULL) OR (char_length(goal) <= 300))),
    CONSTRAINT portfolio_profile_headline_check CHECK (((headline IS NULL) OR (char_length(headline) <= 160))),
    CONSTRAINT portfolio_profile_interests_check CHECK ((COALESCE(array_length(interests, 1), 0) <= 20)),
    CONSTRAINT portfolio_profile_skills_check CHECK ((COALESCE(array_length(skills, 1), 0) <= 40)),
    CONSTRAINT portfolio_profile_summary_check CHECK (((summary IS NULL) OR (char_length(summary) <= 1200)))
);


--
-- Name: TABLE portfolio_profile; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.portfolio_profile IS 'وصف الطالب لنفسه (نبذة + مهارات + اهتمامات + هدف) — أساس الـCV والتوصيات. كلها من إدخال الطالب.';


--
-- Name: COLUMN portfolio_profile.show_email; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.portfolio_profile.show_email IS 'هل يظهر بريد الطالب في الـCV؟ افتراضيًا مخفي لحد ما الطالب يفعّله بنفسه.';


--
-- Name: profile_change_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profile_change_requests (
    id bigint NOT NULL,
    profile_id uuid NOT NULL,
    req_faculty text,
    req_department text,
    req_year smallint,
    req_track text,
    note text,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    decided_by uuid,
    decided_at timestamp with time zone,
    decision_note text,
    CONSTRAINT profile_change_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: profile_change_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.profile_change_requests ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.profile_change_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: profile_scopes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profile_scopes (
    faculty text NOT NULL,
    department text NOT NULL,
    year integer NOT NULL,
    track text DEFAULT ''::text NOT NULL
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    full_name text,
    faculty text,
    department text,
    year smallint,
    role text DEFAULT 'student'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    avatar_path text,
    email text,
    track text,
    status text DEFAULT 'active'::text NOT NULL,
    lang text DEFAULT 'ar'::text NOT NULL,
    account_kind text DEFAULT 'student'::text NOT NULL,
    email_verified_at timestamp with time zone,
    account_type text DEFAULT 'student'::text NOT NULL,
    CONSTRAINT profiles_account_kind_chk CHECK ((account_kind = ANY (ARRAY['student'::text, 'alumni'::text]))),
    CONSTRAINT profiles_account_type_check CHECK ((account_type = ANY (ARRAY['student'::text, 'alumni'::text, 'student_azhar'::text, 'student_other'::text, 'alumni_azhar'::text, 'alumni_other'::text, 'parent'::text, 'professor'::text]))),
    CONSTRAINT profiles_faculty_valid CHECK (((faculty IS NULL) OR (faculty = ANY (public.faculty_ids())))),
    CONSTRAINT profiles_lang_check CHECK ((lang = ANY (ARRAY['en'::text, 'ar'::text]))),
    CONSTRAINT profiles_status_check CHECK ((status = ANY (ARRAY['active'::text, 'suspended'::text])))
);


--
-- Name: COLUMN profiles.email_verified_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.profiles.email_verified_at IS 'When the student proved the address with the code from the confirmation email. NULL means the notice stays on screen.';


--
-- Name: program_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.program_settings (
    program_id text NOT NULL,
    is_open boolean,
    hours text,
    lang text,
    duration text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    about text,
    highlight_title text,
    highlight_text text,
    why text[],
    careers text[],
    gains text[],
    CONSTRAINT program_settings_about_check CHECK (((about IS NULL) OR (char_length(about) <= 2000))),
    CONSTRAINT program_settings_careers_check CHECK (((careers IS NULL) OR (COALESCE(array_length(careers, 1), 0) <= 25))),
    CONSTRAINT program_settings_duration_check CHECK (((duration IS NULL) OR (char_length(duration) <= 120))),
    CONSTRAINT program_settings_gains_check CHECK (((gains IS NULL) OR (COALESCE(array_length(gains, 1), 0) <= 10))),
    CONSTRAINT program_settings_highlight_text_check CHECK (((highlight_text IS NULL) OR (char_length(highlight_text) <= 1000))),
    CONSTRAINT program_settings_highlight_title_check CHECK (((highlight_title IS NULL) OR (char_length(highlight_title) <= 160))),
    CONSTRAINT program_settings_hours_check CHECK (((hours IS NULL) OR (char_length(hours) <= 120))),
    CONSTRAINT program_settings_lang_check CHECK (((lang IS NULL) OR (char_length(lang) <= 120))),
    CONSTRAINT program_settings_program_id_check CHECK ((program_id ~ '^[a-z0-9_-]{2,40}$'::text)),
    CONSTRAINT program_settings_why_check CHECK (((why IS NULL) OR (COALESCE(array_length(why, 1), 0) <= 10)))
);


--
-- Name: push_secret; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_secret (
    id boolean DEFAULT true NOT NULL,
    token text,
    token_hash text,
    CONSTRAINT push_secret_id_check CHECK (id)
);


--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth_key text NOT NULL,
    user_agent text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_ok_at timestamp with time zone,
    failed_count smallint DEFAULT 0 NOT NULL
);


--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.push_subscriptions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.push_subscriptions_id_seq OWNED BY public.push_subscriptions.id;


--
-- Name: rate_buckets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rate_buckets (
    key text NOT NULL,
    hits timestamp with time zone[] DEFAULT '{}'::timestamp with time zone[] NOT NULL
);


--
-- Name: rate_secret; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rate_secret (
    id integer DEFAULT 1 NOT NULL,
    v text,
    token_hash text,
    CONSTRAINT rate_secret_id_check CHECK ((id = 1))
);


--
-- Name: research_resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.research_resources (
    id text NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    name text NOT NULL,
    ar text NOT NULL,
    url text NOT NULL,
    kind text NOT NULL,
    access text DEFAULT 'free'::text NOT NULL,
    level text DEFAULT 'beginner'::text NOT NULL,
    disc text[] NOT NULL,
    about text NOT NULL,
    uses text[] DEFAULT '{}'::text[] NOT NULL,
    note text,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT research_resources_about_check CHECK (((char_length(about) >= 20) AND (char_length(about) <= 1000))),
    CONSTRAINT research_resources_access_check CHECK ((access = ANY (ARRAY['free'::text, 'subscription'::text]))),
    CONSTRAINT research_resources_ar_check CHECK (((char_length(ar) >= 2) AND (char_length(ar) <= 160))),
    CONSTRAINT research_resources_disc_check CHECK ((((array_length(disc, 1) >= 1) AND (array_length(disc, 1) <= 4)) AND (disc <@ ARRAY['physics'::text, 'math'::text, 'chemistry'::text, 'biology'::text, 'botany'::text, 'zoology'::text, 'astro'::text, 'cs'::text, 'ai'::text]))),
    CONSTRAINT research_resources_id_check CHECK ((id ~ '^[a-z0-9-]{3,40}$'::text)),
    CONSTRAINT research_resources_kind_check CHECK ((kind = ANY (ARRAY['database'::text, 'repository'::text, 'publisher'::text, 'data'::text, 'tool'::text, 'course'::text, 'index'::text, 'opportunity'::text]))),
    CONSTRAINT research_resources_level_check CHECK ((level = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text]))),
    CONSTRAINT research_resources_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120))),
    CONSTRAINT research_resources_note_check CHECK (((note IS NULL) OR (char_length(note) <= 300))),
    CONSTRAINT research_resources_pos_check CHECK (((pos >= 0) AND (pos <= 9999))),
    CONSTRAINT research_resources_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT research_resources_url_check CHECK ((url ~ '^https://[^\s]{4,255}$'::text)),
    CONSTRAINT research_resources_uses_check CHECK (((COALESCE(array_length(uses, 1), 0) >= 1) AND (COALESCE(array_length(uses, 1), 0) <= 6)))
);


--
-- Name: resource_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.resource_categories (
    id text NOT NULL,
    ar text NOT NULL,
    icon text DEFAULT 'books'::text NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    en text,
    CONSTRAINT resource_categories_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 60))),
    CONSTRAINT resource_categories_icon_check CHECK ((icon ~ '^[a-z][a-z-]{0,30}$'::text)),
    CONSTRAINT resource_categories_id_check CHECK ((id ~ '^[a-z][a-z0-9-]{0,30}$'::text)),
    CONSTRAINT resource_categories_pos_check CHECK (((pos >= 0) AND (pos <= 99)))
);


--
-- Name: COLUMN resource_categories.en; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.resource_categories.en IS 'English category name shown when the site language is English. NULL falls back to the Arabic name.';


--
-- Name: root_admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.root_admins (
    user_id uuid NOT NULL
);


--
-- Name: sample_suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sample_suggestions (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    name_ar text NOT NULL,
    name_en text NOT NULL,
    img_4x text NOT NULL,
    img_10x text NOT NULL,
    img_40x text NOT NULL,
    img_100x text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL
);


--
-- Name: sample_suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sample_suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sample_suggestions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sample_suggestions_id_seq OWNED BY public.sample_suggestions.id;


--
-- Name: scheduled_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scheduled_notifications (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text,
    faculty text,
    department text,
    year smallint,
    send_at timestamp with time zone NOT NULL,
    tz text DEFAULT 'Africa/Cairo'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    sent_at timestamp with time zone,
    sent_notification_id bigint,
    CONSTRAINT scheduled_notifications_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT scheduled_notifications_link_check CHECK (((link IS NULL) OR ((char_length(link) <= 200) AND (link ~~ '/%'::text)))),
    CONSTRAINT scheduled_notifications_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'sent'::text, 'canceled'::text]))),
    CONSTRAINT scheduled_notifications_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 140))),
    CONSTRAINT scheduled_notifications_tz_check CHECK (((char_length(tz) >= 3) AND (char_length(tz) <= 40)))
);


--
-- Name: scheduled_notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.scheduled_notifications ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.scheduled_notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedules (
    id bigint NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text,
    day smallint NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    course text NOT NULL,
    kind text DEFAULT 'lecture'::text NOT NULL,
    room text,
    instructor text,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    sched_type text DEFAULT 'lecture'::text NOT NULL,
    exam_date date,
    CONSTRAINT schedules_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT schedules_check CHECK ((end_time > start_time)),
    CONSTRAINT schedules_course_check CHECK (((char_length(course) >= 1) AND (char_length(course) <= 120))),
    CONSTRAINT schedules_day_check CHECK (((day >= 1) AND (day <= 7))),
    CONSTRAINT schedules_exam_date_chk CHECK (((sched_type <> 'exam'::text) OR (exam_date IS NOT NULL))),
    CONSTRAINT schedules_instructor_check CHECK (((instructor IS NULL) OR (char_length(instructor) <= 80))),
    CONSTRAINT schedules_kind_check CHECK ((kind = ANY (ARRAY['lecture'::text, 'section'::text, 'lab'::text]))),
    CONSTRAINT schedules_room_check CHECK (((room IS NULL) OR (char_length(room) <= 60))),
    CONSTRAINT schedules_sched_type_check CHECK ((sched_type = ANY (ARRAY['lecture'::text, 'exam'::text]))),
    CONSTRAINT schedules_track_check CHECK (((track IS NULL) OR (char_length(track) <= 60))),
    CONSTRAINT schedules_year_check CHECK (((year >= 1) AND (year <= 4)))
);


--
-- Name: schedules_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.schedules ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.schedules_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: scholarships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scholarships (
    id text NOT NULL,
    sort integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    ar text NOT NULL,
    country text NOT NULL,
    cc text[] DEFAULT '{}'::text[] NOT NULL,
    levels text[] DEFAULT '{}'::text[] NOT NULL,
    fields text[] DEFAULT '{}'::text[] NOT NULL,
    coverage text[] DEFAULT '{}'::text[] NOT NULL,
    eligibility text[] DEFAULT '{}'::text[] NOT NULL,
    conditions text[] DEFAULT '{}'::text[] NOT NULL,
    deadline text DEFAULT ''::text NOT NULL,
    status_note text,
    url text NOT NULL,
    extra_label text,
    extra_url text,
    pub text DEFAULT 'published'::text NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    coverage_en text[],
    eligibility_en text[],
    conditions_en text[],
    deadline_en text,
    status_note_en text,
    country_en text,
    extra_label_en text,
    deadline_on date,
    CONSTRAINT scholarships_ar_check CHECK (((char_length(ar) >= 2) AND (char_length(ar) <= 200))),
    CONSTRAINT scholarships_cc_check CHECK ((COALESCE(array_length(cc, 1), 0) <= 10)),
    CONSTRAINT scholarships_check CHECK (((extra_label IS NULL) = (extra_url IS NULL))),
    CONSTRAINT scholarships_conditions_check CHECK ((COALESCE(array_length(conditions, 1), 0) <= 30)),
    CONSTRAINT scholarships_country_check CHECK (((char_length(country) >= 1) AND (char_length(country) <= 100))),
    CONSTRAINT scholarships_coverage_check CHECK ((COALESCE(array_length(coverage, 1), 0) <= 30)),
    CONSTRAINT scholarships_deadline_check CHECK ((char_length(deadline) <= 600)),
    CONSTRAINT scholarships_eligibility_check CHECK ((COALESCE(array_length(eligibility, 1), 0) <= 30)),
    CONSTRAINT scholarships_extra_label_check CHECK (((extra_label IS NULL) OR (char_length(extra_label) <= 100))),
    CONSTRAINT scholarships_extra_url_check CHECK (((extra_url IS NULL) OR (extra_url ~ '^https://[^\s]{4,250}$'::text))),
    CONSTRAINT scholarships_fields_check CHECK ((fields <@ ARRAY['all'::text, 'physics'::text, 'math'::text, 'chemistry'::text, 'astromet'::text, 'geology'::text, 'zoology'::text, 'botmicro'::text])),
    CONSTRAINT scholarships_id_check CHECK ((id ~ '^[a-z0-9][a-z0-9-]{1,59}$'::text)),
    CONSTRAINT scholarships_levels_check CHECK ((levels <@ ARRAY['master'::text, 'phd'::text, 'diploma'::text, 'research'::text])),
    CONSTRAINT scholarships_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 200))),
    CONSTRAINT scholarships_pub_check CHECK ((pub = ANY (ARRAY['published'::text, 'hidden'::text]))),
    CONSTRAINT scholarships_status_note_check CHECK (((status_note IS NULL) OR (char_length(status_note) <= 300))),
    CONSTRAINT scholarships_url_check CHECK ((url ~ '^https://[^\s]{4,250}$'::text))
);


--
-- Name: search_misses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.search_misses (
    id bigint NOT NULL,
    term text NOT NULL,
    lang text,
    faculty text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: search_misses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.search_misses_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: search_misses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.search_misses_id_seq OWNED BY public.search_misses.id;


--
-- Name: session_activity; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session_activity (
    session_id uuid NOT NULL,
    user_id uuid NOT NULL,
    first_seen timestamp with time zone DEFAULT now() NOT NULL,
    last_seen timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE session_activity; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.session_activity IS 'آخر استخدام لكل جلسة دخول. يكتبها الـWorker فقط عند تجديد التوكن.';


--
-- Name: site_content; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_content (
    key text NOT NULL,
    value text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT site_content_key_check CHECK ((key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'::text)),
    CONSTRAINT site_content_value_check CHECK ((char_length(value) <= 4000))
);


--
-- Name: site_content_draft; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_content_draft (
    key text NOT NULL,
    value text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT site_content_draft_key_check CHECK ((key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'::text)),
    CONSTRAINT site_content_draft_value_check CHECK ((char_length(value) <= 4000))
);


--
-- Name: site_dict; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_dict (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    en text NOT NULL,
    ar text NOT NULL,
    def text NOT NULL,
    subject text NOT NULL,
    area text DEFAULT 'عام'::text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    linkable boolean DEFAULT false NOT NULL,
    CONSTRAINT site_dict_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 120))),
    CONSTRAINT site_dict_area_check CHECK (((char_length(area) >= 1) AND (char_length(area) <= 120))),
    CONSTRAINT site_dict_def_check CHECK (((char_length(def) >= 5) AND (char_length(def) <= 1500))),
    CONSTRAINT site_dict_en_check CHECK (((char_length(en) >= 1) AND (char_length(en) <= 120))),
    CONSTRAINT site_dict_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT site_dict_subject_check CHECK ((subject = ANY (ARRAY['physics'::text, 'chemistry'::text, 'astromet'::text, 'botany'::text, 'micro'::text, 'math'::text, 'cs'::text, 'geology'::text, 'zoology'::text])))
);


--
-- Name: site_dict_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.site_dict ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.site_dict_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: site_faq; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_faq (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    q text NOT NULL,
    a text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    lang text DEFAULT 'ar'::text NOT NULL,
    CONSTRAINT site_faq_a_check CHECK (((char_length(a) >= 4) AND (char_length(a) <= 4000))),
    CONSTRAINT site_faq_pos_check CHECK (((pos >= 0) AND (pos <= 999))),
    CONSTRAINT site_faq_q_check CHECK (((char_length(q) >= 4) AND (char_length(q) <= 300))),
    CONSTRAINT site_faq_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text])))
);


--
-- Name: COLUMN site_faq.lang; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.site_faq.lang IS 'Language of this row: ar or en. One row per language.';


--
-- Name: site_faq_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.site_faq_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: site_faq_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.site_faq_id_seq OWNED BY public.site_faq.id;


--
-- Name: site_switches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_switches (
    key text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT site_switches_key_check CHECK ((key ~ '^[a-z]{3,20}$'::text))
);


--
-- Name: student_activity; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_activity (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    kind text NOT NULL,
    detail text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT student_activity_kind_check CHECK ((kind = ANY (ARRAY['file_open'::text, 'tool_use'::text, 'note_sent'::text, 'note_read'::text, 'login'::text])))
);


--
-- Name: student_activity_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.student_activity_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: student_activity_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.student_activity_id_seq OWNED BY public.student_activity.id;


--
-- Name: study_active; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_active (
    user_id uuid NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    planned_seconds integer NOT NULL,
    CONSTRAINT study_active_planned_seconds_check CHECK (((planned_seconds >= 60) AND (planned_seconds <= 7200)))
);


--
-- Name: study_board; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_board (
    user_id uuid NOT NULL,
    nickname text NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT study_board_nickname_check CHECK (((char_length(nickname) >= 2) AND (char_length(nickname) <= 100)))
);


--
-- Name: study_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_daily (
    user_id uuid NOT NULL,
    day date NOT NULL,
    seconds integer DEFAULT 0 NOT NULL,
    CONSTRAINT study_daily_seconds_check CHECK ((seconds >= 0))
);


--
-- Name: suggestion_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suggestion_status_history (
    id bigint NOT NULL,
    suggestion_id bigint NOT NULL,
    status text NOT NULL,
    changed_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT suggestion_status_history_status_check CHECK ((status = ANY (ARRAY['received'::text, 'reviewing'::text, 'working'::text, 'done'::text, 'closed'::text])))
);


--
-- Name: suggestion_status_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.suggestion_status_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: suggestion_status_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.suggestion_status_history_id_seq OWNED BY public.suggestion_status_history.id;


--
-- Name: suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suggestions (
    id bigint NOT NULL,
    ref text NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    target_section text NOT NULL,
    description text NOT NULL,
    attachment_key text,
    user_id uuid NOT NULL,
    contact_name text NOT NULL,
    contact_email text NOT NULL,
    status text DEFAULT 'received'::text NOT NULL,
    admin_notes text,
    archived boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by uuid,
    CONSTRAINT suggestions_admin_notes_check CHECK (((admin_notes IS NULL) OR (char_length(admin_notes) <= 2000))),
    CONSTRAINT suggestions_attachment_key_check CHECK (((attachment_key IS NULL) OR (attachment_key ~ '^sugg/[0-9a-f-]{36}/[a-z0-9-]+\.(jpg|jpeg|png|webp)$'::text))),
    CONSTRAINT suggestions_category_check CHECK ((category = ANY (ARRAY['suggestion'::text, 'complaint'::text, 'technical'::text, 'inquiry'::text, 'praise'::text, 'sample'::text]))),
    CONSTRAINT suggestions_contact_email_check CHECK (((contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND (char_length(contact_email) <= 120))),
    CONSTRAINT suggestions_contact_name_check CHECK (((char_length(contact_name) >= 2) AND (char_length(contact_name) <= 80))),
    CONSTRAINT suggestions_description_check CHECK (((char_length(description) >= 20) AND (char_length(description) <= 4000))),
    CONSTRAINT suggestions_status_check CHECK ((status = ANY (ARRAY['received'::text, 'reviewing'::text, 'working'::text, 'done'::text, 'closed'::text]))),
    CONSTRAINT suggestions_target_section_check CHECK (((char_length(target_section) >= 2) AND (char_length(target_section) <= 80))),
    CONSTRAINT suggestions_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 120)))
);


--
-- Name: suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: suggestions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.suggestions_id_seq OWNED BY public.suggestions.id;


--
-- Name: term_answers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_answers (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    term_id integer NOT NULL,
    correct boolean NOT NULL,
    points smallint DEFAULT 0 NOT NULL,
    answered_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: term_answers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.term_answers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: term_answers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.term_answers_id_seq OWNED BY public.term_answers.id;


--
-- Name: term_misses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_misses (
    q text NOT NULL,
    n integer DEFAULT 1 NOT NULL,
    last_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_misses_q_check CHECK (((char_length(q) >= 2) AND (char_length(q) <= 60)))
);


--
-- Name: term_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_reports (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    subject text NOT NULL,
    en text NOT NULL,
    note text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_reports_en_check CHECK (((char_length(btrim(en)) >= 2) AND (char_length(btrim(en)) <= 80))),
    CONSTRAINT term_reports_note_check CHECK (((char_length(btrim(note)) >= 5) AND (char_length(btrim(note)) <= 500))),
    CONSTRAINT term_reports_status_check CHECK ((status = ANY (ARRAY['open'::text, 'done'::text]))),
    CONSTRAINT term_reports_subject_check CHECK (((char_length(subject) >= 2) AND (char_length(subject) <= 20)))
);


--
-- Name: term_reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.term_reports ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.term_reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: term_srs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_srs (
    user_id uuid NOT NULL,
    term_id integer NOT NULL,
    stage smallint DEFAULT 0 NOT NULL,
    due_on date DEFAULT CURRENT_DATE NOT NULL,
    asked integer DEFAULT 0 NOT NULL,
    correct integer DEFAULT 0 NOT NULL,
    answered_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: term_suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_suggestions (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    subject text NOT NULL,
    area text NOT NULL,
    en text NOT NULL,
    ar text NOT NULL,
    def text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_suggestions_ar_check CHECK (((char_length(btrim(ar)) >= 2) AND (char_length(btrim(ar)) <= 80))),
    CONSTRAINT term_suggestions_area_check CHECK (((char_length(area) >= 1) AND (char_length(area) <= 60))),
    CONSTRAINT term_suggestions_def_check CHECK (((char_length(btrim(def)) >= 10) AND (char_length(btrim(def)) <= 600))),
    CONSTRAINT term_suggestions_en_check CHECK (((char_length(btrim(en)) >= 2) AND (char_length(btrim(en)) <= 80))),
    CONSTRAINT term_suggestions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'rejected'::text]))),
    CONSTRAINT term_suggestions_subject_check CHECK ((subject = ANY (ARRAY['physics'::text, 'chemistry'::text, 'astromet'::text, 'botany'::text, 'micro'::text, 'math'::text, 'cs'::text, 'geology'::text, 'zoology'::text])))
);


--
-- Name: term_suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.term_suggestions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.term_suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: v_alumni_opportunities; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_alumni_opportunities AS
 SELECT o.id,
    o.title,
    o.org,
    o.kind,
    o.section,
    o.description,
    o.specialties,
    o.opens_at,
    o.closes_at,
    o.apply_url,
    o.source_url,
    o.last_verified,
    o.created_at,
    o.alumni_id,
    ap.full_name AS posted_by,
    o.status
   FROM (public.opportunities o
     LEFT JOIN public.alumni_profiles ap ON ((ap.id = o.alumni_id)))
  WHERE ((o.alumni_id IS NOT NULL) AND (o.deleted_at IS NULL) AND (o.status = ANY (ARRAY['published'::text, 'pending'::text])) AND (o.section = ANY (ARRAY['jobs'::text, 'career'::text, 'scholarships_training'::text])) AND ((o.closes_at IS NULL) OR (o.closes_at >= CURRENT_DATE)) AND public.switch_on('alumni'::text));


--
-- Name: v_alumni_public; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_alumni_public AS
 SELECT id,
    full_name,
    faculty,
    department,
    grad_year,
    job_title,
    employer,
    city,
    country,
    linkedin_url,
    portfolio_url,
    open_to_mentoring,
    mentoring_topics,
    verification,
    visibility,
    dept_id,
    program_id,
    full_name_ar,
    full_name_en
   FROM public.alumni_profiles a
  WHERE ((status = 'published'::text) AND (deleted_at IS NULL) AND (visibility = ANY (ARRAY['public'::text, 'members'::text])) AND public.switch_on('alumnidir'::text) AND public.is_active_user());


--
-- Name: weekly_notice; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.weekly_notice (
    id boolean DEFAULT true NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    weekday smallint DEFAULT 4 NOT NULL,
    at_time time without time zone DEFAULT '19:00:00'::time without time zone NOT NULL,
    tz text DEFAULT 'Africa/Cairo'::text NOT NULL,
    first_at timestamp with time zone DEFAULT '2026-12-10 17:00:00+00'::timestamp with time zone NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT weekly_notice_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT weekly_notice_id_check CHECK (id),
    CONSTRAINT weekly_notice_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 140))),
    CONSTRAINT weekly_notice_weekday_check CHECK (((weekday >= 1) AND (weekday <= 7)))
);


--
-- Name: yt_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_cycles (
    id bigint NOT NULL,
    label text NOT NULL,
    status text DEFAULT 'announced'::text NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    announced_at timestamp with time zone,
    executed_at timestamp with time zone,
    executed_by uuid,
    executed_count integer,
    undone_at timestamp with time zone,
    undone_by uuid,
    CONSTRAINT yt_cycles_status_check CHECK ((status = ANY (ARRAY['announced'::text, 'executed'::text, 'undone'::text])))
);


--
-- Name: TABLE yt_cycles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_cycles IS 'دورة العام الدراسي الجديد: إعلان واحد، تنفيذ مرة واحدة، وتراجع.';


--
-- Name: yt_cycles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.yt_cycles ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.yt_cycles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: yt_replies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_replies (
    id bigint NOT NULL,
    cycle_id bigint NOT NULL,
    user_id uuid NOT NULL,
    choice text NOT NULL,
    new_track text,
    replied_at timestamp with time zone DEFAULT now() NOT NULL,
    applied boolean DEFAULT false NOT NULL,
    CONSTRAINT yt_replies_choice_check CHECK ((choice = ANY (ARRAY['promoted'::text, 'stayed'::text, 'graduated'::text])))
);


--
-- Name: TABLE yt_replies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_replies IS 'رد الطالب على إعلان العام الدراسي: انتقال / بقاء / تخرج (+ المسار الجديد).';


--
-- Name: yt_replies_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.yt_replies ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.yt_replies_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: yt_snapshot; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_snapshot (
    cycle_id bigint NOT NULL,
    user_id uuid NOT NULL,
    old_year smallint,
    old_track text,
    old_role text,
    old_status text,
    new_year smallint,
    new_track text
);


--
-- Name: TABLE yt_snapshot; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_snapshot IS 'نسخة بيانات كل حساب قبل التنفيذ، عشان زر التراجع يرجّع كل حاجة زي ما كانت.';


--
-- Name: agent_feedback id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_feedback ALTER COLUMN id SET DEFAULT nextval('public.agent_feedback_id_seq'::regclass);


--
-- Name: calc_saves id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calc_saves ALTER COLUMN id SET DEFAULT nextval('public.calc_saves_id_seq'::regclass);


--
-- Name: classmate_notes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classmate_notes ALTER COLUMN id SET DEFAULT nextval('public.classmate_notes_id_seq'::regclass);


--
-- Name: content_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_history ALTER COLUMN id SET DEFAULT nextval('public.content_history_id_seq'::regclass);


--
-- Name: error_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_logs ALTER COLUMN id SET DEFAULT nextval('public.error_logs_id_seq'::regclass);


--
-- Name: experiences id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences ALTER COLUMN id SET DEFAULT nextval('public.experiences_id_seq'::regclass);


--
-- Name: file_share_links id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_share_links ALTER COLUMN id SET DEFAULT nextval('public.file_share_links_id_seq'::regclass);


--
-- Name: grade_scale id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grade_scale ALTER COLUMN id SET DEFAULT nextval('public.grade_scale_id_seq'::regclass);


--
-- Name: haemo_results id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.haemo_results ALTER COLUMN id SET DEFAULT nextval('public.haemo_results_id_seq'::regclass);


--
-- Name: inbox_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages ALTER COLUMN id SET DEFAULT nextval('public.inbox_messages_id_seq'::regclass);


--
-- Name: interest_suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interest_suggestions ALTER COLUMN id SET DEFAULT nextval('public.interest_suggestions_id_seq'::regclass);


--
-- Name: lab_sims id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_sims ALTER COLUMN id SET DEFAULT nextval('public.lab_sims_id_seq'::regclass);


--
-- Name: news id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.news ALTER COLUMN id SET DEFAULT nextval('public.news_id_seq'::regclass);


--
-- Name: opportunities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.opportunities ALTER COLUMN id SET DEFAULT nextval('public.opportunities_id_seq'::regclass);


--
-- Name: pending_profile_writes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profile_writes ALTER COLUMN id SET DEFAULT nextval('public.pending_profile_writes_id_seq'::regclass);


--
-- Name: push_subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions ALTER COLUMN id SET DEFAULT nextval('public.push_subscriptions_id_seq'::regclass);


--
-- Name: sample_suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sample_suggestions ALTER COLUMN id SET DEFAULT nextval('public.sample_suggestions_id_seq'::regclass);


--
-- Name: search_misses id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.search_misses ALTER COLUMN id SET DEFAULT nextval('public.search_misses_id_seq'::regclass);


--
-- Name: site_faq id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_faq ALTER COLUMN id SET DEFAULT nextval('public.site_faq_id_seq'::regclass);


--
-- Name: student_activity id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_activity ALTER COLUMN id SET DEFAULT nextval('public.student_activity_id_seq'::regclass);


--
-- Name: suggestion_status_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history ALTER COLUMN id SET DEFAULT nextval('public.suggestion_status_history_id_seq'::regclass);


--
-- Name: suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions ALTER COLUMN id SET DEFAULT nextval('public.suggestions_id_seq'::regclass);


--
-- Name: term_answers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_answers ALTER COLUMN id SET DEFAULT nextval('public.term_answers_id_seq'::regclass);


--
-- Name: about_comment_reports about_comment_reports_comment_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_comment_id_user_id_key UNIQUE (comment_id, user_id);


--
-- Name: about_comment_reports about_comment_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_pkey PRIMARY KEY (id);


--
-- Name: about_comments about_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comments
    ADD CONSTRAINT about_comments_pkey PRIMARY KEY (id);


--
-- Name: about_hearts about_hearts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_hearts
    ADD CONSTRAINT about_hearts_pkey PRIMARY KEY (user_id);


--
-- Name: academic_calendar academic_calendar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.academic_calendar
    ADD CONSTRAINT academic_calendar_pkey PRIMARY KEY (id);


--
-- Name: academic_courses academic_courses_faculty_dept_year_track_term_pos_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.academic_courses
    ADD CONSTRAINT academic_courses_faculty_dept_year_track_term_pos_key UNIQUE (faculty, dept, year, track, term, pos);


--
-- Name: academic_courses academic_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.academic_courses
    ADD CONSTRAINT academic_courses_pkey PRIMARY KEY (id);


--
-- Name: activities activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id);


--
-- Name: activity_committees activity_committees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_committees
    ADD CONSTRAINT activity_committees_pkey PRIMARY KEY (id);


--
-- Name: activity_join_requests activity_join_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_join_requests
    ADD CONSTRAINT activity_join_requests_pkey PRIMARY KEY (id);


--
-- Name: admin_audit admin_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit
    ADD CONSTRAINT admin_audit_pkey PRIMARY KEY (id);


--
-- Name: admin_grants admin_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_grants
    ADD CONSTRAINT admin_grants_pkey PRIMARY KEY (id);


--
-- Name: admin_notif_reads admin_notif_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notif_reads
    ADD CONSTRAINT admin_notif_reads_pkey PRIMARY KEY (user_id, notif_key);


--
-- Name: admin_requests admin_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_pkey PRIMARY KEY (id);


--
-- Name: agent_feedback agent_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_feedback
    ADD CONSTRAINT agent_feedback_pkey PRIMARY KEY (id);


--
-- Name: alumni_contact_requests alumni_contact_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_contact_requests
    ADD CONSTRAINT alumni_contact_requests_pkey PRIMARY KEY (id);


--
-- Name: alumni_profiles alumni_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_profiles
    ADD CONSTRAINT alumni_profiles_pkey PRIMARY KEY (id);


--
-- Name: batch_links batch_links_faculty_category_department_year_track_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.batch_links
    ADD CONSTRAINT batch_links_faculty_category_department_year_track_key UNIQUE (faculty, category, department, year, track);


--
-- Name: batch_links batch_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.batch_links
    ADD CONSTRAINT batch_links_pkey PRIMARY KEY (id);


--
-- Name: calc_saves calc_saves_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calc_saves
    ADD CONSTRAINT calc_saves_pkey PRIMARY KEY (id);


--
-- Name: classmate_notes classmate_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classmate_notes
    ADD CONSTRAINT classmate_notes_pkey PRIMARY KEY (id);


--
-- Name: community_group_link_history community_group_link_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_group_link_history
    ADD CONSTRAINT community_group_link_history_pkey PRIMARY KEY (id);


--
-- Name: community_group_reports community_group_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_group_reports
    ADD CONSTRAINT community_group_reports_pkey PRIMARY KEY (id);


--
-- Name: community_groups community_groups_faculty_kind_seq_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_groups
    ADD CONSTRAINT community_groups_faculty_kind_seq_key UNIQUE (faculty, kind, seq) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: community_groups community_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_groups
    ADD CONSTRAINT community_groups_pkey PRIMARY KEY (id);


--
-- Name: content_history content_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_history
    ADD CONSTRAINT content_history_pkey PRIMARY KEY (id);


--
-- Name: course_progress course_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_progress
    ADD CONSTRAINT course_progress_pkey PRIMARY KEY (user_id, course_key);


--
-- Name: deck_assets deck_assets_path_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deck_assets
    ADD CONSTRAINT deck_assets_path_key UNIQUE (path);


--
-- Name: deck_assets deck_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deck_assets
    ADD CONSTRAINT deck_assets_pkey PRIMARY KEY (id);


--
-- Name: decks decks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.decks
    ADD CONSTRAINT decks_pkey PRIMARY KEY (id);


--
-- Name: el_names el_names_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.el_names
    ADD CONSTRAINT el_names_pkey PRIMARY KEY (z);


--
-- Name: error_logs error_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_logs
    ADD CONSTRAINT error_logs_pkey PRIMARY KEY (id);


--
-- Name: experience_hearts experience_hearts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_pkey PRIMARY KEY (exp_id, user_id);


--
-- Name: experiences experiences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_pkey PRIMARY KEY (id);


--
-- Name: faculty_group_admins fga_person_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faculty_group_admins
    ADD CONSTRAINT fga_person_uniq UNIQUE (faculty, profile_id);


--
-- Name: faculty_group_admins fga_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faculty_group_admins
    ADD CONSTRAINT fga_uniq UNIQUE (faculty, role);


--
-- Name: file_share_links file_share_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_share_links
    ADD CONSTRAINT file_share_links_pkey PRIMARY KEY (id);


--
-- Name: file_share_links file_share_links_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_share_links
    ADD CONSTRAINT file_share_links_token_key UNIQUE (token);


--
-- Name: files files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_pkey PRIMARY KEY (id);


--
-- Name: grade_scale grade_scale_letter_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grade_scale
    ADD CONSTRAINT grade_scale_letter_key UNIQUE (letter);


--
-- Name: grade_scale grade_scale_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grade_scale
    ADD CONSTRAINT grade_scale_pkey PRIMARY KEY (id);


--
-- Name: haemo_results haemo_results_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.haemo_results
    ADD CONSTRAINT haemo_results_pkey PRIMARY KEY (id);


--
-- Name: inbox_messages inbox_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages
    ADD CONSTRAINT inbox_messages_pkey PRIMARY KEY (id);


--
-- Name: interest_suggestions interest_suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interest_suggestions
    ADD CONSTRAINT interest_suggestions_pkey PRIMARY KEY (id);


--
-- Name: knowledge_docs knowledge_docs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_docs
    ADD CONSTRAINT knowledge_docs_pkey PRIMARY KEY (id);


--
-- Name: knowledge_docs knowledge_docs_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_docs
    ADD CONSTRAINT knowledge_docs_slug_key UNIQUE (slug);


--
-- Name: lab_sims lab_sims_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_sims
    ADD CONSTRAINT lab_sims_pkey PRIMARY KEY (id);


--
-- Name: lecture_links lecture_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lecture_links
    ADD CONSTRAINT lecture_links_pkey PRIMARY KEY (id);


--
-- Name: lecture_links lecture_links_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lecture_links
    ADD CONSTRAINT lecture_links_unique UNIQUE (faculty, department, year, term, track_index, course_index, lecture_no);


--
-- Name: login_guard login_guard_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_guard
    ADD CONSTRAINT login_guard_pkey PRIMARY KEY (key);


--
-- Name: my_schedule my_schedule_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.my_schedule
    ADD CONSTRAINT my_schedule_pkey PRIMARY KEY (user_id);


--
-- Name: news news_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.news
    ADD CONSTRAINT news_pkey PRIMARY KEY (id);


--
-- Name: notif_exam_settings notif_exam_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notif_exam_settings
    ADD CONSTRAINT notif_exam_settings_pkey PRIMARY KEY (id);


--
-- Name: notif_weekly notif_weekly_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notif_weekly
    ADD CONSTRAINT notif_weekly_pkey PRIMARY KEY (id);


--
-- Name: notification_reads notification_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reads
    ADD CONSTRAINT notification_reads_pkey PRIMARY KEY (notification_id, user_id);


--
-- Name: notifications notifications_dedupe_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_dedupe_key_key UNIQUE (dedupe_key);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: notify_settings notify_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notify_settings
    ADD CONSTRAINT notify_settings_pkey PRIMARY KEY (id);


--
-- Name: opportunities opportunities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.opportunities
    ADD CONSTRAINT opportunities_pkey PRIMARY KEY (id);


--
-- Name: pending_profile_writes pending_profile_writes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profile_writes
    ADD CONSTRAINT pending_profile_writes_pkey PRIMARY KEY (id);


--
-- Name: pending_profiles pending_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profiles
    ADD CONSTRAINT pending_profiles_pkey PRIMARY KEY (email);


--
-- Name: portfolio_items portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_pkey PRIMARY KEY (id);


--
-- Name: portfolio_profile portfolio_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_profile
    ADD CONSTRAINT portfolio_profile_pkey PRIMARY KEY (user_id);


--
-- Name: profile_change_requests profile_change_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_change_requests
    ADD CONSTRAINT profile_change_requests_pkey PRIMARY KEY (id);


--
-- Name: profile_scopes profile_scopes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_scopes
    ADD CONSTRAINT profile_scopes_pkey PRIMARY KEY (faculty, department, year, track);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: program_settings program_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.program_settings
    ADD CONSTRAINT program_settings_pkey PRIMARY KEY (program_id);


--
-- Name: push_secret push_secret_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_secret
    ADD CONSTRAINT push_secret_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_endpoint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);


--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: rate_buckets rate_buckets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rate_buckets
    ADD CONSTRAINT rate_buckets_pkey PRIMARY KEY (key);


--
-- Name: rate_secret rate_secret_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rate_secret
    ADD CONSTRAINT rate_secret_pkey PRIMARY KEY (id);


--
-- Name: research_resources research_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.research_resources
    ADD CONSTRAINT research_resources_pkey PRIMARY KEY (id);


--
-- Name: resource_categories resource_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resource_categories
    ADD CONSTRAINT resource_categories_pkey PRIMARY KEY (id);


--
-- Name: root_admins root_admins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.root_admins
    ADD CONSTRAINT root_admins_pkey PRIMARY KEY (user_id);


--
-- Name: sample_suggestions sample_suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sample_suggestions
    ADD CONSTRAINT sample_suggestions_pkey PRIMARY KEY (id);


--
-- Name: scheduled_notifications scheduled_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_notifications
    ADD CONSTRAINT scheduled_notifications_pkey PRIMARY KEY (id);


--
-- Name: schedules schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_pkey PRIMARY KEY (id);


--
-- Name: scholarships scholarships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scholarships
    ADD CONSTRAINT scholarships_pkey PRIMARY KEY (id);


--
-- Name: search_misses search_misses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.search_misses
    ADD CONSTRAINT search_misses_pkey PRIMARY KEY (id);


--
-- Name: session_activity session_activity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_activity
    ADD CONSTRAINT session_activity_pkey PRIMARY KEY (session_id);


--
-- Name: site_content_draft site_content_draft_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_content_draft
    ADD CONSTRAINT site_content_draft_pkey PRIMARY KEY (key);


--
-- Name: site_content site_content_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_content
    ADD CONSTRAINT site_content_pkey PRIMARY KEY (key);


--
-- Name: site_dict site_dict_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_dict
    ADD CONSTRAINT site_dict_pkey PRIMARY KEY (id);


--
-- Name: site_faq site_faq_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_faq
    ADD CONSTRAINT site_faq_pkey PRIMARY KEY (id);


--
-- Name: site_switches site_switches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_switches
    ADD CONSTRAINT site_switches_pkey PRIMARY KEY (key);


--
-- Name: student_activity student_activity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_activity
    ADD CONSTRAINT student_activity_pkey PRIMARY KEY (id);


--
-- Name: study_active study_active_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_active
    ADD CONSTRAINT study_active_pkey PRIMARY KEY (user_id);


--
-- Name: study_board study_board_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_board
    ADD CONSTRAINT study_board_pkey PRIMARY KEY (user_id);


--
-- Name: study_daily study_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_daily
    ADD CONSTRAINT study_daily_pkey PRIMARY KEY (user_id, day);


--
-- Name: suggestion_status_history suggestion_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_pkey PRIMARY KEY (id);


--
-- Name: suggestions suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_pkey PRIMARY KEY (id);


--
-- Name: suggestions suggestions_ref_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_ref_key UNIQUE (ref);


--
-- Name: term_answers term_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_answers
    ADD CONSTRAINT term_answers_pkey PRIMARY KEY (id);


--
-- Name: term_misses term_misses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_misses
    ADD CONSTRAINT term_misses_pkey PRIMARY KEY (q);


--
-- Name: term_reports term_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_reports
    ADD CONSTRAINT term_reports_pkey PRIMARY KEY (id);


--
-- Name: term_srs term_srs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_srs
    ADD CONSTRAINT term_srs_pkey PRIMARY KEY (user_id, term_id);


--
-- Name: term_suggestions term_suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_pkey PRIMARY KEY (id);


--
-- Name: weekly_notice weekly_notice_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.weekly_notice
    ADD CONSTRAINT weekly_notice_pkey PRIMARY KEY (id);


--
-- Name: yt_cycles yt_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_cycles
    ADD CONSTRAINT yt_cycles_pkey PRIMARY KEY (id);


--
-- Name: yt_replies yt_replies_cycle_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_cycle_id_user_id_key UNIQUE (cycle_id, user_id);


--
-- Name: yt_replies yt_replies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_pkey PRIMARY KEY (id);


--
-- Name: yt_snapshot yt_snapshot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_snapshot
    ADD CONSTRAINT yt_snapshot_pkey PRIMARY KEY (cycle_id, user_id);


--
-- Name: about_comments_live_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX about_comments_live_idx ON public.about_comments USING btree (created_at DESC) WHERE (status = 'live'::text);


--
-- Name: acad_lookup_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX acad_lookup_idx ON public.academic_courses USING btree (faculty, dept, year, track_pos, term, pos);


--
-- Name: acad_unique_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX acad_unique_code ON public.academic_courses USING btree (faculty, dept, year, track, term, code) WHERE (code <> ''::text);


--
-- Name: acr_inbox_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX acr_inbox_idx ON public.alumni_contact_requests USING btree (alumni_id, created_at DESC);


--
-- Name: acr_one_pending_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX acr_one_pending_idx ON public.alumni_contact_requests USING btree (alumni_id, from_profile_id) WHERE (status = 'pending'::text);


--
-- Name: acr_rate_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX acr_rate_idx ON public.alumni_contact_requests USING btree (from_profile_id, created_at DESC);


--
-- Name: activities_feed_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activities_feed_idx ON public.activities USING btree (faculty, committee, starts_at DESC) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));


--
-- Name: activities_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activities_owner_idx ON public.activities USING btree (owner_id, updated_at DESC);


--
-- Name: activities_queue_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activities_queue_idx ON public.activities USING btree (faculty, submitted_at) WHERE (status = 'pending'::text);


--
-- Name: admin_audit_signin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_audit_signin_idx ON public.admin_audit USING btree (ts DESC) WHERE (action = 'sign_in'::text);


--
-- Name: admin_audit_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_audit_ts_idx ON public.admin_audit USING btree (ts DESC);


--
-- Name: admin_grants_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_grants_email_idx ON public.admin_grants USING btree (email);


--
-- Name: admin_requests_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_requests_status_idx ON public.admin_requests USING btree (status);


--
-- Name: agent_feedback_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX agent_feedback_created_idx ON public.agent_feedback USING btree (created_at DESC, rating);


--
-- Name: ajr_one_live_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ajr_one_live_idx ON public.activity_join_requests USING btree (activity_id, profile_id) WHERE (status = ANY (ARRAY['pending'::text, 'approved'::text, 'waitlisted'::text]));


--
-- Name: ajr_queue_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ajr_queue_idx ON public.activity_join_requests USING btree (activity_id, created_at) WHERE (status = 'pending'::text);


--
-- Name: alumni_dir_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alumni_dir_idx ON public.alumni_profiles USING btree (faculty, grad_year DESC) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));


--
-- Name: alumni_mentor_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alumni_mentor_idx ON public.alumni_profiles USING btree (faculty) WHERE (open_to_mentoring AND (status = 'published'::text));


--
-- Name: alumni_one_live_per_profile; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX alumni_one_live_per_profile ON public.alumni_profiles USING btree (profile_id) WHERE ((profile_id IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: calc_saves_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX calc_saves_user_idx ON public.calc_saves USING btree (user_id, created_at DESC);


--
-- Name: cglh_group_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX cglh_group_idx ON public.community_group_link_history USING btree (group_id, changed_at DESC);


--
-- Name: cgr_group_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX cgr_group_time_idx ON public.community_group_reports USING btree (group_id, created_at DESC);


--
-- Name: cgr_one_per_day; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX cgr_one_per_day ON public.community_group_reports USING btree (group_id, reporter_id, report_day);


--
-- Name: community_groups_pick_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX community_groups_pick_idx ON public.community_groups USING btree (faculty, kind, status, seq);


--
-- Name: content_history_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_history_ts_idx ON public.content_history USING btree (ts DESC, id DESC);


--
-- Name: deck_assets_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX deck_assets_user_idx ON public.deck_assets USING btree (user_id);


--
-- Name: decks_user_updated_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX decks_user_updated_idx ON public.decks USING btree (user_id, updated_at DESC);


--
-- Name: error_logs_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_logs_ts_idx ON public.error_logs USING btree (ts DESC);


--
-- Name: exp_hearts_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exp_hearts_user_idx ON public.experience_hearts USING btree (user_id);


--
-- Name: experiences_status_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX experiences_status_created_idx ON public.experiences USING btree (status, created_at DESC);


--
-- Name: file_share_links_file_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX file_share_links_file_idx ON public.file_share_links USING btree (file_id);


--
-- Name: files_course_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_course_order_idx ON public.files USING btree (faculty, department, year, course_code, kind, sort_order, id);


--
-- Name: files_scope_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_scope_idx ON public.files USING btree (faculty, department, status, year);


--
-- Name: haemo_results_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX haemo_results_user_idx ON public.haemo_results USING btree (user_id, created_at DESC);


--
-- Name: inbox_messages_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_messages_created_idx ON public.inbox_messages USING btree (created_at DESC);


--
-- Name: interest_suggestions_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX interest_suggestions_ts_idx ON public.interest_suggestions USING btree (ts DESC);


--
-- Name: lab_sims_sec_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX lab_sims_sec_idx ON public.lab_sims USING btree (section_id, sub_id, pos, id);


--
-- Name: lab_sims_uniq; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX lab_sims_uniq ON public.lab_sims USING btree (section_id, sub_id, topic, kind, COALESCE(sim_id, ''::text), COALESCE(url, ''::text));


--
-- Name: news_lang_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX news_lang_date_idx ON public.news USING btree (lang, news_date DESC);


--
-- Name: news_status_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX news_status_date_idx ON public.news USING btree (status, news_date DESC, id DESC);


--
-- Name: notification_reads_notif_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notification_reads_notif_idx ON public.notification_reads USING btree (notification_id);


--
-- Name: notifications_audience_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_audience_idx ON public.notifications USING btree (faculty, department, year);


--
-- Name: notifications_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_created_idx ON public.notifications USING btree (created_at DESC, id DESC);


--
-- Name: notifications_pending_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_pending_idx ON public.notifications USING btree (id) WHERE (pushed_at IS NULL);


--
-- Name: notifications_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_user_idx ON public.notifications USING btree (user_id, created_at DESC) WHERE (user_id IS NOT NULL);


--
-- Name: opp_status_section_close_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX opp_status_section_close_idx ON public.opportunities USING btree (status, section, closes_at);


--
-- Name: pcr_profile_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pcr_profile_idx ON public.profile_change_requests USING btree (profile_id, created_at DESC);


--
-- Name: pcr_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pcr_status_idx ON public.profile_change_requests USING btree (status, created_at DESC);


--
-- Name: pending_profile_writes_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profile_writes_email_idx ON public.pending_profile_writes USING btree (email, at DESC);


--
-- Name: pending_profile_writes_ip_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profile_writes_ip_idx ON public.pending_profile_writes USING btree (ip, at DESC);


--
-- Name: pending_profiles_expires_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profiles_expires_idx ON public.pending_profiles USING btree (expires_at);


--
-- Name: portfolio_items_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX portfolio_items_owner_idx ON public.portfolio_items USING btree (user_id, start_date DESC NULLS LAST, id DESC);


--
-- Name: profiles_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX profiles_email_idx ON public.profiles USING btree (lower(email));


--
-- Name: profiles_scope_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX profiles_scope_idx ON public.profiles USING btree (faculty, department, year);


--
-- Name: profiles_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX profiles_status_idx ON public.profiles USING btree (status);


--
-- Name: push_subscriptions_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX push_subscriptions_user_idx ON public.push_subscriptions USING btree (user_id);


--
-- Name: research_res_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX research_res_status_idx ON public.research_resources USING btree (status, pos, id);


--
-- Name: sch_pub_sort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sch_pub_sort_idx ON public.scholarships USING btree (pub, sort);


--
-- Name: scheduled_notifications_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX scheduled_notifications_created_idx ON public.scheduled_notifications USING btree (created_at DESC, id DESC);


--
-- Name: scheduled_notifications_due_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX scheduled_notifications_due_idx ON public.scheduled_notifications USING btree (status, send_at);


--
-- Name: schedules_cohort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_cohort_idx ON public.schedules USING btree (faculty, category, department, year);


--
-- Name: schedules_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_type_idx ON public.schedules USING btree (faculty, category, department, year, sched_type);


--
-- Name: session_activity_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX session_activity_last_seen_idx ON public.session_activity USING btree (last_seen);


--
-- Name: site_dict_subject_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_dict_subject_idx ON public.site_dict USING btree (subject, pos, id);


--
-- Name: site_faq_lang_pos_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_faq_lang_pos_idx ON public.site_faq USING btree (lang, pos);


--
-- Name: site_faq_pos_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_faq_pos_idx ON public.site_faq USING btree (status, pos, id);


--
-- Name: student_activity_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX student_activity_user_idx ON public.student_activity USING btree (user_id, created_at DESC);


--
-- Name: study_daily_day_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX study_daily_day_idx ON public.study_daily USING btree (day);


--
-- Name: sugg_hist_sugg_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sugg_hist_sugg_idx ON public.suggestion_status_history USING btree (suggestion_id, created_at);


--
-- Name: suggestions_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suggestions_status_idx ON public.suggestions USING btree (status, created_at DESC) WHERE (NOT archived);


--
-- Name: suggestions_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suggestions_user_idx ON public.suggestions USING btree (user_id, created_at DESC);


--
-- Name: term_answers_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX term_answers_user_idx ON public.term_answers USING btree (user_id, answered_at DESC);


--
-- Name: term_answers_week_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX term_answers_week_idx ON public.term_answers USING btree (answered_at DESC);


--
-- Name: term_suggestions_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX term_suggestions_status_idx ON public.term_suggestions USING btree (status);


--
-- Name: yt_cycles_one_active; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX yt_cycles_one_active ON public.yt_cycles USING btree ((true)) WHERE (status = ANY (ARRAY['announced'::text, 'executed'::text]));


--
-- Name: academic_courses acad_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER acad_touch_t BEFORE UPDATE ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.acad_touch();


--
-- Name: activities activities_lifecycle; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER activities_lifecycle BEFORE INSERT OR UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.content_lifecycle_guard();


--
-- Name: activities activities_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER activities_notify AFTER UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.notif_activity();


--
-- Name: activities activities_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER activities_touch BEFORE UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: admin_audit admin_audit_ip_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_audit_ip_t BEFORE INSERT ON public.admin_audit FOR EACH ROW EXECUTE FUNCTION public.admin_audit_ip();


--
-- Name: admin_audit admin_audit_service_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_audit_service_t BEFORE INSERT ON public.admin_audit FOR EACH ROW EXECUTE FUNCTION public.admin_audit_service();


--
-- Name: admin_grants admin_grants_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_grants_guard_t BEFORE INSERT OR DELETE OR UPDATE ON public.admin_grants FOR EACH ROW EXECUTE FUNCTION public.admin_grants_guard();


--
-- Name: alumni_profiles alumni_lifecycle; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER alumni_lifecycle BEFORE INSERT OR UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION public.content_lifecycle_guard();


--
-- Name: alumni_profiles alumni_notify_admins; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER alumni_notify_admins AFTER INSERT ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION public.notif_alumni_new();


--
-- Name: alumni_profiles alumni_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER alumni_touch BEFORE UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: academic_courses audit_academic; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_academic AFTER INSERT OR DELETE OR UPDATE ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.acad_audit_trg();


--
-- Name: batch_links audit_batch_links; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_batch_links AFTER INSERT OR DELETE OR UPDATE ON public.batch_links FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: files audit_files; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_files AFTER INSERT OR DELETE OR UPDATE ON public.files FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: admin_grants audit_grants; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_grants AFTER INSERT OR DELETE OR UPDATE ON public.admin_grants FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: news audit_news; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_news AFTER INSERT OR DELETE OR UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: notifications audit_notifications; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_notifications AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: notifications audit_notifications_auto; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_notifications_auto AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.notif_audit_auto();


--
-- Name: opportunities audit_opps; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_opps AFTER INSERT OR DELETE OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: profiles audit_profiles; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_profiles AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: admin_requests audit_requests; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_requests AFTER INSERT OR UPDATE ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: resource_categories audit_rescat; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_rescat AFTER INSERT OR DELETE OR UPDATE ON public.resource_categories FOR EACH ROW EXECUTE FUNCTION public.rescat_audit_trg();


--
-- Name: schedules audit_schedules; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_schedules AFTER INSERT OR DELETE OR UPDATE ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.audit_trg();


--
-- Name: scholarships audit_scholarships; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_scholarships AFTER INSERT OR DELETE OR UPDATE ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.sch_audit_trg();


--
-- Name: batch_links batch_links_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER batch_links_touch BEFORE INSERT OR UPDATE ON public.batch_links FOR EACH ROW EXECUTE FUNCTION public.batch_links_touch();


--
-- Name: site_content_draft content_touch_d; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_d BEFORE UPDATE ON public.site_content_draft FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: site_dict content_touch_dict; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_dict BEFORE UPDATE ON public.site_dict FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: el_names content_touch_eln; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_eln BEFORE UPDATE ON public.el_names FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: site_faq content_touch_f; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_f BEFORE UPDATE ON public.site_faq FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: lab_sims content_touch_l; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_l BEFORE UPDATE ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: program_settings content_touch_p; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_p BEFORE UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: research_resources content_touch_r; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_r BEFORE UPDATE ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: site_switches content_touch_s; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_s BEFORE UPDATE ON public.site_switches FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: site_content content_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_t BEFORE UPDATE ON public.site_content FOR EACH ROW EXECUTE FUNCTION public.content_touch();


--
-- Name: deck_assets deck_assets_cap; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER deck_assets_cap BEFORE INSERT ON public.deck_assets FOR EACH ROW EXECUTE FUNCTION public.deck_asset_cap();


--
-- Name: decks decks_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER decks_touch BEFORE UPDATE ON public.decks FOR EACH ROW EXECUTE FUNCTION public.decks_touch();


--
-- Name: experiences experiences_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER experiences_guard_t BEFORE INSERT ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.experiences_guard();


--
-- Name: files files_insert_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER files_insert_guard BEFORE INSERT ON public.files FOR EACH ROW EXECUTE FUNCTION public.files_insert_guard();


--
-- Name: activities hist_activities; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_activities AFTER INSERT OR DELETE OR UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: alumni_profiles hist_alumni; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_alumni AFTER INSERT OR DELETE OR UPDATE ON public.alumni_profiles FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: el_names hist_el_names; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_el_names AFTER INSERT OR DELETE OR UPDATE ON public.el_names FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: lab_sims hist_lab_sims; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_lab_sims AFTER INSERT OR DELETE OR UPDATE ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: program_settings hist_program_settings; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_program_settings AFTER INSERT OR DELETE OR UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: research_resources hist_research_resources; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_research_resources AFTER INSERT OR DELETE OR UPDATE ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: site_content hist_site_content; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_content AFTER INSERT OR DELETE OR UPDATE ON public.site_content FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: site_dict hist_site_dict; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_dict AFTER INSERT OR DELETE OR UPDATE ON public.site_dict FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: site_faq hist_site_faq; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_faq AFTER INSERT OR DELETE OR UPDATE ON public.site_faq FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: site_switches hist_site_switches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_switches AFTER INSERT OR DELETE OR UPDATE ON public.site_switches FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();


--
-- Name: inbox_messages inbox_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER inbox_guard_t BEFORE INSERT ON public.inbox_messages FOR EACH ROW EXECUTE FUNCTION public.inbox_guard();


--
-- Name: news news_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER news_touch_t BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_touch();


--
-- Name: academic_courses notif_t_courses; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_courses AFTER INSERT ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: experiences notif_t_exp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_exp AFTER UPDATE OF status ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.notif_exp_status();


--
-- Name: files notif_t_files; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_files AFTER INSERT ON public.files FOR EACH ROW EXECUTE FUNCTION public.notif_files();


--
-- Name: interest_suggestions notif_t_int_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_int_sugg AFTER UPDATE OF status ON public.interest_suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();


--
-- Name: lab_sims notif_t_lab; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_lab AFTER INSERT ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: news notif_t_news; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_news AFTER INSERT ON public.news FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: opportunities notif_t_opps; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_opps AFTER INSERT ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: program_settings notif_t_prog; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_prog AFTER UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.notif_program_open();


--
-- Name: admin_requests notif_t_req; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_req AFTER UPDATE OF status ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.notif_req_status();


--
-- Name: research_resources notif_t_res; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_res AFTER INSERT ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: schedules notif_t_sched_ins; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sched_ins AFTER INSERT ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.notif_schedules();


--
-- Name: schedules notif_t_sched_upd; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sched_upd AFTER UPDATE ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.notif_schedules();


--
-- Name: scholarships notif_t_schol; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_schol AFTER INSERT ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


--
-- Name: suggestions notif_t_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sugg AFTER UPDATE OF status ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();


--
-- Name: term_suggestions notif_t_term_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_term_sugg AFTER UPDATE OF status ON public.term_suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();


--
-- Name: opportunities opp_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER opp_touch_t BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.opp_touch();


--
-- Name: profiles profiles_audit_academic_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_audit_academic_t AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_audit_academic();


--
-- Name: profiles profiles_guard_academic_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_guard_academic_t BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_academic();


--
-- Name: profiles profiles_guard_status_role_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_guard_status_role_t BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_status_role();


--
-- Name: scholarships sch_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sch_touch_t BEFORE UPDATE ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.sch_touch();


--
-- Name: suggestions suggestions_status_log_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER suggestions_status_log_t AFTER UPDATE ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.suggestions_status_log();


--
-- Name: suggestions suggestions_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER suggestions_touch_t BEFORE UPDATE ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.suggestions_touch();


--
-- Name: term_reports term_reports_limit_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER term_reports_limit_t BEFORE INSERT ON public.term_reports FOR EACH ROW EXECUTE FUNCTION public.term_reports_limit();


--
-- Name: term_suggestions term_suggestions_limit_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER term_suggestions_limit_t BEFORE INSERT ON public.term_suggestions FOR EACH ROW EXECUTE FUNCTION public.term_suggestions_limit();


--
-- Name: about_comment_reports about_comment_reports_comment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES public.about_comments(id) ON DELETE CASCADE;


--
-- Name: about_comment_reports about_comment_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: about_comments about_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comments
    ADD CONSTRAINT about_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: about_hearts about_hearts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_hearts
    ADD CONSTRAINT about_hearts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: activities activities_committee_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_committee_fkey FOREIGN KEY (committee) REFERENCES public.activity_committees(id);


--
-- Name: activities activities_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: activity_join_requests activity_join_requests_activity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_join_requests
    ADD CONSTRAINT activity_join_requests_activity_id_fkey FOREIGN KEY (activity_id) REFERENCES public.activities(id) ON DELETE CASCADE;


--
-- Name: activity_join_requests activity_join_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_join_requests
    ADD CONSTRAINT activity_join_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: activity_join_requests activity_join_requests_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_join_requests
    ADD CONSTRAINT activity_join_requests_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: admin_grants admin_grants_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_grants
    ADD CONSTRAINT admin_grants_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: admin_requests admin_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.profiles(id);


--
-- Name: admin_requests admin_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.profiles(id);


--
-- Name: alumni_contact_requests alumni_contact_requests_alumni_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_contact_requests
    ADD CONSTRAINT alumni_contact_requests_alumni_id_fkey FOREIGN KEY (alumni_id) REFERENCES public.alumni_profiles(id) ON DELETE CASCADE;


--
-- Name: alumni_contact_requests alumni_contact_requests_from_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_contact_requests
    ADD CONSTRAINT alumni_contact_requests_from_profile_id_fkey FOREIGN KEY (from_profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: alumni_profiles alumni_profiles_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_profiles
    ADD CONSTRAINT alumni_profiles_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: alumni_profiles alumni_profiles_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alumni_profiles
    ADD CONSTRAINT alumni_profiles_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: calc_saves calc_saves_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calc_saves
    ADD CONSTRAINT calc_saves_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: community_group_link_history community_group_link_history_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_group_link_history
    ADD CONSTRAINT community_group_link_history_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.community_groups(id) ON DELETE CASCADE;


--
-- Name: community_group_reports community_group_reports_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_group_reports
    ADD CONSTRAINT community_group_reports_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.community_groups(id) ON DELETE CASCADE;


--
-- Name: course_progress course_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_progress
    ADD CONSTRAINT course_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: deck_assets deck_assets_deck_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deck_assets
    ADD CONSTRAINT deck_assets_deck_id_fkey FOREIGN KEY (deck_id) REFERENCES public.decks(id) ON DELETE CASCADE;


--
-- Name: deck_assets deck_assets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deck_assets
    ADD CONSTRAINT deck_assets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: decks decks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.decks
    ADD CONSTRAINT decks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: experience_hearts experience_hearts_exp_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_exp_id_fkey FOREIGN KEY (exp_id) REFERENCES public.experiences(id) ON DELETE CASCADE;


--
-- Name: experience_hearts experience_hearts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: experiences experiences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: faculty_group_admins faculty_group_admins_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faculty_group_admins
    ADD CONSTRAINT faculty_group_admins_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: file_share_links file_share_links_file_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_share_links
    ADD CONSTRAINT file_share_links_file_id_fkey FOREIGN KEY (file_id) REFERENCES public.files(id) ON DELETE CASCADE;


--
-- Name: files files_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id);


--
-- Name: haemo_results haemo_results_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.haemo_results
    ADD CONSTRAINT haemo_results_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: inbox_messages inbox_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages
    ADD CONSTRAINT inbox_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: my_schedule my_schedule_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.my_schedule
    ADD CONSTRAINT my_schedule_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: notification_reads notification_reads_notification_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reads
    ADD CONSTRAINT notification_reads_notification_id_fkey FOREIGN KEY (notification_id) REFERENCES public.notifications(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: opportunities opportunities_alumni_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.opportunities
    ADD CONSTRAINT opportunities_alumni_id_fkey FOREIGN KEY (alumni_id) REFERENCES public.alumni_profiles(id) ON DELETE SET NULL;


--
-- Name: portfolio_items portfolio_items_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: portfolio_profile portfolio_profile_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_profile
    ADD CONSTRAINT portfolio_profile_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: profile_change_requests profile_change_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_change_requests
    ADD CONSTRAINT profile_change_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.profiles(id);


--
-- Name: profile_change_requests profile_change_requests_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_change_requests
    ADD CONSTRAINT profile_change_requests_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: root_admins root_admins_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.root_admins
    ADD CONSTRAINT root_admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: scheduled_notifications scheduled_notifications_sent_notification_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_notifications
    ADD CONSTRAINT scheduled_notifications_sent_notification_id_fkey FOREIGN KEY (sent_notification_id) REFERENCES public.notifications(id) ON DELETE SET NULL;


--
-- Name: study_active study_active_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_active
    ADD CONSTRAINT study_active_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.study_board(user_id) ON DELETE CASCADE;


--
-- Name: study_board study_board_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_board
    ADD CONSTRAINT study_board_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: study_daily study_daily_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_daily
    ADD CONSTRAINT study_daily_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.study_board(user_id) ON DELETE CASCADE;


--
-- Name: suggestion_status_history suggestion_status_history_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id);


--
-- Name: suggestion_status_history suggestion_status_history_suggestion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_suggestion_id_fkey FOREIGN KEY (suggestion_id) REFERENCES public.suggestions(id) ON DELETE CASCADE;


--
-- Name: suggestions suggestions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: term_answers term_answers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_answers
    ADD CONSTRAINT term_answers_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: term_reports term_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_reports
    ADD CONSTRAINT term_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: term_srs term_srs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_srs
    ADD CONSTRAINT term_srs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: term_suggestions term_suggestions_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.profiles(id);


--
-- Name: term_suggestions term_suggestions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: yt_replies yt_replies_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.yt_cycles(id) ON DELETE CASCADE;


--
-- Name: yt_replies yt_replies_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: yt_snapshot yt_snapshot_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_snapshot
    ADD CONSTRAINT yt_snapshot_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.yt_cycles(id) ON DELETE CASCADE;


--
-- Name: about_comment_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.about_comment_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: about_comments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.about_comments ENABLE ROW LEVEL SECURITY;

--
-- Name: about_hearts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.about_hearts ENABLE ROW LEVEL SECURITY;

--
-- Name: academic_courses acad_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_del_super ON public.academic_courses FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('acad'::text)));


--
-- Name: academic_courses acad_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_ins_super ON public.academic_courses FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('acad'::text)));


--
-- Name: academic_courses acad_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_read ON public.academic_courses FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: academic_courses acad_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_upd_super ON public.academic_courses FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('acad'::text))) WITH CHECK (public.is_super());


--
-- Name: academic_calendar; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.academic_calendar ENABLE ROW LEVEL SECURITY;

--
-- Name: academic_calendar academic_calendar_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY academic_calendar_read ON public.academic_calendar FOR SELECT USING (true);


--
-- Name: academic_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.academic_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: alumni_contact_requests acr_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acr_read ON public.alumni_contact_requests FOR SELECT USING (((from_profile_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.alumni_profiles a
  WHERE ((a.id = alumni_contact_requests.alumni_id) AND ((a.profile_id = auth.uid()) OR public.is_faculty_admin(a.faculty))))) OR public.is_super()));


--
-- Name: activities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

--
-- Name: activities activities_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY activities_read ON public.activities FOR SELECT USING ((((status = 'published'::text) AND (deleted_at IS NULL) AND public.switch_on('activities'::text) AND (is_shared OR (faculty = public.my_faculty()))) OR public.is_faculty_admin(faculty) OR public.is_super()));


--
-- Name: activity_committees; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activity_committees ENABLE ROW LEVEL SECURITY;

--
-- Name: activity_join_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activity_join_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_grants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_grants ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_notif_reads; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_notif_reads ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: agent_feedback; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.agent_feedback ENABLE ROW LEVEL SECURITY;

--
-- Name: activity_join_requests ajr_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ajr_read ON public.activity_join_requests FOR SELECT USING (((profile_id = auth.uid()) OR public.is_super() OR (EXISTS ( SELECT 1
   FROM public.activities a
  WHERE ((a.id = activity_join_requests.activity_id) AND public.is_faculty_admin(a.faculty))))));


--
-- Name: alumni_contact_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.alumni_contact_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: alumni_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.alumni_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: alumni_profiles alumni_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY alumni_read ON public.alumni_profiles FOR SELECT USING (((profile_id = auth.uid()) OR public.is_faculty_admin(faculty) OR (public.is_super() AND public.has_tab('alumadm'::text))));


--
-- Name: admin_notif_reads anr_own_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY anr_own_delete ON public.admin_notif_reads FOR DELETE TO authenticated USING ((user_id = auth.uid()));


--
-- Name: admin_notif_reads anr_own_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY anr_own_insert ON public.admin_notif_reads FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: admin_notif_reads anr_own_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY anr_own_select ON public.admin_notif_reads FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: admin_audit audit_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY audit_read_super ON public.admin_audit FOR SELECT TO authenticated USING ((public.is_super() AND public.has_any_tab(ARRAY['audit'::text, 'logins'::text])));


--
-- Name: batch_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.batch_links ENABLE ROW LEVEL SECURITY;

--
-- Name: batch_links batch_links_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_delete ON public.batch_links FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));


--
-- Name: batch_links batch_links_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_insert ON public.batch_links FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: batch_links batch_links_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_read ON public.batch_links FOR SELECT TO authenticated USING ((public.my_scope(faculty, department, year) OR public.can_manage_cat(faculty, category, department, year)));


--
-- Name: batch_links batch_links_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_update ON public.batch_links FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: calc_saves; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.calc_saves ENABLE ROW LEVEL SECURITY;

--
-- Name: calc_saves calc_saves_own_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY calc_saves_own_delete ON public.calc_saves FOR DELETE TO authenticated USING ((user_id = auth.uid()));


--
-- Name: calc_saves calc_saves_own_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY calc_saves_own_insert ON public.calc_saves FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: calc_saves calc_saves_own_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY calc_saves_own_select ON public.calc_saves FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: community_groups cg_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cg_read ON public.community_groups FOR SELECT USING ((public.is_faculty_group_admin(faculty) OR (public.is_super() AND public.has_tab('community'::text))));


--
-- Name: community_group_link_history cglh_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cglh_read ON public.community_group_link_history FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.community_groups g
  WHERE ((g.id = community_group_link_history.group_id) AND public.is_faculty_group_admin(g.faculty)))));


--
-- Name: community_group_reports cgr_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cgr_read ON public.community_group_reports FOR SELECT TO authenticated USING ((public.is_faculty_group_admin(faculty) OR public.is_super()));


--
-- Name: classmate_notes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.classmate_notes ENABLE ROW LEVEL SECURITY;

--
-- Name: classmate_notes cn_own_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cn_own_read ON public.classmate_notes FOR SELECT TO authenticated USING (((from_user = auth.uid()) OR (to_user = auth.uid())));


--
-- Name: classmate_notes cn_own_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cn_own_write ON public.classmate_notes FOR INSERT TO authenticated WITH CHECK ((from_user = auth.uid()));


--
-- Name: classmate_notes cn_recipient_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY cn_recipient_update ON public.classmate_notes FOR UPDATE TO authenticated USING ((to_user = auth.uid())) WITH CHECK ((to_user = auth.uid()));


--
-- Name: activity_committees committees_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY committees_read ON public.activity_committees FOR SELECT USING ((auth.uid() IS NOT NULL));


--
-- Name: activity_committees committees_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY committees_super ON public.activity_committees USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: community_group_link_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.community_group_link_history ENABLE ROW LEVEL SECURITY;

--
-- Name: community_group_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.community_group_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: community_groups; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.community_groups ENABLE ROW LEVEL SECURITY;

--
-- Name: content_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.content_history ENABLE ROW LEVEL SECURITY;

--
-- Name: site_content content_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_ins_super ON public.site_content FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: site_content content_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_read_auth ON public.site_content FOR SELECT TO authenticated USING (true);


--
-- Name: site_content content_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_read_guest ON public.site_content FOR SELECT TO anon USING (((key ~~ 'contact.%'::text) OR (key = 'footer.rights'::text)));


--
-- Name: site_content content_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_upd_super ON public.site_content FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: course_progress; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.course_progress ENABLE ROW LEVEL SECURITY;

--
-- Name: deck_assets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.deck_assets ENABLE ROW LEVEL SECURITY;

--
-- Name: deck_assets deck_assets_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY deck_assets_own ON public.deck_assets TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: decks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;

--
-- Name: decks decks_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY decks_own ON public.decks TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: site_dict dict_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_del_super ON public.site_dict FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_dict dict_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_ins_super ON public.site_dict FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_dict dict_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_live ON public.site_dict FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: site_dict dict_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_super ON public.site_dict FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: site_dict dict_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_upd_super ON public.site_dict FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_content_draft draft_all_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY draft_all_super ON public.site_content_draft TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: el_names; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.el_names ENABLE ROW LEVEL SECURITY;

--
-- Name: el_names el_names_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY el_names_read_guest ON public.el_names FOR SELECT TO anon USING ((status = 'live'::text));


--
-- Name: el_names eln_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_del_super ON public.el_names FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: el_names eln_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_ins_super ON public.el_names FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: el_names eln_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_live ON public.el_names FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: el_names eln_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_super ON public.el_names FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: el_names eln_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_upd_super ON public.el_names FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: error_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: experiences exp_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_insert ON public.experiences FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: experiences exp_read_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_read_own ON public.experiences FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (public.is_super() AND public.has_tab('exp'::text))));


--
-- Name: experiences exp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_read_pub ON public.experiences FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));


--
-- Name: experiences exp_super_del; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_del ON public.experiences FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('exp'::text)));


--
-- Name: experiences exp_super_upd; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_upd ON public.experiences FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('exp'::text))) WITH CHECK (public.is_super());


--
-- Name: experience_hearts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.experience_hearts ENABLE ROW LEVEL SECURITY;

--
-- Name: experiences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;

--
-- Name: faculty_group_admins; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.faculty_group_admins ENABLE ROW LEVEL SECURITY;

--
-- Name: site_faq faq_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_del_super ON public.site_faq FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_faq faq_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_ins_super ON public.site_faq FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_faq faq_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_read_live ON public.site_faq FOR SELECT TO authenticated USING ((status = 'live'::text));


--
-- Name: site_faq faq_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_read_super ON public.site_faq FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: site_faq faq_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_upd_super ON public.site_faq FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: faculty_group_admins fga_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY fga_read ON public.faculty_group_admins FOR SELECT USING (((profile_id = auth.uid()) OR public.is_super() OR public.is_faculty_admin(faculty)));


--
-- Name: file_share_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.file_share_links ENABLE ROW LEVEL SECURITY;

--
-- Name: files; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

--
-- Name: files files_delete_full; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_delete_full ON public.files FOR DELETE USING ((public.can_manage_full_cat(faculty, category, department, year) AND public.has_any_tab(ARRAY['files'::text, 'upload'::text, 'batch'::text])));


--
-- Name: files files_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_read_live ON public.files FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.my_scope(faculty, department, year)));


--
-- Name: files files_select_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_select_scoped ON public.files FOR SELECT USING ((public.can_manage_cat(faculty, category, department, year) AND public.has_any_tab(ARRAY['files'::text, 'upload'::text, 'batch'::text])));


--
-- Name: files files_update_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_update_scoped ON public.files FOR UPDATE USING ((public.can_manage_cat(faculty, category, department, year) AND public.has_any_tab(ARRAY['files'::text, 'upload'::text, 'batch'::text]))) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: files files_write_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_write_scoped ON public.files FOR INSERT WITH CHECK ((public.can_manage_cat(faculty, category, department, year) AND public.has_any_tab(ARRAY['files'::text, 'upload'::text, 'batch'::text])));


--
-- Name: grade_scale; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.grade_scale ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_grants grants_read_own_faculty; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_faculty ON public.admin_grants FOR SELECT USING (((scope = ANY (ARRAY['track'::text, 'cohort'::text])) AND public.is_faculty_admin(faculty)));


--
-- Name: admin_grants grants_read_own_or_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_or_super ON public.admin_grants FOR SELECT USING (((public.is_super() AND public.has_any_tab(ARRAY['admins'::text, 'team'::text, 'approvals'::text])) OR (email = public.my_email())));


--
-- Name: admin_grants grants_read_own_track; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_track ON public.admin_grants FOR SELECT USING (((scope = 'cohort'::text) AND public.is_track_admin(faculty, category, track)));


--
-- Name: admin_grants grants_write_super_only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_write_super_only ON public.admin_grants USING ((public.is_super() AND public.has_any_tab(ARRAY['admins'::text, 'team'::text, 'approvals'::text]))) WITH CHECK ((public.is_super() AND public.has_any_tab(ARRAY['admins'::text, 'team'::text, 'approvals'::text])));


--
-- Name: grade_scale gs_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY gs_read ON public.grade_scale FOR SELECT USING (true);


--
-- Name: grade_scale gs_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY gs_write ON public.grade_scale TO authenticated USING ((public.is_super() AND public.has_tab('grades'::text))) WITH CHECK ((public.is_super() AND public.has_tab('grades'::text)));


--
-- Name: haemo_results; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.haemo_results ENABLE ROW LEVEL SECURITY;

--
-- Name: haemo_results haemo_results_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY haemo_results_own ON public.haemo_results FOR SELECT USING ((user_id = auth.uid()));


--
-- Name: content_history hist_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hist_read_super ON public.content_history FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: inbox_messages inbox_faculty_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_faculty_select ON public.inbox_messages FOR SELECT TO authenticated USING (((public.inbox_faculty_of(user_id) IS NOT NULL) AND public.is_faculty_admin(public.inbox_faculty_of(user_id))));


--
-- Name: inbox_messages inbox_faculty_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_faculty_update ON public.inbox_messages FOR UPDATE TO authenticated USING (((public.inbox_faculty_of(user_id) IS NOT NULL) AND public.is_faculty_admin(public.inbox_faculty_of(user_id)))) WITH CHECK (((public.inbox_faculty_of(user_id) IS NOT NULL) AND public.is_faculty_admin(public.inbox_faculty_of(user_id))));


--
-- Name: inbox_messages inbox_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_insert_own ON public.inbox_messages FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: inbox_messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;

--
-- Name: inbox_messages inbox_super_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_delete ON public.inbox_messages FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('msgs'::text)));


--
-- Name: inbox_messages inbox_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_select ON public.inbox_messages FOR SELECT TO authenticated USING ((public.is_super() AND public.has_tab('msgs'::text)));


--
-- Name: inbox_messages inbox_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_update ON public.inbox_messages FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('msgs'::text))) WITH CHECK (public.is_super());


--
-- Name: interest_suggestions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.interest_suggestions ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_docs knowledge_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_del_super ON public.knowledge_docs FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('adocs'::text)));


--
-- Name: knowledge_docs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_docs ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_docs knowledge_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_ins_super ON public.knowledge_docs FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('adocs'::text)));


--
-- Name: knowledge_docs knowledge_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_read ON public.knowledge_docs FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: knowledge_docs knowledge_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_upd_super ON public.knowledge_docs FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('adocs'::text))) WITH CHECK (public.is_super());


--
-- Name: lab_sims lab_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_del_super ON public.lab_sims FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: lab_sims lab_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_ins_super ON public.lab_sims FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: lab_sims lab_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_live ON public.lab_sims FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: lab_sims lab_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_super ON public.lab_sims FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: lab_sims; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lab_sims ENABLE ROW LEVEL SECURITY;

--
-- Name: lab_sims lab_sims_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_sims_read_guest ON public.lab_sims FOR SELECT TO anon USING ((status = 'live'::text));


--
-- Name: lab_sims lab_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_upd_super ON public.lab_sims FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: lecture_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lecture_links ENABLE ROW LEVEL SECURITY;

--
-- Name: lecture_links lecture_links_manage; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lecture_links_manage ON public.lecture_links TO authenticated USING (public.can_manage_cat(faculty, 'basic'::text, department, year)) WITH CHECK (public.can_manage_cat(faculty, 'basic'::text, department, year));


--
-- Name: lecture_links lecture_links_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lecture_links_read ON public.lecture_links FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.my_scope(faculty, department, year)));


--
-- Name: login_guard; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.login_guard ENABLE ROW LEVEL SECURITY;

--
-- Name: my_schedule; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.my_schedule ENABLE ROW LEVEL SECURITY;

--
-- Name: my_schedule my_schedule_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY my_schedule_own ON public.my_schedule USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: notif_exam_settings nes_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY nes_super_select ON public.notif_exam_settings FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: notif_exam_settings nes_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY nes_super_update ON public.notif_exam_settings FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: news; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

--
-- Name: news news_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_del_super ON public.news FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('news'::text)));


--
-- Name: news news_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_ins_super ON public.news FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('news'::text)));


--
-- Name: news news_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_guest ON public.news FOR SELECT TO anon USING (((status = 'live'::text) AND (deleted_at IS NULL)));


--
-- Name: news news_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_pub ON public.news FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: news news_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_super ON public.news FOR SELECT TO authenticated USING ((public.is_super() AND public.has_tab('news'::text)));


--
-- Name: news news_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_upd_super ON public.news FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('news'::text))) WITH CHECK (public.is_super());


--
-- Name: notif_exam_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notif_exam_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: notif_weekly; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notif_weekly ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_reads; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

--
-- Name: notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: notify_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notify_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: notify_settings ns_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ns_read_super ON public.notify_settings FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: notify_settings ns_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ns_upd_super ON public.notify_settings FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: opportunities opp_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_del_super ON public.opportunities FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('opps'::text)));


--
-- Name: opportunities opp_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_ins_super ON public.opportunities FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('opps'::text)));


--
-- Name: opportunities opp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_pub ON public.opportunities FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));


--
-- Name: opportunities opp_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_super ON public.opportunities FOR SELECT TO authenticated USING ((public.is_super() AND public.has_tab('opps'::text)));


--
-- Name: opportunities opp_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_upd_super ON public.opportunities FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('opps'::text))) WITH CHECK ((public.is_super() AND public.has_tab('opps'::text)));


--
-- Name: opportunities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

--
-- Name: profile_change_requests pcr_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY pcr_insert_own ON public.profile_change_requests FOR INSERT TO authenticated WITH CHECK (((profile_id = auth.uid()) AND (status = 'pending'::text) AND (decided_by IS NULL)));


--
-- Name: profile_change_requests pcr_select_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY pcr_select_own ON public.profile_change_requests FOR SELECT TO authenticated USING (((profile_id = auth.uid()) OR public.is_super() OR public.is_faculty_admin_of(profile_id)));


--
-- Name: pending_profile_writes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.pending_profile_writes ENABLE ROW LEVEL SECURITY;

--
-- Name: pending_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.pending_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: portfolio_items; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;

--
-- Name: portfolio_profile; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.portfolio_profile ENABLE ROW LEVEL SECURITY;

--
-- Name: profile_change_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profile_change_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: profile_scopes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profile_scopes ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles profiles_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = id));


--
-- Name: profiles profiles_select_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_select_own ON public.profiles FOR SELECT USING ((auth.uid() = id));


--
-- Name: profiles profiles_select_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_select_super ON public.profiles FOR SELECT TO authenticated USING ((public.is_super() AND public.has_any_tab(ARRAY['accounts'::text, 'team'::text, 'stats'::text, 'admins'::text])));


--
-- Name: profiles profiles_update_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));


--
-- Name: program_settings prog_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_ins_super ON public.program_settings FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: program_settings prog_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_read_auth ON public.program_settings FOR SELECT TO authenticated USING (true);


--
-- Name: program_settings prog_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_upd_super ON public.program_settings FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: program_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.program_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: program_settings program_settings_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY program_settings_read_guest ON public.program_settings FOR SELECT TO anon USING (true);


--
-- Name: push_subscriptions ps_own_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ps_own_all ON public.push_subscriptions TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: push_secret; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_secret ENABLE ROW LEVEL SECURITY;

--
-- Name: push_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: rate_buckets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rate_buckets ENABLE ROW LEVEL SECURITY;

--
-- Name: rate_secret; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rate_secret ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_requests requests_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY requests_read ON public.admin_requests FOR SELECT USING (((public.is_super() AND public.has_tab('approvals'::text)) OR (requested_by = auth.uid())));


--
-- Name: research_resources res_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_del_super ON public.research_resources FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: research_resources res_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_ins_super ON public.research_resources FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: research_resources res_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_live ON public.research_resources FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: research_resources res_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_super ON public.research_resources FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: research_resources res_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_upd_super ON public.research_resources FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: resource_categories rescat_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_del_super ON public.resource_categories FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('rescats'::text)));


--
-- Name: resource_categories rescat_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_ins_super ON public.resource_categories FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('rescats'::text)));


--
-- Name: resource_categories rescat_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_read ON public.resource_categories FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: resource_categories rescat_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_upd_super ON public.resource_categories FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('rescats'::text))) WITH CHECK (public.is_super());


--
-- Name: research_resources; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.research_resources ENABLE ROW LEVEL SECURITY;

--
-- Name: research_resources research_resources_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY research_resources_read_guest ON public.research_resources FOR SELECT TO anon USING ((status = 'live'::text));


--
-- Name: resource_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;

--
-- Name: resource_categories resource_categories_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY resource_categories_read_guest ON public.resource_categories FOR SELECT TO anon USING (true);


--
-- Name: root_admins; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.root_admins ENABLE ROW LEVEL SECURITY;

--
-- Name: student_activity sa_own_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sa_own_read ON public.student_activity FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: student_activity sa_own_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sa_own_write ON public.student_activity FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: sample_suggestions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.sample_suggestions ENABLE ROW LEVEL SECURITY;

--
-- Name: scholarships sch_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_del_super ON public.scholarships FOR DELETE TO authenticated USING ((public.is_super() AND public.has_tab('sch'::text)));


--
-- Name: scholarships sch_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_ins_super ON public.scholarships FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('sch'::text)));


--
-- Name: scholarships sch_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_pub ON public.scholarships FOR SELECT TO authenticated USING (((pub = 'published'::text) AND public.is_active_user()));


--
-- Name: scholarships sch_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_super ON public.scholarships FOR SELECT TO authenticated USING ((public.is_super() AND public.has_tab('sch'::text)));


--
-- Name: scholarships sch_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_upd_super ON public.scholarships FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('sch'::text))) WITH CHECK ((public.is_super() AND public.has_tab('sch'::text)));


--
-- Name: scheduled_notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.scheduled_notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: schedules; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

--
-- Name: schedules schedules_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_delete ON public.schedules FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));


--
-- Name: schedules schedules_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_insert ON public.schedules FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: schedules schedules_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_read ON public.schedules FOR SELECT TO authenticated USING ((public.my_scope(faculty, department, year) OR public.can_manage_cat(faculty, category, department, year)));


--
-- Name: schedules schedules_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_update ON public.schedules FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: scholarships; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;

--
-- Name: scholarships scholarships_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY scholarships_read_guest ON public.scholarships FOR SELECT TO anon USING (((pub = 'published'::text) AND (deleted_at IS NULL)));


--
-- Name: search_misses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.search_misses ENABLE ROW LEVEL SECURITY;

--
-- Name: session_activity; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.session_activity ENABLE ROW LEVEL SECURITY;

--
-- Name: site_content; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

--
-- Name: site_content_draft; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_content_draft ENABLE ROW LEVEL SECURITY;

--
-- Name: site_dict; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_dict ENABLE ROW LEVEL SECURITY;

--
-- Name: site_dict site_dict_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_dict_read_guest ON public.site_dict FOR SELECT TO anon USING ((status = 'live'::text));


--
-- Name: site_faq; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_faq ENABLE ROW LEVEL SECURITY;

--
-- Name: site_faq site_faq_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_faq_read_guest ON public.site_faq FOR SELECT TO anon USING ((status = 'live'::text));


--
-- Name: site_switches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_switches ENABLE ROW LEVEL SECURITY;

--
-- Name: site_switches site_switches_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_switches_read_guest ON public.site_switches FOR SELECT TO anon USING (true);


--
-- Name: search_misses sm_ins; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sm_ins ON public.search_misses FOR INSERT TO authenticated, anon WITH CHECK (true);


--
-- Name: search_misses sm_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sm_read ON public.search_misses FOR SELECT TO authenticated USING ((public.is_super() AND public.has_tab('misses'::text)));


--
-- Name: scheduled_notifications sn_super_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sn_super_delete ON public.scheduled_notifications FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: scheduled_notifications sn_super_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sn_super_insert ON public.scheduled_notifications FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: scheduled_notifications sn_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sn_super_select ON public.scheduled_notifications FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: scheduled_notifications sn_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sn_super_update ON public.scheduled_notifications FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: student_activity; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_activity ENABLE ROW LEVEL SECURITY;

--
-- Name: study_active; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.study_active ENABLE ROW LEVEL SECURITY;

--
-- Name: study_board; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.study_board ENABLE ROW LEVEL SECURITY;

--
-- Name: study_daily; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.study_daily ENABLE ROW LEVEL SECURITY;

--
-- Name: suggestion_status_history sugg_hist_super_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sugg_hist_super_all ON public.suggestion_status_history TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: suggestions sugg_super_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sugg_super_all ON public.suggestions TO authenticated USING ((public.is_super() AND public.has_tab('sugg'::text))) WITH CHECK ((public.is_super() AND public.has_tab('sugg'::text)));


--
-- Name: sample_suggestions suggest_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY suggest_insert_own ON public.sample_suggestions FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: sample_suggestions suggest_select_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY suggest_select_own ON public.sample_suggestions FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: suggestion_status_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.suggestion_status_history ENABLE ROW LEVEL SECURITY;

--
-- Name: suggestions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

--
-- Name: site_switches sw_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_ins_super ON public.site_switches FOR INSERT TO authenticated WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: site_switches sw_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_read_auth ON public.site_switches FOR SELECT TO authenticated USING (true);


--
-- Name: site_switches sw_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_upd_super ON public.site_switches FOR UPDATE TO authenticated USING ((public.is_super() AND public.has_tab('content'::text))) WITH CHECK ((public.is_super() AND public.has_tab('content'::text)));


--
-- Name: term_answers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_answers ENABLE ROW LEVEL SECURITY;

--
-- Name: term_answers term_answers_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY term_answers_own ON public.term_answers FOR SELECT USING ((user_id = auth.uid()));


--
-- Name: term_misses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_misses ENABLE ROW LEVEL SECURITY;

--
-- Name: term_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: term_srs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_srs ENABLE ROW LEVEL SECURITY;

--
-- Name: term_srs term_srs_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY term_srs_own ON public.term_srs FOR SELECT USING ((user_id = auth.uid()));


--
-- Name: term_suggestions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_suggestions ENABLE ROW LEVEL SECURITY;

--
-- Name: term_misses tm_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tm_delete ON public.term_misses FOR DELETE TO authenticated USING (public.can_review_terms());


--
-- Name: term_misses tm_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tm_read ON public.term_misses FOR SELECT TO authenticated USING (public.can_review_terms());


--
-- Name: term_reports tr_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_delete ON public.term_reports FOR DELETE TO authenticated USING (public.can_review_terms());


--
-- Name: term_reports tr_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_insert_own ON public.term_reports FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: term_reports tr_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_read ON public.term_reports FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.can_review_terms()));


--
-- Name: term_reports tr_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_update ON public.term_reports FOR UPDATE TO authenticated USING (public.can_review_terms()) WITH CHECK (public.can_review_terms());


--
-- Name: term_suggestions ts_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_insert_own ON public.term_suggestions FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: term_suggestions ts_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_read ON public.term_suggestions FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.can_review_terms()));


--
-- Name: term_suggestions ts_read_accepted; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_read_accepted ON public.term_suggestions FOR SELECT TO authenticated USING (((status = 'accepted'::text) AND public.is_active_user()));


--
-- Name: term_suggestions ts_review_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_review_delete ON public.term_suggestions FOR DELETE TO authenticated USING (public.can_review_terms());


--
-- Name: term_suggestions ts_review_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_review_update ON public.term_suggestions FOR UPDATE TO authenticated USING (public.can_review_terms()) WITH CHECK (public.can_review_terms());


--
-- Name: weekly_notice; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.weekly_notice ENABLE ROW LEVEL SECURITY;

--
-- Name: weekly_notice wn_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY wn_super_select ON public.weekly_notice FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: weekly_notice wn_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY wn_super_update ON public.weekly_notice FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: yt_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.yt_cycles ENABLE ROW LEVEL SECURITY;

--
-- Name: yt_replies; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.yt_replies ENABLE ROW LEVEL SECURITY;

--
-- Name: yt_snapshot; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.yt_snapshot ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

\unrestrict sUA0aA188WkR5il6pzr7F7QaldXFcAofYDGBNWsNbh9NmoMqgcGltCU3ApruiNW


-- triggers on auth schema objects (kept out of the public dump on purpose)
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER log_sign_in_session AFTER INSERT ON auth.sessions FOR EACH ROW EXECUTE FUNCTION public.log_sign_in_session();
CREATE TRIGGER log_sign_in_aal2 AFTER UPDATE ON auth.sessions FOR EACH ROW WHEN (((new.aal = 'aal2'::auth.aal_level) AND (old.aal IS DISTINCT FROM 'aal2'::auth.aal_level))) EXECUTE FUNCTION public.log_sign_in_session();
commit;
