-- إشعار شخصي لصاحب الاقتراح لما حالته تتغير (قاموس / صندوق مقترحات / اقتراح اهتمام).
-- كل حاجة هنا إضافية وآمنة: عمود user_id جديد nullable، وكل الدوال القديمة بتتعاد بنفس السلوك
-- لما user_id يكون null. مفيهاش أي تغيير على أدوار أو صلاحيات.
begin;

-- 1) عمود المستخدم المستهدف (null = إشعار لكل نطاق الكلية/القسم/السنة زي الأول)
alter table public.notifications add column if not exists user_id uuid references public.profiles(id) on delete cascade;
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc) where user_id is not null;

-- 2) المطابقة: الإشعار الشخصي يوصل لصاحبه بس
create or replace function public.notif_matches(n public.notifications) returns boolean
language sql stable security definer set search_path to 'public' as $$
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
revoke all on function public.notif_matches(public.notifications) from anon, public;

-- 3) البوش: الإشعار الشخصي يتبعت لصاحبه بس
create or replace function public.push_targets(p_secret text, p_notification_id bigint)
returns table (sub_id bigint, endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path to 'public' as $$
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
revoke all on function public.push_targets(text, bigint) from public;
grant execute on function public.push_targets(text, bigint) to anon, authenticated;

-- 4) إنشاء إشعار لمستخدم واحد (سقف 20 في اليوم لكل مستخدم عشان مايبقاش سبام)
create or replace function public.notif_user(
  p_user uuid, p_event text, p_title text, p_body text, p_link text, p_dedupe text
) returns void language plpgsql security definer set search_path to 'public' as $$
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
revoke all on function public.notif_user(uuid, text, text, text, text, text) from anon, public;

-- 5) تريجر تغيّر حالة الاقتراح
create or replace function public.notif_sugg_status() returns trigger
language plpgsql security definer set search_path to 'public' as $$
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
revoke all on function public.notif_sugg_status() from anon, public;

drop trigger if exists notif_t_term_sugg on public.term_suggestions;
create trigger notif_t_term_sugg after update of status on public.term_suggestions
  for each row execute function public.notif_sugg_status();

drop trigger if exists notif_t_sugg on public.suggestions;
create trigger notif_t_sugg after update of status on public.suggestions
  for each row execute function public.notif_sugg_status();

drop trigger if exists notif_t_int_sugg on public.interest_suggestions;
create trigger notif_t_int_sugg after update of status on public.interest_suggestions
  for each row execute function public.notif_sugg_status();

commit;
