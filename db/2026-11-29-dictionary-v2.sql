-- Dictionary v2: all departments, error reports, and a log of searches that found nothing.
begin;

alter table public.term_suggestions drop constraint if exists term_suggestions_subject_check;
alter table public.term_suggestions add constraint term_suggestions_subject_check
  check (subject in ('physics','chemistry','astromet','botany','micro','math','cs','geology','zoology'));

create table if not exists public.term_reports (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject    text not null check (char_length(subject) between 2 and 20),
  en         text not null check (char_length(btrim(en)) between 2 and 80),
  note       text not null check (char_length(btrim(note)) between 5 and 500),
  status     text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now()
);
alter table public.term_reports enable row level security;

create or replace function public.term_reports_limit() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if (select count(*) from public.term_reports where user_id = new.user_id and status = 'open') >= 20 then
    raise exception 'وصلت للحد الأقصى من البلاغات المفتوحة (20)';
  end if;
  new.status := 'open';
  return new;
end $$;
drop trigger if exists term_reports_limit_t on public.term_reports;
create trigger term_reports_limit_t before insert on public.term_reports for each row execute function public.term_reports_limit();

drop policy if exists tr_insert_own on public.term_reports;
drop policy if exists tr_read on public.term_reports;
drop policy if exists tr_update on public.term_reports;
drop policy if exists tr_delete on public.term_reports;
create policy tr_insert_own on public.term_reports for insert to authenticated with check (user_id = auth.uid());
create policy tr_read on public.term_reports for select to authenticated using (user_id = auth.uid() or public.can_review_terms());
create policy tr_update on public.term_reports for update to authenticated using (public.can_review_terms()) with check (public.can_review_terms());
create policy tr_delete on public.term_reports for delete to authenticated using (public.can_review_terms());
grant select, insert, update, delete on public.term_reports to authenticated;

create table if not exists public.term_misses (
  q       text primary key check (char_length(q) between 2 and 60),
  n       integer not null default 1,
  last_at timestamptz not null default now()
);
alter table public.term_misses enable row level security;
create policy tm_read on public.term_misses for select to authenticated using (public.can_review_terms());
create policy tm_delete on public.term_misses for delete to authenticated using (public.can_review_terms());
revoke all on public.term_misses from anon, authenticated;
grant select, delete on public.term_misses to authenticated;

-- Anyone may log a failed search; only the normalized text and a counter are stored.
create or replace function public.log_term_miss(p_q text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare k text := lower(btrim(regexp_replace(coalesce(p_q,''), '\s+', ' ', 'g')));
begin
  if char_length(k) < 2 or char_length(k) > 60 then return; end if;
  if k ~ '[@/\\<>]' then return; end if;
  if not exists (select 1 from public.term_misses where q = k) and (select count(*) from public.term_misses) >= 3000 then return; end if;
  insert into public.term_misses(q) values (k)
  on conflict (q) do update set n = public.term_misses.n + 1, last_at = now();
end $$;
grant execute on function public.log_term_miss(text) to anon, authenticated;

commit;
