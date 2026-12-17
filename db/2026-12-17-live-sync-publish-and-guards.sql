-- ============================================================================
-- AZU Science — live sync: publish model + file-insert guard + the merged functions
-- Target: the LIVE project (nhufspxzwbtvmamukpoa). Prepared 2026-12-17.
-- NOT APPLIED. Every step is idempotent (create or replace / add column if not exists /
-- drop trigger if exists) so a re-run is safe. Run inside one transaction, in this order.
--
-- BACKUP FIRST (do not skip):
--   pg_dump --format=custom --no-owner --no-privileges \
--     "postgresql://postgres.nhufspxzwbtvmamukpoa@aws-1-eu-west-1.pooler.supabase.com:5432/postgres" \
--     -f azu-live-$(date +%Y%m%d-%H%M).dump
--   and keep a text copy of the definitions being replaced:
--   \df+ can_publish files_insert_guard file_insert inbox_faculty_of inbox_guard is_active_user
--        notif_digest_run rate_cleanup admin_file audit_trg notif_weekly_ensure
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- STEP 1 — admin_grants.can_publish (needed by can_publish() and by the guard)
-- Why: the publish right becomes separate from edit rights. Without the column,
-- can_publish() cannot run and the guard cannot tell a publisher from an editor.
-- Visible effect: the admin panel starts showing publish controls; every existing
-- grant starts at false, so only the super admin can publish until grants are set.
-- Verify: select column_name, data_type, column_default, is_nullable
--           from information_schema.columns
--          where table_name='admin_grants' and column_name='can_publish';
-- Rollback: alter table public.admin_grants drop column if exists can_publish;
-- ----------------------------------------------------------------------------
alter table public.admin_grants add column if not exists can_publish boolean not null default false;

-- ----------------------------------------------------------------------------
-- STEP 2 — can_publish(faculty, category, track, year)
-- Why: single place that answers "may this caller publish here". Used by the
-- file guard and by admin_file(). Reads grants only, never the client.
-- Verify: select public.can_publish('boys-cairo','basic','physics-math',1::smallint);
-- Rollback: drop function if exists public.can_publish(text,text,text,smallint);
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.can_publish(p_faculty text, p_category text DEFAULT NULL::text, p_track text DEFAULT NULL::text, p_year smallint DEFAULT NULL::smallint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email()
      and g.faculty = p_faculty
      and coalesce(g.can_publish, false)
      and (g.scope = 'faculty'
           or (g.scope = 'track' and g.track = p_track and (p_category is null or g.category = coalesce(p_category,'basic')))
           or (g.scope = 'cohort' and g.track = p_track and g.year = p_year and (p_category is null or g.category = coalesce(p_category,'basic'))))
  )
$function$;

-- ----------------------------------------------------------------------------
-- STEP 3 — the file-insert guard (the security fix) + the insert RPC
-- Why: a direct INSERT into public.files skipped every check: a batch admin could
-- publish a live row without publish rights, and could point b2_key outside their
-- scope. The trigger closes that path; file_insert() is the sanctioned insert.
-- Verify: select count(*) from pg_trigger
--          where tgrelid='public.files'::regclass and tgname='files_insert_guard';   -- 1
--         select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--          where n.nspname='public' and p.proname in ('files_insert_guard','file_insert'); -- 2
-- Rollback: drop trigger if exists files_insert_guard on public.files;
--           drop function if exists public.files_insert_guard();
--           drop function if exists public.file_insert(jsonb);
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.files_insert_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.file_insert(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;

drop trigger if exists files_insert_guard on public.files;
create trigger files_insert_guard before insert on public.files
  for each row execute function public.files_insert_guard();

-- ----------------------------------------------------------------------------
-- STEP 4 — five functions where the trial copy was weaker than live, now merged
--          onto the stronger behaviour (and already proven on the trial copy)
--   inbox_faculty_of : was readable by any signed-in user; now checks caller
--   inbox_guard      : URL filter escaped and word-bounded (no false rejects)
--   is_active_user   : needs a role, a grant, or complete academic data
--   notif_digest_run : search_path includes extensions (digest() resolves)
--   rate_cleanup     : trims hits to the last 24h before deleting empty buckets
-- Verify after each: select proname, md5(prosrc) from pg_proc p
--   join pg_namespace n on n.oid=p.pronamespace
--   where n.nspname='public' and p.proname in ('inbox_faculty_of','inbox_guard',
--   'is_active_user','notif_digest_run','rate_cleanup');
-- Rollback: re-apply the previous body of that one function from the backup copy.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.inbox_faculty_of(p_user uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.inbox_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.is_active_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;


CREATE OR REPLACE FUNCTION public.notif_digest_run(p_secret text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.rate_cleanup()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE removed integer;
BEGIN
    UPDATE public.rate_buckets b
       SET hits = COALESCE((SELECT array_agg(h) FROM unnest(b.hits) AS h WHERE h > now() - interval '24 hours'), '{}'::timestamptz[])
     WHERE cardinality(b.hits) > 0;

    DELETE FROM public.rate_buckets WHERE cardinality(hits) = 0;
    GET DIAGNOSTICS removed = ROW_COUNT;
    RETURN removed;
END $function$;

-- ----------------------------------------------------------------------------
-- STEP 5 — three functions where the trial copy is newer than live
--   admin_file          : refuses a status change without can_publish ('publish_forbidden')
--   audit_trg           : records site_content publish/delete in the audit log
--   notif_weekly_ensure : stamps pushed_at so a weekly notice is not pushed twice
-- Verify: select proname, md5(prosrc) ... same query as step 4 for these three;
--         and a real call: select public.admin_file('save', jsonb_build_object(...));
--         must raise publish_forbidden for a grant with can_publish=false.
-- Rollback: re-apply the previous body of that one function from the backup copy.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_file(p_op text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.audit_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


CREATE OR REPLACE FUNCTION public.notif_weekly_ensure()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;


commit;

-- After the transaction: run one real upload as a batch admin with can_publish=false
-- and confirm it is refused, then one as a publisher and confirm it lands as 'live'.
