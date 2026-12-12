-- رجوع بند ٢: نشيل تغطية المحتوى ونرجّع الدالة القديمة (الملفات والصلاحيات والطلبات والحسابات والجداول).
begin;
drop trigger if exists audit_news on public.news;
drop trigger if exists audit_opps on public.opportunities;
create trigger audit_opportunities after insert or update or delete on public.opportunities for each row execute function public.opp_audit_trg();
drop trigger if exists audit_site_content on public.site_content;
drop trigger if exists audit_notifications on public.notifications;
create or replace function public.audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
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
  elsif tg_table_name = 'schedules' then
    d := jsonb_build_object('id', r->'id'); tgt := 'schedule ' || coalesce(r->>'id','');
  end if;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), act, tgt, coalesce(d,'{}'::jsonb));
  return coalesce(new, old);
end $$;
revoke all on function public.audit_trg() from anon, authenticated, public;
commit;
