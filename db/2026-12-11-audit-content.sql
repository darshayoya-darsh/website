-- بند ٢ (سجل تدقيق ناقص): نوسّع admin_audit يغطي المحتوى (الأخبار والفرص ونصوص الموقع) والإشعارات،
-- بنفس تفصيل الملفات: مين، إيه، على إيه، والقيمة القديمة والجديدة.
-- للقراءة بس من ناحية العميل (نفس سياسة S4)، ومفيش أي تغيير في الصلاحيات.
begin;

create or replace function public.audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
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
revoke all on function public.audit_trg() from anon, authenticated, public;

drop trigger if exists audit_news on public.news;
create trigger audit_news after insert or update or delete on public.news for each row execute function public.audit_trg();

drop trigger if exists audit_opps on public.opportunities;
create trigger audit_opps after insert or update or delete on public.opportunities for each row execute function public.audit_trg();

drop trigger if exists audit_site_content on public.site_content;
create trigger audit_site_content after insert or update or delete on public.site_content for each row execute function public.audit_trg();

drop trigger if exists audit_notifications on public.notifications;
create trigger audit_notifications after insert on public.notifications for each row execute function public.audit_trg();

commit;
