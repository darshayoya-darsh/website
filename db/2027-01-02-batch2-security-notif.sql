-- دفعة ٢ على التجريبي: SEC-007، SEC-004، BUG-017، BUG-019

begin;


/* SEC-007: email_verify_mark كانت بتأكد أي بريد لأي مستخدم مسجّل من غير إثبات ملكية.
   دلوقتي: لازم بريد الحساب في auth.users يكون متأكد عند Supabase، ولازم يطابق بريد
   البروفايل (lower-case). أي اختلاف = رفض. */
create or replace function public.email_verify_mark() returns timestamp with time zone
language plpgsql security definer set search_path = public as $$
declare
    v_uid uuid := auth.uid();
    v_at  timestamp with time zone;
    v_conf timestamp with time zone;
    v_auth_email text;
    v_prof_email text;
begin
    if v_uid is null then
        raise exception 'سجّل دخولك أولًا' using errcode = '42501';
    end if;
    select u.email_confirmed_at, lower(u.email) into v_conf, v_auth_email
      from auth.users u where u.id = v_uid;
    select lower(p.email) into v_prof_email from public.profiles p where p.id = v_uid;
    if v_conf is null then
        raise exception 'البريد الإلكتروني مش متأكد عند الحساب' using errcode = '42501';
    end if;
    if v_auth_email is null or v_prof_email is null or v_auth_email is distinct from v_prof_email then
        raise exception 'البريد مختلف عن بريد الحساب' using errcode = '42501';
    end if;
    update public.profiles
       set email_verified_at = coalesce(email_verified_at, now())
     where id = v_uid
     returning email_verified_at into v_at;
    return v_at;
end $$;



/* SEC-007 (تكملة): أي تغيير لبريد البروفايل بيصفّر علامة التأكيد. */
create or replace function public.profiles_email_verified_reset() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    new.email_verified_at := null;
  end if;
  return new;
end $$;

drop trigger if exists profiles_email_verified_reset_t on public.profiles;
create trigger profiles_email_verified_reset_t
  before update of email on public.profiles
  for each row execute function public.profiles_email_verified_reset();



/* SEC-004: yt_is_super كانت بتفحص role='admin' بس (بدون aal2/TOTP)، فباسورد وحده يكفي
   لترحيل السنة الدراسية. بقت تنادي is_super() نفسها. */
create or replace function public.yt_is_super() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_super();
$$;


-- BUG-017
CREATE OR REPLACE FUNCTION public.notif_simple()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ev text; ttl text; lnk text; fac text; dep text; yr smallint;
begin
  if tg_table_name = 'scholarships' then
    ev := 'scholarship.new'; ttl := 'منحة جديدة: '||coalesce(new.ar, new.name, ''); lnk := '/scholarships';
  elsif tg_table_name = 'opportunities' then
    /* BUG-017: قيد الجدول بيسمح published/hidden/pending — مفيش 'live' أصلًا. */
    if coalesce(new.status,'') <> 'published' then return new; end if;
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
end $function$;

-- BUG-019 (notif_scheduled_ensure): pushed_at = null بدل now()
CREATE OR REPLACE FUNCTION public.notif_scheduled_ensure()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.scheduled_notifications; nid bigint;
begin
  for r in select * from public.scheduled_notifications
            where status = 'pending' and send_at <= now()
            order by send_at loop
    nid := null;
    insert into public.notifications (source, event_key, title, body, link, faculty, department, year, dedupe_key, created_by, created_at, pushed_at)
    values ('manual', 'sched.' || r.id, r.title, r.body, r.link, r.faculty, r.department, r.year,
            'sched:' || r.id, r.created_by, r.send_at, null)
    on conflict (dedupe_key) do nothing
    returning id into nid;
    update public.scheduled_notifications
       set status = 'sent', sent_at = now(), sent_notification_id = coalesce(nid, sent_notification_id)
     where id = r.id;
  end loop;
end $function$;

-- BUG-019 (notif_exam_ensure): pushed_at = null بدل now()
CREATE OR REPLACE FUNCTION public.notif_exam_ensure()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
              'exam:' || r.id || ':d' || days || ':' || lg, null, due_at, null)
      on conflict (dedupe_key) do nothing;
    end loop;
  end loop;
end $function$;

-- BUG-019 (notif_weekly_ensure): القاعدة دي مش بتحط pushed_at — مفيش تغيير


commit;