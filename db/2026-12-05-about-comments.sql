-- تعليقات صفحة About: للمسجلين بس، بتظهر فورًا، فيها زر إبلاغ،
-- والمدير الأعلى بس يقدر يخفي/يمسح تعليق ويقفل التعليقات كلها.
-- مفيش أي تعديل على الصلاحيات: الإخفاء والمسح والمفتاح بيتفحصوا بـ role = 'admin' جوه الدالة نفسها.
begin;

create table if not exists public.about_comments (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  body         text not null,
  created_at   timestamptz not null default now(),
  status       text not null default 'live' check (status in ('live', 'hidden', 'deleted')),
  moderated_by uuid,
  moderated_at timestamptz,
  constraint about_comments_body_check check (char_length(body) between 2 and 800)
);
comment on table public.about_comments is 'تعليقات صفحة About. الحالة: ظاهر / مخفي / ممسوح (مسح ناعم).';

create index if not exists about_comments_live_idx on public.about_comments (created_at desc) where status = 'live';

create table if not exists public.about_comment_reports (
  id         bigint generated always as identity primary key,
  comment_id bigint not null references public.about_comments(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comment_id, user_id)
);
comment on table public.about_comment_reports is 'إبلاغات الطلبة عن تعليق: واحد لكل طالب لكل تعليق.';

alter table public.about_comments         enable row level security;
alter table public.about_comment_reports  enable row level security;
/* مفيش policies: كل الوصول من الدوال (security definer) بس. */

/* ---------- المفتاح: التعليقات شغالة ولا مقفولة ---------- */
create or replace function public.about_comments_on()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select enabled from public.site_switches where key = 'aboutcomments'), true);
$$;

/* ---------- قايمة التعليقات الظاهرة (للزوار والمسجلين) ---------- */
create or replace function public.about_comments_list()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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

/* ---------- إضافة تعليق ---------- */
create or replace function public.about_comment_add(p_body text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

/* ---------- إبلاغ ---------- */
create or replace function public.about_comment_report(p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); c public.about_comments;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select * into c from public.about_comments where id = p_id and status = 'live';
  if c.id is null then raise exception 'التعليق مش موجود.' using errcode = '22023'; end if;
  if c.user_id = u then raise exception 'ده تعليقك انت، مش محتاج تبلّغ عنه.' using errcode = '22023'; end if;
  insert into public.about_comment_reports (comment_id, user_id) values (p_id, u) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

/* ---------- المدير الأعلى: قايمة كاملة + إخفاء/إظهار + مسح + مفتاح ---------- */
create or replace function public.about_comments_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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

create or replace function public.about_comment_hide(p_id bigint, p_hide boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.about_comment_delete(p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.about_comments_switch(p_on boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid();
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  insert into public.site_switches (key, enabled, updated_at, updated_by) values ('aboutcomments', coalesce(p_on, true), now(), u)
  on conflict (key) do update set enabled = excluded.enabled, updated_at = now(), updated_by = u;
  insert into public.admin_audit (actor, actor_email, action, target, detail)
  values (u, (select email from public.profiles where id = u), 'about_comment.switch', 'aboutcomments', jsonb_build_object('enabled', coalesce(p_on, true)));
  return jsonb_build_object('ok', true, 'enabled', coalesce(p_on, true));
end $$;

/* ---------- الصلاحيات ---------- */
revoke all on function public.about_comments_on() from public;
revoke all on function public.about_comments_list() from public;
revoke all on function public.about_comment_add(text) from public, anon;
revoke all on function public.about_comment_report(bigint) from public, anon;
revoke all on function public.about_comments_admin() from public, anon;
revoke all on function public.about_comment_hide(bigint, boolean) from public, anon;
revoke all on function public.about_comment_delete(bigint) from public, anon;
revoke all on function public.about_comments_switch(boolean) from public, anon;

/* القايمة بس هي المتاحة للزوار (صفحة About عامة)، والباقي للمسجلين. */
grant execute on function public.about_comments_list() to anon, authenticated;
grant execute on function public.about_comment_add(text) to authenticated;
grant execute on function public.about_comment_report(bigint) to authenticated;
grant execute on function public.about_comments_admin() to authenticated;
grant execute on function public.about_comment_hide(bigint, boolean) to authenticated;
grant execute on function public.about_comment_delete(bigint) to authenticated;
grant execute on function public.about_comments_switch(boolean) to authenticated;

commit;
