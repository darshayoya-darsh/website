-- متابعة تقدم الطالب في مقررات الخريطة (علّم المادة اللي خلصتها).
-- المفتاح: سنة|فصل|كود المادة (أو اسمها لو مفيش كود) — زي ما هو في اللائحة المعروضة.
-- كل حاجة خاصة بالطالب: RLS مفعّل بدون policies، والوصول من دوال security definer بس.
begin;

create table if not exists public.course_progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  course_key text not null,
  done_at    timestamptz not null default now(),
  primary key (user_id, course_key),
  constraint course_progress_key_check check (char_length(course_key) between 3 and 200)
);
comment on table public.course_progress is 'المقررات اللي الطالب علّم إنه خلصها. الطالب هو اللي بيعلّم بنفسه، والمنصة مش بتتحقق من الدرجات.';

alter table public.course_progress enable row level security;
/* مفيش policies: كل الوصول من الدوال (security definer) بس. */

/* ---------- قراءة المقررات المعلّمة ---------- */
create or replace function public.cp_list()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); keys jsonb;
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(course_key order by course_key), '[]'::jsonb) into keys
    from public.course_progress where user_id = u;
  return jsonb_build_object('keys', keys, 'count', jsonb_array_length(keys));
end $$;

/* ---------- تعليم/إلغاء تعليم مقرر ---------- */
create or replace function public.cp_toggle(p_key text, p_done boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); k text := btrim(coalesce(p_key, ''));
begin
  if u is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if char_length(k) < 3 or char_length(k) > 200 then raise exception 'مفتاح المقرر غير صحيح.' using errcode = '22023'; end if;
  if coalesce(p_done, false) then
    insert into public.course_progress (user_id, course_key) values (u, k)
    on conflict (user_id, course_key) do nothing;
  else
    delete from public.course_progress where user_id = u and course_key = k;
  end if;
  return jsonb_build_object('ok', true, 'key', k, 'done', coalesce(p_done, false));
end $$;

grant execute on function public.cp_list() to authenticated;
grant execute on function public.cp_toggle(text, boolean) to authenticated;

commit;
