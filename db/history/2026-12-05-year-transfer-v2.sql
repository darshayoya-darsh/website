-- العام الدراسي الجديد — التصميم المعتمد (اختيار الطالب لحالته، لا نقل جماعي).
-- بيحل محل النسخة الجماعية القديمة (year_transfer_preview / year_transfer_run) وبيشيلها.
-- الفكرة: إعلان واحد للكل → الطالب بيسجّل حالته (انتقلت / لسه في سنتي / تخرجت) ويختار مساره
-- → المدير الأعلى بيشوف الأرقام ويدوس تنفيذ → التنفيذ بيطبّق ردود اللي ردوا بس
-- → snapshot + تراجع، وقفل بعد التنفيذ، وكل عملية في سجل النشاط (admin_audit).
-- حسابات المشرفين مبتتلمسش خالص (كل الشغل على role = 'student').
begin;

/* ---------- 1) شيل النسخة الجماعية القديمة ---------- */
drop function if exists public.year_transfer_run(text, text);
drop function if exists public.year_transfer_preview();

/* ---------- 2) الجداول ---------- */
create table if not exists public.yt_cycles (
  id              bigint generated always as identity primary key,
  label           text not null,
  status          text not null default 'announced' check (status in ('announced', 'executed', 'undone')),
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  announced_at    timestamptz,
  executed_at     timestamptz,
  executed_by     uuid,
  executed_count  int,
  undone_at       timestamptz,
  undone_by       uuid
);
comment on table public.yt_cycles is 'دورة العام الدراسي الجديد: إعلان واحد، تنفيذ مرة واحدة، وتراجع.';

/* دورة واحدة نشطة بس: مفيش إعلانين ولا تنفيذ مرتين. */
create unique index if not exists yt_cycles_one_active on public.yt_cycles ((true)) where status in ('announced', 'executed');

create table if not exists public.yt_replies (
  id          bigint generated always as identity primary key,
  cycle_id    bigint not null references public.yt_cycles(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  choice      text not null check (choice in ('promoted', 'stayed', 'graduated')),
  new_track   text,
  replied_at  timestamptz not null default now(),
  applied     boolean not null default false,
  unique (cycle_id, user_id)
);
comment on table public.yt_replies is 'رد الطالب على إعلان العام الدراسي: انتقال / بقاء / تخرج (+ المسار الجديد).';

create table if not exists public.yt_snapshot (
  cycle_id    bigint not null references public.yt_cycles(id) on delete cascade,
  user_id     uuid not null,
  old_year    smallint,
  old_track   text,
  old_role    text,
  old_status  text,
  new_year    smallint,
  new_track   text,
  primary key (cycle_id, user_id)
);
comment on table public.yt_snapshot is 'نسخة بيانات كل حساب قبل التنفيذ، عشان زر التراجع يرجّع كل حاجة زي ما كانت.';

alter table public.yt_cycles   enable row level security;
alter table public.yt_replies  enable row level security;
alter table public.yt_snapshot enable row level security;
/* مفيش policies: كل الوصول من الدوال (security definer) بس. */

/* ---------- 3) مساعد: هل المستخدم مدير أعلى؟ ---------- */
create or replace function public.yt_is_super()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

/* ---------- 4) للطالب: الدورة الحالية وردّه ---------- */
create or replace function public.yt_my()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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

/* ---------- 5) للطالب: يسجّل حالته ---------- */
create or replace function public.yt_reply(p_choice text, p_track text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

/* ---------- 6) للمدير الأعلى: إعلان واحد للكل ---------- */
create or replace function public.yt_announce(p_label text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

/* ---------- 7) للمدير الأعلى: الأرقام قبل التنفيذ ---------- */
create or replace function public.yt_state()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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

/* ---------- 8) للمدير الأعلى: تنفيذ ردود اللي ردوا بس ---------- */
create or replace function public.yt_execute(p_confirm text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

/* ---------- 9) للمدير الأعلى: تراجع ---------- */
create or replace function public.yt_undo()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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

/* ---------- 10) الصلاحيات ---------- */
revoke all on function public.yt_is_super() from public, anon;
revoke all on function public.yt_my() from public, anon;
revoke all on function public.yt_reply(text, text) from public, anon;
revoke all on function public.yt_announce(text) from public, anon;
revoke all on function public.yt_state() from public, anon;
revoke all on function public.yt_execute(text) from public, anon;
revoke all on function public.yt_undo() from public, anon;
grant execute on function public.yt_my() to authenticated;
grant execute on function public.yt_reply(text, text) to authenticated;
grant execute on function public.yt_announce(text) to authenticated;
grant execute on function public.yt_state() to authenticated;
grant execute on function public.yt_execute(text) to authenticated;
grant execute on function public.yt_undo() to authenticated;

commit;
