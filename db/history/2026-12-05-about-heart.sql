-- قلب واحد لكل مستخدم على بطاقة المؤسس في صفحة About.
-- نفس فكرة قلوب التجارب: مفيش وصول مباشر للجدول، العدّ والتبديل عن طريق دالتين.
begin;
create table if not exists public.about_hearts (
  user_id uuid not null primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.about_hearts enable row level security;
revoke all on public.about_hearts from anon, authenticated, public;

create or replace function public.about_heart_counts() returns table(n int, mine boolean)
language sql stable security definer set search_path to 'public' as $$
  select (select count(*)::int from public.about_hearts),
         coalesce(exists(select 1 from public.about_hearts where user_id = auth.uid()), false)
$$;

create or replace function public.about_heart_toggle() returns table(n int, mine boolean)
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); had boolean;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تتفاعل.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('about:' || u::text, 0));
  delete from public.about_hearts where user_id = u returning true into had;
  if had is null then insert into public.about_hearts(user_id) values (u) on conflict do nothing; end if;
  return query select (select count(*)::int from public.about_hearts), (had is null);
end $$;

revoke all on function public.about_heart_counts() from public;
revoke all on function public.about_heart_toggle() from public, anon;
grant execute on function public.about_heart_counts() to anon, authenticated;
grant execute on function public.about_heart_toggle() to authenticated;
commit;
