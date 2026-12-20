create table if not exists public.calc_saves (
    id bigserial primary key,
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    kind text not null check (kind in ('gpa', 'target')),
    summary text not null,
    detail jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);
create index if not exists calc_saves_user_idx on public.calc_saves (user_id, created_at desc);
alter table public.calc_saves enable row level security;
drop policy if exists calc_saves_own_select on public.calc_saves;
create policy calc_saves_own_select on public.calc_saves for select to authenticated using (user_id = auth.uid());
drop policy if exists calc_saves_own_insert on public.calc_saves;
create policy calc_saves_own_insert on public.calc_saves for insert to authenticated with check (user_id = auth.uid());
drop policy if exists calc_saves_own_delete on public.calc_saves;
create policy calc_saves_own_delete on public.calc_saves for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.calc_saves to authenticated;
grant usage, select on sequence public.calc_saves_id_seq to authenticated;
