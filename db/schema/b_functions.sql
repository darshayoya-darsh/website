SET check_function_bodies = false;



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