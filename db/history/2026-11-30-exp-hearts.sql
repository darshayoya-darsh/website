-- Heart reactions on published experiences. One heart per user per experience.
-- Nobody touches the table directly: counts and toggling go through two functions, so counts cannot be faked.
begin;
create table if not exists public.experience_hearts (
  exp_id bigint not null references public.experiences(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (exp_id, user_id)
);
create index if not exists exp_hearts_user_idx on public.experience_hearts (user_id);
alter table public.experience_hearts enable row level security;
revoke all on public.experience_hearts from anon, authenticated, public;

create or replace function public.exp_heart_counts() returns table(exp_id bigint, n int, mine boolean)
language sql stable security definer set search_path to 'public' as $$
  select e.id, count(h.user_id)::int, coalesce(bool_or(h.user_id = auth.uid()), false)
  from public.experiences e left join public.experience_hearts h on h.exp_id = e.id
  where e.status = 'published'
  group by e.id
$$;

create or replace function public.exp_heart_toggle(p_id bigint) returns table(n int, mine boolean)
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); had boolean;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تتفاعل.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || ':' || p_id::text, 0));
  if not exists (select 1 from public.experiences where id = p_id and status = 'published') then
    raise exception 'التجربة غير متاحة.' using errcode = '22023';
  end if;
  delete from public.experience_hearts where exp_id = p_id and user_id = u returning true into had;
  if had is null then insert into public.experience_hearts(exp_id, user_id) values (p_id, u) on conflict do nothing; end if;
  return query select (select count(*)::int from public.experience_hearts where exp_id = p_id), (had is null);
end $$;

revoke all on function public.exp_heart_counts() from public;
revoke all on function public.exp_heart_toggle(bigint) from public, anon;
grant execute on function public.exp_heart_counts() to anon, authenticated;
grant execute on function public.exp_heart_toggle(bigint) to authenticated;
commit;
