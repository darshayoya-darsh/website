-- صندوق المقترحات: phase 1 (submit + storage + reference tracking + super-admin management).
-- Registered students with completed study data only. Images attach via the worker (B2).
-- Nobody touches the tables directly: submissions go through sugg_submit, public tracking
-- through sugg_track, and management through super-only RLS.
begin;

create table if not exists public.suggestions (
  id bigserial primary key,
  ref text not null unique,
  title text not null check (char_length(title) between 4 and 120),
  category text not null check (category in ('suggestion','complaint','technical','inquiry','praise')),
  target_section text not null check (char_length(target_section) between 2 and 80),
  description text not null check (char_length(description) between 20 and 4000),
  attachment_key text check (attachment_key is null or attachment_key ~ '^sugg/[0-9a-f-]{36}/[a-z0-9-]+\.(jpg|jpeg|png|webp)$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_name text not null check (char_length(contact_name) between 2 and 80),
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 120),
  status text not null default 'received' check (status in ('received','reviewing','working','done','closed')),
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 2000),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists suggestions_user_idx on public.suggestions (user_id, created_at desc);
create index if not exists suggestions_status_idx on public.suggestions (status, created_at desc) where not archived;

create table if not exists public.suggestion_status_history (
  id bigserial primary key,
  suggestion_id bigint not null references public.suggestions(id) on delete cascade,
  status text not null check (status in ('received','reviewing','working','done','closed')),
  changed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists sugg_hist_sugg_idx on public.suggestion_status_history (suggestion_id, created_at);

alter table public.suggestions enable row level security;
alter table public.suggestion_status_history enable row level security;
revoke all on public.suggestions from anon, authenticated, public;
revoke all on public.suggestion_status_history from anon, authenticated, public;

-- updated_at maintenance
create or replace function public.suggestions_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists suggestions_touch_t on public.suggestions;
create trigger suggestions_touch_t before update on public.suggestions for each row execute function public.suggestions_touch();

-- status changes append to the history automatically
create or replace function public.suggestions_status_log() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.status is distinct from old.status then
    insert into public.suggestion_status_history (suggestion_id, status, changed_by) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;
drop trigger if exists suggestions_status_log_t on public.suggestions;
create trigger suggestions_status_log_t after update on public.suggestions for each row execute function public.suggestions_status_log();

-- Submission: registered students with completed study data, max 5 per account per day.
create or replace function public.sugg_submit(p_title text, p_category text, p_target_section text, p_description text, p_attachment_key text, p_contact_name text, p_contact_email text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r text; i int;
begin
  if u is null then raise exception 'سجّل دخولك الأول عشان تبعت مقترحك.' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = u and faculty is not null and department is not null and year is not null) then
    raise exception 'كمّل بياناتك الدراسية من صفحة حسابك الأول عشان تقدر تبعت مقترح.' using errcode = '42501';
  end if;
  if (select count(*) from public.suggestions where user_id = u and created_at > now() - interval '1 day') >= 5 then
    raise exception 'وصلت للحد اليومي (5 رسائل). جرّب بكرة.' using errcode = '42501';
  end if;
  for i in 1..10 loop
    r := 'AZS-' || upper(substr(md5(random()::text || clock_timestamp()::text || u::text), 1, 6));
    begin
      insert into public.suggestions (ref, title, category, target_section, description, attachment_key, user_id, contact_name, contact_email)
      values (r, btrim(p_title), p_category, btrim(p_target_section), btrim(p_description), p_attachment_key, u, btrim(p_contact_name), lower(btrim(p_contact_email)));
      insert into public.suggestion_status_history (suggestion_id, status, changed_by)
        select id, 'received', u from public.suggestions where ref = r;
      return r;
    exception when unique_violation then continue;
    end;
  end loop;
  raise exception 'حدث خطأ. أعد المحاولة.' using errcode = 'XX000';
end $$;

-- Public tracking by reference number: status and history only, never personal data.
-- A wrong or archived reference gets the same answer, so numbers cannot be probed.
create or replace function public.sugg_track(p_ref text)
returns table(title text, category text, status text, created_at timestamptz, history jsonb)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  return query
    select s.title, s.category, s.status, s.created_at,
      (select jsonb_agg(jsonb_build_object('status', h.status, 'at', h.created_at) order by h.created_at)
       from public.suggestion_status_history h where h.suggestion_id = s.id)
    from public.suggestions s where s.ref = upper(btrim(p_ref)) and not s.archived;
  if not found then raise exception 'الرقم المرجعي غير موجود.' using errcode = '22023'; end if;
end $$;

revoke all on function public.sugg_submit(text,text,text,text,text,text,text) from public, anon;
revoke all on function public.sugg_track(text) from public;
grant execute on function public.sugg_submit(text,text,text,text,text,text,text) to authenticated;
grant execute on function public.sugg_track(text) to anon, authenticated;

-- Super admin manages directly (list, read, status update, notes, archive, delete).
drop policy if exists sugg_super_all on public.suggestions;
create policy sugg_super_all on public.suggestions for all to authenticated
  using (public.is_super()) with check (public.is_super());
drop policy if exists sugg_hist_super_all on public.suggestion_status_history;
create policy sugg_hist_super_all on public.suggestion_status_history for all to authenticated
  using (public.is_super()) with check (public.is_super());
grant select, update (status, admin_notes, archived), delete on public.suggestions to authenticated;
grant select on public.suggestion_status_history to authenticated;

commit;
