-- Cohort timetables (entered by cohort/dept/faculty admins under the existing can_manage rules)
-- and each student's saved cohort choice. No seed data on purpose.
create table if not exists public.schedules (
  id           bigint generated always as identity primary key,
  faculty      text not null,
  category     text not null default 'basic' check (category in ('basic','special')),
  department   text not null,
  year         smallint not null check (year between 1 and 4),
  track        text check (track is null or char_length(track) <= 60),
  day          smallint not null check (day between 1 and 7),   -- ISO: 1=Mon ... 7=Sun
  start_time   time not null,
  end_time     time not null,
  course       text not null check (char_length(course) between 1 and 120),
  kind         text not null default 'lecture' check (kind in ('lecture','section','lab')),
  room         text check (room is null or char_length(room) <= 60),
  instructor   text check (instructor is null or char_length(instructor) <= 80),
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  check (end_time > start_time)
);
create index if not exists schedules_cohort_idx on public.schedules (faculty, category, department, year);
alter table public.schedules enable row level security;
drop policy if exists schedules_read on public.schedules;
drop policy if exists schedules_insert on public.schedules;
drop policy if exists schedules_update on public.schedules;
drop policy if exists schedules_delete on public.schedules;
create policy schedules_read   on public.schedules for select using (true);
create policy schedules_insert on public.schedules for insert with check (public.can_manage_cat(faculty, category, department, year));
create policy schedules_update on public.schedules for update using (public.can_manage_cat(faculty, category, department, year)) with check (public.can_manage_cat(faculty, category, department, year));
create policy schedules_delete on public.schedules for delete using (public.can_manage_full_cat(faculty, category, department, year));
revoke all on public.schedules from anon, authenticated;
grant select on public.schedules to anon, authenticated;
grant insert, update, delete on public.schedules to authenticated;

create table if not exists public.my_schedule (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  faculty    text not null,
  category   text not null default 'basic' check (category in ('basic','special')),
  department text not null,
  year       smallint not null check (year between 1 and 4),
  track      text check (track is null or char_length(track) <= 60),
  updated_at timestamptz not null default now()
);
alter table public.my_schedule enable row level security;
drop policy if exists my_schedule_own on public.my_schedule;
create policy my_schedule_own on public.my_schedule for all using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.my_schedule from anon, authenticated;
grant select, insert, update, delete on public.my_schedule to authenticated;
