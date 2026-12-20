/* سجل الإشعارات: الإشعارات التلقائية (auto/digest) تتسجل باسم «النظام» بدل اسم اللي فتح الجلسة.
   الحالة الحالية: التريجر audit_notifications بينفّذ audit_trg()، وللإشعارات بيرجع بدرى
   لو source <> 'manual'، فالإشعارات التلقائية مش متسجلة خالص، واليدوية بتتسجل باسم المستخدم.
   الباتش ده بيضيف تريجر تاني للإشعارات التلقائية بس، وبيسيب الدالة القديمة زي ما هي
   (فمفيش أي خطر على باقي الجداول اللي نفس الدالة بتخدمها). */

create or replace function public.notif_audit_auto()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  act text := 'notifications.auto';
  tgt text;
  d jsonb;
begin
  /* اليدوية بتتسجل من التريجر القديم باسم المستخدم؛ ده للإشعارات التلقائية بس. */
  if coalesce(new.source, 'manual') = 'manual' then
    return new;
  end if;
  d := jsonb_build_object(
    'id', new.id,
    'title', new.title,
    'source', new.source,
    'faculty', new.faculty,
    'department', new.department,
    'year', new.year,
    'event_key', new.event_key,
    'recipients', (select count(*) from public.profiles p
      where p.role = 'student'
        and (new.faculty is null or p.faculty = new.faculty)
        and (new.department is null or p.department = new.department)
        and (new.year is null or p.year = new.year))
  );
  tgt := 'notification ' || coalesce(new.id::text, '');
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (null, 'النظام', act, tgt, d);
  return new;
end
$function$;

drop trigger if exists audit_notifications_auto on public.notifications;
create trigger audit_notifications_auto
after insert on public.notifications
for each row execute function public.notif_audit_auto();
