-- Opportunities: public read of published rows; every write is super admin only (is_super()). Status (open / closing soon / closed / upcoming) is computed in the app from opens_at / closes_at.
begin;
create table if not exists public.opportunities (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  section text not null check (section in ('scholarships_training','jobs','conferences_competitions','career')),
  title text not null check (char_length(title) between 4 and 200),
  org text not null check (char_length(org) between 2 and 160),
  kind text check (kind is null or char_length(kind) <= 60),
  description text not null check (char_length(description) between 10 and 4000),
  specialties text[] not null default '{}' check (coalesce(array_length(specialties,1),0) <= 20),
  audience text check (audience is null or char_length(audience) <= 200),
  conditions text check (conditions is null or char_length(conditions) <= 2000),
  opens_at date,
  closes_at date,
  apply_url text check (apply_url is null or apply_url ~ '^https://[^\s]{4,250}$'),
  source_url text not null check (source_url ~ '^https://[^\s]{4,250}$'),
  last_verified date not null default current_date,
  status text not null default 'published' check (status in ('published','hidden')),
  check (opens_at is null or closes_at is null or closes_at >= opens_at)
);
create index if not exists opp_status_section_close_idx on public.opportunities (status, section, closes_at);
alter table public.opportunities enable row level security;

create or replace function public.opp_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists opp_touch_t on public.opportunities;
create trigger opp_touch_t before update on public.opportunities for each row execute function public.opp_touch();

create or replace function public.opp_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'opportunities.' || lower(tg_op), 'opportunity ' || (r->>'id'),
          jsonb_build_object('title', r->'title', 'status', r->'status'));
  return coalesce(new, old);
end $$;
revoke all on function public.opp_audit_trg() from anon, authenticated, public;
drop trigger if exists audit_opportunities on public.opportunities;
create trigger audit_opportunities after insert or update or delete on public.opportunities for each row execute function public.opp_audit_trg();

drop policy if exists opp_read_pub on public.opportunities;
drop policy if exists opp_read_super on public.opportunities;
drop policy if exists opp_ins_super on public.opportunities;
drop policy if exists opp_upd_super on public.opportunities;
drop policy if exists opp_del_super on public.opportunities;
create policy opp_read_pub on public.opportunities for select to anon, authenticated using (status = 'published');
create policy opp_read_super on public.opportunities for select to authenticated using (public.is_super());
create policy opp_ins_super on public.opportunities for insert to authenticated with check (public.is_super());
create policy opp_upd_super on public.opportunities for update to authenticated using (public.is_super()) with check (public.is_super());
create policy opp_del_super on public.opportunities for delete to authenticated using (public.is_super());

revoke all on public.opportunities from anon, authenticated, public;
grant select (id, created_at, updated_at, section, title, org, kind, description, specialties, audience, conditions, opens_at, closes_at, apply_url, source_url, last_verified, status) on public.opportunities to anon, authenticated;
grant insert (section, title, org, kind, description, specialties, audience, conditions, opens_at, closes_at, apply_url, source_url, last_verified, status) on public.opportunities to authenticated;
grant update (section, title, org, kind, description, specialties, audience, conditions, opens_at, closes_at, apply_url, source_url, last_verified, status) on public.opportunities to authenticated;
grant delete on public.opportunities to authenticated;
grant usage, select on sequence public.opportunities_id_seq to authenticated;
commit;
