-- In-platform inbox for the Contact and Report forms (replaces the email route).
-- Students insert only their own rows; only the super admin can read, update or delete.
-- No existing table, role or policy is touched.
begin;

create table if not exists public.inbox_messages (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('contact','report','suggestion')),
  name text not null check (char_length(name) between 1 and 120),
  email text check (email is null or (char_length(email) <= 160)),
  phone text check (phone is null or (char_length(phone) <= 40)),
  subject text check (subject is null or (char_length(subject) <= 200)),
  body text not null check (char_length(body) between 1 and 5000),
  page text check (page is null or (char_length(page) <= 500)),
  user_id uuid references auth.users(id) on delete set null,
  read_at timestamptz
);
create index if not exists inbox_messages_created_idx on public.inbox_messages (created_at desc);

alter table public.inbox_messages enable row level security;
revoke all on public.inbox_messages from anon, authenticated, public;
revoke all on sequence public.inbox_messages_id_seq from anon, authenticated, public;

-- authenticated users insert only rows that carry their own id
drop policy if exists inbox_insert_own on public.inbox_messages;
create policy inbox_insert_own on public.inbox_messages for insert to authenticated
  with check (user_id = auth.uid());
grant insert (kind, name, email, phone, subject, body, page, user_id) on public.inbox_messages to authenticated;
grant usage on sequence public.inbox_messages_id_seq to authenticated;

-- super admin only: read, mark read, delete
drop policy if exists inbox_super_select on public.inbox_messages;
create policy inbox_super_select on public.inbox_messages for select to authenticated using (public.is_super());
drop policy if exists inbox_super_update on public.inbox_messages;
create policy inbox_super_update on public.inbox_messages for update to authenticated using (public.is_super()) with check (public.is_super());
drop policy if exists inbox_super_delete on public.inbox_messages;
create policy inbox_super_delete on public.inbox_messages for delete to authenticated using (public.is_super());
grant select, delete on public.inbox_messages to authenticated;
grant update (read_at) on public.inbox_messages to authenticated;

commit;
