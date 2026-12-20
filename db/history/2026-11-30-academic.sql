-- Academic courses/divisions: public read; every write is super admin only (is_super()).
-- One row per course, per (faculty, dept, year, track, term). Seeded from the final output of bylawTracksFor (see academic/rows.json), so derived divisions become explicit rows.
begin;
create table if not exists public.academic_courses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  faculty text not null check (faculty in ('boys-cairo','girls-cairo','boys-assiut','girls-assiut')),
  dept text not null check (dept ~ '^[a-z][a-z-]{1,40}$'),
  year int not null check (year between 1 and 4),
  track text not null check (char_length(track) between 1 and 120),
  track_pos int not null default 0 check (track_pos between 0 and 99),
  term int not null check (term in (1,2)),
  pos int not null default 0 check (pos between 0 and 199),
  code text not null default '' check (char_length(code) <= 30),
  name text not null check (char_length(name) between 1 and 200),
  unique (faculty, dept, year, track, term, pos)
);
create index if not exists acad_lookup_idx on public.academic_courses (faculty, dept, year, track_pos, term, pos);
alter table public.academic_courses enable row level security;

create or replace function public.acad_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists acad_touch_t on public.academic_courses;
create trigger acad_touch_t before update on public.academic_courses for each row execute function public.acad_touch();

create or replace function public.acad_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'academic.' || lower(tg_op), 'course ' || (r->>'id'),
          jsonb_build_object('faculty', r->'faculty', 'dept', r->'dept', 'year', r->'year', 'track', r->'track', 'code', r->'code'));
  return coalesce(new, old);
end $$;
revoke all on function public.acad_audit_trg() from anon, authenticated, public;
drop trigger if exists audit_academic on public.academic_courses;
create trigger audit_academic after insert or update or delete on public.academic_courses for each row execute function public.acad_audit_trg();

drop policy if exists acad_read on public.academic_courses;
drop policy if exists acad_ins_super on public.academic_courses;
drop policy if exists acad_upd_super on public.academic_courses;
drop policy if exists acad_del_super on public.academic_courses;
create policy acad_read on public.academic_courses for select to anon, authenticated using (true);
create policy acad_ins_super on public.academic_courses for insert to authenticated with check (public.is_super());
create policy acad_upd_super on public.academic_courses for update to authenticated using (public.is_super()) with check (public.is_super());
create policy acad_del_super on public.academic_courses for delete to authenticated using (public.is_super());

revoke all on public.academic_courses from anon, authenticated, public;
grant select on public.academic_courses to anon, authenticated;
grant insert (faculty, dept, year, track, track_pos, term, pos, code, name) on public.academic_courses to authenticated;
grant update (faculty, dept, year, track, track_pos, term, pos, code, name) on public.academic_courses to authenticated;
grant delete on public.academic_courses to authenticated;
commit;
