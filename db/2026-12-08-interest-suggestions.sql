-- 2026-12-08 · بند 8 (تكملة): اقتراحات الطلاب لاهتمامات جديدة، بتراجع من المشرف قبل ما تتحول لقايمة معتمدة.
BEGIN;
create table if not exists public.interest_suggestions (
  id bigserial primary key,
  ts timestamptz not null default now(),
  user_id uuid,
  text text not null,
  status text not null default 'new'
);
create index if not exists interest_suggestions_ts_idx on public.interest_suggestions (ts desc);
alter table public.interest_suggestions enable row level security;
revoke all on public.interest_suggestions from anon, authenticated;

create or replace function public.interest_suggest(p_text text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v text := btrim(coalesce(p_text,''));
begin
  if auth.uid() is null then raise exception 'لازم تسجيل الدخول.' using errcode = '42501'; end if;
  if length(v) < 2 or length(v) > 60 then raise exception 'الاقتراح لازم يكون من 2 لـ60 حرف.'; end if;
  if (select count(*) from public.interest_suggestions where user_id = auth.uid() and ts > now() - interval '1 day') >= 5 then
    raise exception 'وصلت لحد الاقتراحات اليومي.';
  end if;
  insert into public.interest_suggestions(user_id, text) values (auth.uid(), v);
end $$;
revoke execute on function public.interest_suggest(text) from public, anon;
grant execute on function public.interest_suggest(text) to authenticated, service_role;

create or replace function public.interest_suggestions_list(p_limit integer default 200)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.yt_is_super() then raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'ts', s.ts, 'text', s.text, 'status', s.status) order by s.ts desc)
    from (select * from public.interest_suggestions order by ts desc limit greatest(1, least(coalesce(p_limit,200),500))) s), '[]'::jsonb);
end $$;
revoke execute on function public.interest_suggestions_list(integer) from public, anon;
grant execute on function public.interest_suggestions_list(integer) to authenticated, service_role;
COMMIT;
