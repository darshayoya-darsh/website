-- ============================================================================
-- ⚠️  سناب شوت قديم — مش مرجعًا للحقيقة.
-- اتصدّر وقت كان فيه ٦٠ جدولًا. الحي فيه ٩٠ جدولًا (فرق ٣٠).
-- ٣١ كائنًا في الحي (٨ جداول · ١٠ دوال · ١٢ سياسة · ١ مشغّل) **مش معرَّف في أي
-- ملف في المستودع**. يعني تشغيل السلسلة كلها بينتج قاعدة ناقصة.
-- شوف docs/engineering/05-db-rebuild.md.
-- الإصلاح: يتولّد سناب جديد من الحي (محتاج pg_dump 17)، أو يتشال خالص وتتحوّل
-- الميجريشنز لسلسلة من الصفر.
-- ============================================================================

-- AZU Science base schema, generated 2026-12-09T00:21Z from the live project (schema only, no data)
begin;
--
-- PostgreSQL database dump
--

\restrict iK2zlugSM03DEFscvasoMmaspls1eONe5b34yugSr8qVVxxyLmFzeekCayGvBvz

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
-- Name: admin_sessions_cleanup(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_sessions_cleanup(p_hours integer DEFAULT 12) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth'
    AS $$
declare n int;
begin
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
-- Name: agent_feedback_counts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agent_feedback_counts() RETURNS TABLE(up bigint, down bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select count(*) filter (where rating='up'), count(*) filter (where rating='down') from public.agent_feedback;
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
-- Name: audit_trg(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.audit_trg() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare r jsonb; o jsonb; a uuid; d jsonb; act text; tgt text;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  a := coalesce(auth.uid(), nullif(r->>'uploaded_by','')::uuid, nullif(r->>'requested_by','')::uuid);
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
    d := jsonb_build_object('email', r->'email','from', o->'role','to', r->'role');
    tgt := 'profile ' || (r->>'id'); act := 'profiles.role_change';
  elsif tg_table_name = 'batch_links' then
    d := jsonb_build_object('faculty', r->'faculty','dept', r->'department','year', r->'year','section', r->'track','has_whatsapp', (r->>'whatsapp_url') is not null,'has_telegram', (r->>'telegram_url') is not null); tgt := 'batch_links ' || coalesce(r->>'id','');
  elsif tg_table_name = 'schedules' then
    d := jsonb_build_object('id', r->'id'); tgt := 'schedule ' || coalesce(r->>'id','');
  end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), act, tgt, coalesce(d,'{}'::jsonb));
  return coalesce(new, old);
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
-- Name: content_publish(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.content_publish() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n int;
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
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
-- Name: error_log_add(text, integer, text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.error_log_add(p_route text, p_status integer DEFAULT 500, p_msg text DEFAULT NULL::text, p_user uuid DEFAULT NULL::uuid, p_ua text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_route text := left(coalesce(p_route,'?'),120);
begin
  if (select count(*) from public.error_logs where ts > now() - interval '1 minute' and route = v_route) > 120 then
    return;
  end if;
  insert into public.error_logs(route, status, user_id, msg, ua)
  values (v_route, coalesce(p_status,500), p_user, left(coalesce(p_msg,''),900), left(coalesce(p_ua,''),200));
  if random() < 0.02 then
    delete from public.error_logs where ts < now() - interval '30 days';
  end if;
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
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'student');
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
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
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

CREATE FUNCTION public.list_agent_feedback(p_rating text DEFAULT NULL::text, p_limit integer DEFAULT 50) RETURNS TABLE(id bigint, created_at timestamp with time zone, rating text, question text, answer text, comment text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select f.id, f.created_at, f.rating, f.question, f.answer, f.comment
    from public.agent_feedback f
    where (p_rating is null or f.rating = p_rating)
    order by f.created_at desc limit least(greatest(p_limit,1),200);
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
-- Name: my_email(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_email() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ select email from public.profiles where id = auth.uid() $$;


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
    SET search_path TO 'public'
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
    CONSTRAINT notifications_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT notifications_event_key_check CHECK (((char_length(event_key) >= 2) AND (char_length(event_key) <= 40))),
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
  if auth.uid() is distinct from '48eea8eb-97a9-4a22-be5a-76f3307049ee'::uuid then raise exception 'forbidden'; end if;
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
-- Name: profile_save(text, text, text, smallint, text, text, text, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.profile_save(p_full_name text DEFAULT NULL::text, p_faculty text DEFAULT NULL::text, p_department text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint, p_track text DEFAULT NULL::text, p_lang text DEFAULT NULL::text, p_avatar_path text DEFAULT NULL::text, p_clear text[] DEFAULT '{}'::text[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  u uuid := auth.uid();
  v_name  text := nullif(btrim(coalesce(p_full_name,'')), '');
  v_fac   text := nullif(btrim(coalesce(p_faculty,'')), '');
  v_dept  text := nullif(btrim(coalesce(p_department,'')), '');
  v_track text := nullif(btrim(coalesce(p_track,'')), '');
  v_lang  text := nullif(btrim(coalesce(p_lang,'')), '');
  v_av    text := nullif(btrim(coalesce(p_avatar_path,'')), '');
begin
  -- الهوية من الجلسة بس. مفيش id جاي من العميل.
  if u is null then raise exception 'سجّل دخولك أولًا' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.status = 'active') then
    raise exception 'الحساب غير متاح' using errcode = '42501';
  end if;

  -- أسماء الأعمدة المسموح تفريغها، ومفيش غيرها.
  if p_clear is not null and exists (
       select 1 from unnest(p_clear) k
       where k not in ('full_name','faculty','department','year','track','lang','avatar_path')) then
    raise exception 'طلب غير صالح' using errcode = '22023';
  end if;

  -- الاسم: 2..80 حرف، بدون رموز أو روابط أو رموز تحكم.
  if p_full_name is not null and (v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80
     or v_name ~ '[@<>/\\]' or v_name ~* 'https?:|www\.' or v_name ~ '[[:cntrl:]]') then
    raise exception 'الاسم غير مقبول' using errcode = '22023';
  end if;

  -- الكلية والقسم والشعبة نص حر من قوائم الفرونت، فالتقق شكلي: طول 60، بدون رموز أو روابط أو تحكم.
  if v_fac is not null and (char_length(v_fac) > 60 or v_fac ~ '[@<>\\]' or v_fac ~* 'https?:|www\.' or v_fac ~ '[[:cntrl:]]') then
    raise exception 'بيانات الكلية غير مقبولة' using errcode = '22023';
  end if;
  if v_dept is not null and (char_length(v_dept) > 60 or v_dept ~ '[@<>\\]' or v_dept ~* 'https?:|www\.' or v_dept ~ '[[:cntrl:]]') then
    raise exception 'بيانات القسم غير مقبولة' using errcode = '22023';
  end if;
  if v_track is not null and (char_length(v_track) > 60 or v_track ~ '[@<>\\]' or v_track ~* 'https?:|www\.' or v_track ~ '[[:cntrl:]]') then
    raise exception 'بيانات الشعبة غير مقبولة' using errcode = '22023';
  end if;

  if v_lang is not null and v_lang not in ('ar','en') then
    raise exception 'اللغة غير مقبولة' using errcode = '22023';
  end if;
  if p_year is not null and (p_year < 1 or p_year > 4) then
    raise exception 'السنة غير مقبولة' using errcode = '22023';
  end if;

  -- صورة الحساب: مسار داخل مجلد صاحب الطلب بس، بدون رجوع للخلف.
  if v_av is not null and (v_av not like u::text || '/%' or v_av ~ '\.\.' or v_av ~ '[[:cntrl:]]') then
    raise exception 'مسار الصورة غير مقبول' using errcode = '22023';
  end if;

  update public.profiles set
    full_name   = case when 'full_name'   = any(p_clear) then null else coalesce(v_name,  full_name)   end,
    faculty     = case when 'faculty'     = any(p_clear) then null else coalesce(v_fac,   faculty)     end,
    department  = case when 'department'  = any(p_clear) then null else coalesce(v_dept,  department)  end,
    year        = case when 'year'        = any(p_clear) then null else coalesce(p_year,  year)        end,
    track       = case when 'track'       = any(p_clear) then null else coalesce(v_track, track)       end,
    lang        = case when 'lang'        = any(p_clear) then null else coalesce(v_lang,  lang)        end,
    avatar_path = case when 'avatar_path' = any(p_clear) then null else coalesce(v_av,    avatar_path) end
  where id = u;

  return (select jsonb_build_object(
            'id', p.id, 'full_name', p.full_name, 'faculty', p.faculty, 'department', p.department,
            'year', p.year, 'track', p.track, 'lang', p.lang, 'avatar_path', p.avatar_path)
          from public.profiles p where p.id = u);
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
-- Name: push_done(text, bigint, bigint[], bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_done(p_secret text, p_notification_id bigint, p_ok bigint[] DEFAULT '{}'::bigint[], p_dead bigint[] DEFAULT '{}'::bigint[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  update public.notifications set pushed_at = now() where notifications.id = p_notification_id and notifications.pushed_at is null;
  update public.push_subscriptions set last_ok_at = now(), failed_count = 0 where push_subscriptions.id = any(coalesce(p_ok, '{}'));
  update public.push_subscriptions set failed_count = push_subscriptions.failed_count + 1 where push_subscriptions.id = any(coalesce(p_dead, '{}'));
  delete from public.push_subscriptions where push_subscriptions.failed_count >= 5;
end $$;


--
-- Name: push_pending(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_pending(p_secret text, p_limit integer DEFAULT 20) RETURNS TABLE(id bigint, title text, body text, link text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_secret is null or encode(digest(p_secret,'sha256'),'hex') <> (select ps.token_hash from public.push_secret ps where ps.id) then
    raise exception 'forbidden';
  end if;
  return query
    select n.id, n.title, n.body, n.link
    from public.notifications n
    where n.status = 'live' and n.pushed_at is null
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
  if p_secret is null or p_secret <> (select token from public.push_secret where id) then
    raise exception 'forbidden';
  end if;
  return query
    select s.id, s.endpoint, s.p256dh, s.auth_key
    from public.push_subscriptions s
    join public.profiles pr on pr.id = s.user_id
    join public.notifications n on n.id = p_notification_id
    where n.status = 'live'
      and (n.user_id is null or pr.id = n.user_id)
      and (n.faculty is null or pr.faculty = n.faculty)
      and (n.department is null or pr.department = n.department)
      and (n.year is null or pr.year = n.year)
      and (n.track is null or pr.track = n.track)
      and s.failed_count < 5;
end $$;


--
-- Name: rate_hit(text, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rate_hit(p_key text, p_cap integer, p_window_ms integer) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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
-- Name: set_super(text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_super(p_email text, p_on boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare t public.profiles;
begin
  if not public.is_root() then raise exception 'هذا الإجراء للسوبر أدمن الأساسي فقط'; end if;
  select * into t from public.profiles where lower(email) = lower(trim(p_email));
  if t.id is null then raise exception 'لا يوجد حساب بهذا البريد. يجب أن يسجّل أولًا.'; end if;
  if exists(select 1 from public.root_admins where user_id = t.id) then
    raise exception 'لا يمكن تغيير صلاحية السوبر أدمن الأساسي';
  end if;
  update public.profiles set role = case when p_on then 'admin' else 'student' end where id = t.id;
end $$;


--
-- Name: study_admin_board(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.study_admin_board() RETURNS TABLE(user_id uuid, name text, total_minutes bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_root() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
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
    SET search_path TO 'public'
    AS $$
declare v_hdr text := coalesce(current_setting('request.headers', true), '{}')::json->>'x-azu-rl';
begin
  if v_hdr is null or v_hdr <> (select v from public.rate_secret where id = 1) then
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
    CONSTRAINT admin_grants_perms_check CHECK ((perms = ANY (ARRAY['full'::text, 'upload_only'::text]))),
    CONSTRAINT admin_grants_scope_check CHECK ((scope = ANY (ARRAY['cohort'::text, 'track'::text, 'faculty'::text])))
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
    CONSTRAINT agent_feedback_answer_check CHECK ((length(answer) <= 4000)),
    CONSTRAINT agent_feedback_comment_check CHECK (((comment IS NULL) OR (length(comment) <= 600))),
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
    ext text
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
    CONSTRAINT lab_sims_url_check CHECK (((url IS NULL) OR (url ~ '^https://[^\s]{4,300}$'::text)))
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
    CONSTRAINT opportunities_status_check CHECK ((status = ANY (ARRAY['published'::text, 'hidden'::text]))),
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
    lang text DEFAULT 'en'::text NOT NULL,
    CONSTRAINT profiles_lang_check CHECK ((lang = ANY (ARRAY['en'::text, 'ar'::text]))),
    CONSTRAINT profiles_status_check CHECK ((status = ANY (ARRAY['active'::text, 'suspended'::text])))
);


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
    CONSTRAINT program_settings_careers_check CHECK (((careers IS NULL) OR (COALESCE(array_length(careers, 1), 0) <= 10))),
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
    CONSTRAINT resource_categories_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 60))),
    CONSTRAINT resource_categories_icon_check CHECK ((icon ~ '^[a-z][a-z-]{0,30}$'::text)),
    CONSTRAINT resource_categories_id_check CHECK ((id ~ '^[a-z][a-z0-9-]{0,30}$'::text)),
    CONSTRAINT resource_categories_pos_check CHECK (((pos >= 0) AND (pos <= 99)))
);


--
-- Name: root_admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.root_admins (
    user_id uuid NOT NULL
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
    CONSTRAINT suggestions_admin_notes_check CHECK (((admin_notes IS NULL) OR (char_length(admin_notes) <= 2000))),
    CONSTRAINT suggestions_attachment_key_check CHECK (((attachment_key IS NULL) OR (attachment_key ~ '^sugg/[0-9a-f-]{36}/[a-z0-9-]+\.(jpg|jpeg|png|webp)$'::text))),
    CONSTRAINT suggestions_category_check CHECK ((category = ANY (ARRAY['suggestion'::text, 'complaint'::text, 'technical'::text, 'inquiry'::text, 'praise'::text]))),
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
-- Name: site_faq id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_faq ALTER COLUMN id SET DEFAULT nextval('public.site_faq_id_seq'::regclass);


--
-- Name: suggestion_status_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history ALTER COLUMN id SET DEFAULT nextval('public.suggestion_status_history_id_seq'::regclass);


--
-- Name: suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions ALTER COLUMN id SET DEFAULT nextval('public.suggestions_id_seq'::regclass);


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
-- Name: files files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_pkey PRIMARY KEY (id);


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
-- Name: content_history_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_history_ts_idx ON public.content_history USING btree (ts DESC, id DESC);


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
-- Name: files_course_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_course_order_idx ON public.files USING btree (faculty, department, year, course_code, kind, sort_order, id);


--
-- Name: files_scope_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_scope_idx ON public.files USING btree (faculty, department, status, year);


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
-- Name: research_res_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX research_res_status_idx ON public.research_resources USING btree (status, pos, id);


--
-- Name: sch_pub_sort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sch_pub_sort_idx ON public.scholarships USING btree (pub, sort);


--
-- Name: schedules_cohort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_cohort_idx ON public.schedules USING btree (faculty, category, department, year);


--
-- Name: schedules_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_type_idx ON public.schedules USING btree (faculty, category, department, year, sched_type);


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
-- Name: admin_grants admin_grants_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_grants_guard_t BEFORE INSERT OR DELETE OR UPDATE ON public.admin_grants FOR EACH ROW EXECUTE FUNCTION public.admin_grants_guard();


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

CREATE TRIGGER audit_news AFTER INSERT OR DELETE OR UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_audit_trg();


--
-- Name: opportunities audit_opportunities; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_opportunities AFTER INSERT OR DELETE OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.opp_audit_trg();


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
-- Name: experiences experiences_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER experiences_guard_t BEFORE INSERT ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.experiences_guard();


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
-- Name: news news_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER news_touch_t BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_touch();


--
-- Name: academic_courses notif_t_courses; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_courses AFTER INSERT ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.notif_simple();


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
-- Name: course_progress course_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_progress
    ADD CONSTRAINT course_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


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
-- Name: files files_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id);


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
-- Name: term_reports term_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_reports
    ADD CONSTRAINT term_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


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

CREATE POLICY acad_del_super ON public.academic_courses FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: academic_courses acad_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_ins_super ON public.academic_courses FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: academic_courses acad_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_read ON public.academic_courses FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: academic_courses acad_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_upd_super ON public.academic_courses FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: academic_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.academic_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_grants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_grants ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: agent_feedback; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.agent_feedback ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_audit audit_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY audit_read_super ON public.admin_audit FOR SELECT TO authenticated USING (public.is_super());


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
-- Name: site_dict dict_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_del_super ON public.site_dict FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: site_dict dict_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_ins_super ON public.site_dict FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: site_dict dict_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_live ON public.site_dict FOR SELECT TO authenticated USING ((status = 'live'::text));


--
-- Name: site_dict dict_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_super ON public.site_dict FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: site_dict dict_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_upd_super ON public.site_dict FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: site_content_draft draft_all_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY draft_all_super ON public.site_content_draft TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: el_names; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.el_names ENABLE ROW LEVEL SECURITY;

--
-- Name: el_names eln_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_del_super ON public.el_names FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: el_names eln_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_ins_super ON public.el_names FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: el_names eln_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_live ON public.el_names FOR SELECT TO authenticated USING ((status = 'live'::text));


--
-- Name: el_names eln_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_super ON public.el_names FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: el_names eln_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_upd_super ON public.el_names FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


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

CREATE POLICY exp_read_own ON public.experiences FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.is_super()));


--
-- Name: experiences exp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_read_pub ON public.experiences FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));


--
-- Name: experiences exp_super_del; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_del ON public.experiences FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: experiences exp_super_upd; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_upd ON public.experiences FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: experience_hearts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.experience_hearts ENABLE ROW LEVEL SECURITY;

--
-- Name: experiences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;

--
-- Name: site_faq faq_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_del_super ON public.site_faq FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: site_faq faq_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_ins_super ON public.site_faq FOR INSERT TO authenticated WITH CHECK (public.is_super());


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

CREATE POLICY faq_upd_super ON public.site_faq FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: files; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

--
-- Name: files files_delete_full; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_delete_full ON public.files FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));


--
-- Name: files files_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_read_live ON public.files FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.my_scope(faculty, department, year)));


--
-- Name: files files_select_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_select_scoped ON public.files FOR SELECT USING (public.can_manage_cat(faculty, category, department, year));


--
-- Name: files files_update_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_update_scoped ON public.files FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: files files_write_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_write_scoped ON public.files FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: admin_grants grants_read_own_faculty; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_faculty ON public.admin_grants FOR SELECT USING (((scope = ANY (ARRAY['track'::text, 'cohort'::text])) AND public.is_faculty_admin(faculty)));


--
-- Name: admin_grants grants_read_own_or_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_or_super ON public.admin_grants FOR SELECT USING ((public.is_super() OR (email = public.my_email())));


--
-- Name: admin_grants grants_read_own_track; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_track ON public.admin_grants FOR SELECT USING (((scope = 'cohort'::text) AND public.is_track_admin(faculty, category, track)));


--
-- Name: admin_grants grants_write_super_only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_write_super_only ON public.admin_grants USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: content_history hist_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hist_read_super ON public.content_history FOR SELECT TO authenticated USING (public.is_super());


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

CREATE POLICY inbox_super_delete ON public.inbox_messages FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: inbox_messages inbox_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_select ON public.inbox_messages FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: inbox_messages inbox_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_update ON public.inbox_messages FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: interest_suggestions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.interest_suggestions ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_docs knowledge_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_del_super ON public.knowledge_docs FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: knowledge_docs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_docs ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_docs knowledge_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_ins_super ON public.knowledge_docs FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: knowledge_docs knowledge_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_read ON public.knowledge_docs FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: knowledge_docs knowledge_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_upd_super ON public.knowledge_docs FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: lab_sims lab_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_del_super ON public.lab_sims FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: lab_sims lab_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_ins_super ON public.lab_sims FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: lab_sims lab_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_live ON public.lab_sims FOR SELECT TO authenticated USING ((status = 'live'::text));


--
-- Name: lab_sims lab_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_super ON public.lab_sims FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: lab_sims; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lab_sims ENABLE ROW LEVEL SECURITY;

--
-- Name: lab_sims lab_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_upd_super ON public.lab_sims FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: my_schedule; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.my_schedule ENABLE ROW LEVEL SECURITY;

--
-- Name: my_schedule my_schedule_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY my_schedule_own ON public.my_schedule USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: news; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

--
-- Name: news news_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_del_super ON public.news FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: news news_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_ins_super ON public.news FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: news news_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_pub ON public.news FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));


--
-- Name: news news_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_super ON public.news FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: news news_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_upd_super ON public.news FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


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

CREATE POLICY opp_del_super ON public.opportunities FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: opportunities opp_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_ins_super ON public.opportunities FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: opportunities opp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_pub ON public.opportunities FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));


--
-- Name: opportunities opp_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_super ON public.opportunities FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: opportunities opp_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_upd_super ON public.opportunities FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: opportunities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY profiles_select_super ON public.profiles FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: profiles profiles_update_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));


--
-- Name: program_settings prog_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_ins_super ON public.program_settings FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: program_settings prog_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_read_auth ON public.program_settings FOR SELECT TO authenticated USING (true);


--
-- Name: program_settings prog_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_upd_super ON public.program_settings FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: program_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.program_settings ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY requests_read ON public.admin_requests FOR SELECT USING ((public.is_super() OR (requested_by = auth.uid())));


--
-- Name: research_resources res_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_del_super ON public.research_resources FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: research_resources res_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_ins_super ON public.research_resources FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: research_resources res_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_live ON public.research_resources FOR SELECT TO authenticated USING ((status = 'live'::text));


--
-- Name: research_resources res_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_super ON public.research_resources FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: research_resources res_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_upd_super ON public.research_resources FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: resource_categories rescat_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_del_super ON public.resource_categories FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: resource_categories rescat_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_ins_super ON public.resource_categories FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: resource_categories rescat_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_read ON public.resource_categories FOR SELECT TO authenticated USING (public.is_active_user());


--
-- Name: resource_categories rescat_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_upd_super ON public.resource_categories FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: research_resources; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.research_resources ENABLE ROW LEVEL SECURITY;

--
-- Name: resource_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;

--
-- Name: root_admins; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.root_admins ENABLE ROW LEVEL SECURITY;

--
-- Name: scholarships sch_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_del_super ON public.scholarships FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: scholarships sch_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_ins_super ON public.scholarships FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: scholarships sch_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_pub ON public.scholarships FOR SELECT TO authenticated USING (((pub = 'published'::text) AND public.is_active_user()));


--
-- Name: scholarships sch_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_super ON public.scholarships FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: scholarships sch_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_upd_super ON public.scholarships FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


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
-- Name: site_faq; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_faq ENABLE ROW LEVEL SECURITY;

--
-- Name: site_switches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_switches ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY sugg_super_all ON public.suggestions TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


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

CREATE POLICY sw_ins_super ON public.site_switches FOR INSERT TO authenticated WITH CHECK (public.is_super());


--
-- Name: site_switches sw_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_read_auth ON public.site_switches FOR SELECT TO authenticated USING (true);


--
-- Name: site_switches sw_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_upd_super ON public.site_switches FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: term_misses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_misses ENABLE ROW LEVEL SECURITY;

--
-- Name: term_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.term_reports ENABLE ROW LEVEL SECURITY;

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

\unrestrict iK2zlugSM03DEFscvasoMmaspls1eONe5b34yugSr8qVVxxyLmFzeekCayGvBvz


-- triggers on auth schema objects (kept out of the public dump on purpose)
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER log_sign_in_session AFTER INSERT ON auth.sessions FOR EACH ROW EXECUTE FUNCTION public.log_sign_in_session();
CREATE TRIGGER log_sign_in_aal2 AFTER UPDATE ON auth.sessions FOR EACH ROW WHEN (((new.aal = 'aal2'::auth.aal_level) AND (old.aal IS DISTINCT FROM 'aal2'::auth.aal_level))) EXECUTE FUNCTION public.log_sign_in_session();
commit;
