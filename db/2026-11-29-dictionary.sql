-- Scientific dictionary: student term suggestions, reviewed before they appear.
begin;

create table if not exists public.term_suggestions (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject     text not null check (subject in ('physics','chemistry')),
  area        text not null check (char_length(area) between 1 and 60),
  en          text not null check (char_length(btrim(en)) between 2 and 80),
  ar          text not null check (char_length(btrim(ar)) between 2 and 80),
  def         text not null check (char_length(btrim(def)) between 10 and 600),
  status      text not null default 'pending' check (status in ('pending','accepted','rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists term_suggestions_status_idx on public.term_suggestions(status);
alter table public.term_suggestions enable row level security;

-- Reviewers: the super admin and faculty admins (full rights, faculty scope).
create or replace function public.can_review_terms() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.is_super() or exists (
    select 1 from public.admin_grants g
    where g.email = public.my_email() and g.scope = 'faculty' and g.perms = 'full')
$$;
grant execute on function public.can_review_terms() to authenticated;
revoke execute on function public.can_review_terms() from anon, public;

-- At most 10 pending suggestions per student.
create or replace function public.term_suggestions_limit() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if (select count(*) from public.term_suggestions where user_id = new.user_id and status = 'pending') >= 10 then
    raise exception 'وصلت للحد الأقصى من الاقتراحات المعلقة (10)';
  end if;
  new.status := 'pending'; new.reviewed_by := null; new.reviewed_at := null;
  return new;
end $$;
drop trigger if exists term_suggestions_limit_t on public.term_suggestions;
create trigger term_suggestions_limit_t before insert on public.term_suggestions
  for each row execute function public.term_suggestions_limit();

drop policy if exists ts_insert_own on public.term_suggestions;
drop policy if exists ts_read on public.term_suggestions;
drop policy if exists ts_review_update on public.term_suggestions;
drop policy if exists ts_review_delete on public.term_suggestions;
create policy ts_insert_own on public.term_suggestions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ts_read_accepted on public.term_suggestions;
create policy ts_read_accepted on public.term_suggestions for select to anon, authenticated using (status = 'accepted');
create policy ts_read on public.term_suggestions for select to authenticated using (user_id = auth.uid() or public.can_review_terms());
create policy ts_review_update on public.term_suggestions for update to authenticated using (public.can_review_terms()) with check (public.can_review_terms());
create policy ts_review_delete on public.term_suggestions for delete to authenticated using (public.can_review_terms());

grant select on public.term_suggestions to anon, authenticated;
grant insert, update, delete on public.term_suggestions to authenticated;
commit;
