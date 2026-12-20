-- Scholarships: public read of published rows; every write is super admin only (is_super()).
-- Seeded from the former static list in src/scholarships.ts (see 2026-11-30-scholarships-seed.sql). Section blurbs, country notes and the checked date stay in code.
begin;
create table if not exists public.scholarships (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 200),
  ar text not null check (char_length(ar) between 2 and 200),
  country text not null check (char_length(country) between 1 and 100),
  cc text[] not null default '{}' check (coalesce(array_length(cc,1),0) <= 10),
  levels text[] not null default '{}' check (levels <@ array['master','phd','diploma','research']),
  fields text[] not null default '{}' check (fields <@ array['all','physics','math','chemistry','astromet','geology','zoology','botmicro']),
  coverage text[] not null default '{}' check (coalesce(array_length(coverage,1),0) <= 30),
  eligibility text[] not null default '{}' check (coalesce(array_length(eligibility,1),0) <= 30),
  conditions text[] not null default '{}' check (coalesce(array_length(conditions,1),0) <= 30),
  deadline text not null default '' check (char_length(deadline) <= 600),
  status_note text check (status_note is null or char_length(status_note) <= 300),
  url text not null check (url ~ '^https://[^\s]{4,250}$'),
  extra_label text check (extra_label is null or char_length(extra_label) <= 100),
  extra_url text check (extra_url is null or extra_url ~ '^https://[^\s]{4,250}$'),
  pub text not null default 'published' check (pub in ('published','hidden')),
  check ((extra_label is null) = (extra_url is null))
);
create index if not exists sch_pub_sort_idx on public.scholarships (pub, sort);
alter table public.scholarships enable row level security;

create or replace function public.sch_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists sch_touch_t on public.scholarships;
create trigger sch_touch_t before update on public.scholarships for each row execute function public.sch_touch();

create or replace function public.sch_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'scholarships.' || lower(tg_op), 'scholarship ' || (r->>'id'),
          jsonb_build_object('name', r->'name', 'pub', r->'pub'));
  return coalesce(new, old);
end $$;
revoke all on function public.sch_audit_trg() from anon, authenticated, public;
drop trigger if exists audit_scholarships on public.scholarships;
create trigger audit_scholarships after insert or update or delete on public.scholarships for each row execute function public.sch_audit_trg();

drop policy if exists sch_read_pub on public.scholarships;
drop policy if exists sch_read_super on public.scholarships;
drop policy if exists sch_ins_super on public.scholarships;
drop policy if exists sch_upd_super on public.scholarships;
drop policy if exists sch_del_super on public.scholarships;
create policy sch_read_pub on public.scholarships for select to anon, authenticated using (pub = 'published');
create policy sch_read_super on public.scholarships for select to authenticated using (public.is_super());
create policy sch_ins_super on public.scholarships for insert to authenticated with check (public.is_super());
create policy sch_upd_super on public.scholarships for update to authenticated using (public.is_super()) with check (public.is_super());
create policy sch_del_super on public.scholarships for delete to authenticated using (public.is_super());

revoke all on public.scholarships from anon, authenticated, public;
grant select (id, sort, created_at, updated_at, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, extra_label, extra_url, pub) on public.scholarships to anon, authenticated;
grant insert (id, sort, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, extra_label, extra_url, pub) on public.scholarships to authenticated;
grant update (sort, name, ar, country, cc, levels, fields, coverage, eligibility, conditions, deadline, status_note, url, extra_label, extra_url, pub) on public.scholarships to authenticated;
grant delete on public.scholarships to authenticated;
commit;
