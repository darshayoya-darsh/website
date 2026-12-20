-- الملف العلمي v2: الطالب يختار هل بريده يظهر في الـCV ولا لأ (افتراضي: مخفي).
begin;

alter table public.portfolio_profile add column if not exists show_email boolean not null default false;
comment on column public.portfolio_profile.show_email is 'هل يظهر بريد الطالب في الـCV؟ افتراضيًا مخفي لحد ما الطالب يفعّله بنفسه.';

/* حفظ النبذة + اختيار إظهار البريد (نفس الدالة القديمة + بارامتر جديد بقيمة افتراضية) */
drop function if exists public.pf_profile_save(text, text, text[], text[], text);
create or replace function public.pf_profile_save(
  p_headline text, p_summary text, p_skills text[], p_interests text[], p_goal text, p_show_email boolean default false)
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
  insert into public.portfolio_profile as pp (user_id, headline, summary, skills, interests, goal, show_email, updated_at)
  values (u, h, s, sk, it, g, coalesce(p_show_email, false), now())
  on conflict (user_id) do update
    set headline = excluded.headline, summary = excluded.summary, skills = excluded.skills,
        interests = excluded.interests, goal = excluded.goal, show_email = excluded.show_email, updated_at = now();
  return jsonb_build_object('ok', true, 'skills', to_jsonb(sk), 'interests', to_jsonb(it), 'show_email', coalesce(p_show_email, false));
end $$;

/* قراءة الملف: نضيف show_email جوه بيانات الطالب */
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
      'goal', pr.goal, 'show_email', coalesce(pr.show_email, false), 'updated_at', pr.updated_at
    ),
    'items', items
  );
end $$;

grant execute on function public.pf_profile_save(text, text, text[], text[], text, boolean) to authenticated;
grant execute on function public.pf_load() to authenticated;

commit;
