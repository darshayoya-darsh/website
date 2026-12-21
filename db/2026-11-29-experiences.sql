-- "تجارب وخبرات": voluntary experience posts. Published only after super admin approval.
create table if not exists public.experiences (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  field text not null check (char_length(field) between 2 and 60),
  place text not null check (char_length(place) between 2 and 80),
  body text not null check (char_length(body) between 40 and 4000),
  author_name text check (author_name is null or char_length(author_name) <= 60),
  author_kind text not null default 'student' check (author_kind in ('student','graduate')),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  reviewed_at timestamptz
);
create index if not exists experiences_status_created_idx on public.experiences (status, created_at desc);
alter table public.experiences enable row level security;

create or replace function public.experiences_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_super() then
      new.status := 'pending';
      new.reviewed_at := null;
      new.user_id := auth.uid();
      if (select count(*) from public.experiences where user_id = auth.uid() and status = 'pending') >= 5 then
        raise exception 'عندك 5 تجارب بانتظار المراجعة. استنى لما تتراجع.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists experiences_guard_t on public.experiences;
create trigger experiences_guard_t before insert on public.experiences for each row execute function public.experiences_guard();

drop policy if exists exp_read_pub on public.experiences;
drop policy if exists exp_read_own on public.experiences;
drop policy if exists exp_insert on public.experiences;
drop policy if exists exp_super_upd on public.experiences;
drop policy if exists exp_super_del on public.experiences;
create policy exp_read_pub on public.experiences for select to anon, authenticated using (status = 'published');
create policy exp_read_own on public.experiences for select to authenticated using (user_id = auth.uid() or public.is_super());
create policy exp_insert on public.experiences for insert to authenticated with check (user_id = auth.uid());
create policy exp_super_upd on public.experiences for update to authenticated using (public.is_super()) with check (public.is_super());
create policy exp_super_del on public.experiences for delete to authenticated using (public.is_super());
revoke all on public.experiences from anon, authenticated;
grant select (id, created_at, title, field, place, body, author_name, author_kind, status) on public.experiences to anon, authenticated;
grant insert (title, field, place, body, author_name, author_kind) on public.experiences to authenticated;
grant update (title, field, place, body, author_name, author_kind, status, reviewed_at) on public.experiences to authenticated;
grant delete on public.experiences to authenticated;
grant usage, select on sequence public.experiences_id_seq to authenticated;
