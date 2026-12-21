-- الملف العلمي للطالب (Portfolio) + بيانات التوصيات الشخصية.
-- كل حاجة خاصة بصاحبها: مفيش أي قراءة لملف طالب تاني، وكل الوصول من الدوال
-- (security definer) اللي بتفحص auth.uid() — الجداول RLS مفعّل عليها بدون policies.
-- مفيش أي تغيير على الصلاحيات أو الأدوار: الطالب بيعدّل بياناته هو بس.
begin;

create table if not exists public.portfolio_items (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,
  title       text not null,
  org         text,
  role        text,
  start_date  date,
  end_date    date,
  description text,
  link        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint portfolio_items_kind_check check (kind in ('course','certificate','project','research','volunteer','award','skill','work')),
  constraint portfolio_items_title_check check (char_length(title) between 2 and 200),
  constraint portfolio_items_org_check check (org is null or char_length(org) <= 200),
  constraint portfolio_items_role_check check (role is null or char_length(role) <= 120),
  constraint portfolio_items_desc_check check (description is null or char_length(description) <= 2000),
  constraint portfolio_items_link_check check (link is null or (char_length(link) <= 400 and link ~* '^https?://[^\s]+$')),
  constraint portfolio_items_dates_check check (end_date is null or start_date is null or end_date >= start_date)
);
comment on table public.portfolio_items is 'عناصر الملف العلمي اللي بيدخلها الطالب بنفسه. مفيش بيانات مولّدة أو مزوّدة من المنصة.';

create index if not exists portfolio_items_owner_idx on public.portfolio_items (user_id, start_date desc nulls last, id desc);

create table if not exists public.portfolio_profile (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  headline   text,
  summary    text,
  skills     text[] not null default '{}',
  interests  text[] not null default '{}',
  goal       text,
  updated_at timestamptz not null default now(),
  constraint portfolio_profile_headline_check check (headline is null or char_length(headline) <= 160),
  constraint portfolio_profile_summary_check check (summary is null or char_length(summary) <= 1200),
  constraint portfolio_profile_goal_check check (goal is null or char_length(goal) <= 300),
  constraint portfolio_profile_skills_check check (coalesce(array_length(skills, 1), 0) <= 40),
  constraint portfolio_profile_interests_check check (coalesce(array_length(interests, 1), 0) <= 20)
);
comment on table public.portfolio_profile is 'وصف الطالب لنفسه (نبذة + مهارات + اهتمامات + هدف) — أساس الـCV والتوصيات. كلها من إدخال الطالب.';

alter table public.portfolio_items    enable row level security;
alter table public.portfolio_profile  enable row level security;
/* مفيش policies: كل الوصول من الدوال (security definer) بس. */

/* ---------- تنظيف قائمة نصية (مهارات/اهتمامات): تقليم، حذف التكرار والفاضي ---------- */
create or replace function public.pf_clean_list(p_in text[], p_max int, p_len int)
returns text[] language sql immutable set search_path to 'public' as $$
  select coalesce(array_agg(distinct x order by x), '{}')
  from (
    select btrim(v) as x
    from unnest(coalesce(p_in, '{}'::text[])) as v
    where char_length(btrim(coalesce(v, ''))) between 1 and p_len
    limit p_max
  ) s;
$$;

/* ---------- قراءة الملف كامل (صاحبه بس) ---------- */
create or replace function public.pf_load()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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
      'goal', pr.goal, 'updated_at', pr.updated_at
    ),
    'items', items
  );
end $$;

/* ---------- حفظ نبذة الطالب ومهاراته واهتماماته وهدفه ---------- */
create or replace function public.pf_profile_save(p_headline text, p_summary text, p_skills text[], p_interests text[], p_goal text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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
  insert into public.portfolio_profile as pp (user_id, headline, summary, skills, interests, goal, updated_at)
  values (u, h, s, sk, it, g, now())
  on conflict (user_id) do update
    set headline = excluded.headline, summary = excluded.summary, skills = excluded.skills,
        interests = excluded.interests, goal = excluded.goal, updated_at = now();
  return jsonb_build_object('ok', true, 'skills', to_jsonb(sk), 'interests', to_jsonb(it));
end $$;

/* ---------- إضافة أو تعديل عنصر ---------- */
create or replace function public.pf_item_save(
  p_id bigint, p_kind text, p_title text, p_org text, p_role text,
  p_start date, p_end date, p_desc text, p_link text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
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
end $$;

/* ---------- حذف عنصر ---------- */
create or replace function public.pf_item_delete(p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  delete from public.portfolio_items where id = p_id and user_id = u;
  if not found then raise exception 'العنصر مش موجود أو مش بتاعك.' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.pf_load() to authenticated;
grant execute on function public.pf_profile_save(text, text, text[], text[], text) to authenticated;
grant execute on function public.pf_item_save(bigint, text, text, text, text, date, date, text, text) to authenticated;
grant execute on function public.pf_item_delete(bigint) to authenticated;

commit;
