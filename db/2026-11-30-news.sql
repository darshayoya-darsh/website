-- News managed from the admin panel. Public read of live items; every write is super admin only (is_super(): aal2 + fresh TOTP).
begin;
create table if not exists public.news (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  news_date date not null default current_date,
  chip text not null check (char_length(chip) between 2 and 40),
  title text not null check (char_length(title) between 4 and 200),
  body text not null check (char_length(body) between 10 and 4000),
  points text[] not null default '{}' check (coalesce(array_length(points, 1), 0) <= 12),
  image_key text check (image_key is null or image_key ~ '^news/[A-Za-z0-9._-]{1,120}$'),
  image_alt text check (image_alt is null or char_length(image_alt) <= 300),
  source_label text check (source_label is null or char_length(source_label) <= 120),
  source_href text check (source_href is null or source_href ~ '^https://[^\s]{4,300}$'),
  status text not null default 'live' check (status in ('live','hidden'))
);
create index if not exists news_status_date_idx on public.news (status, news_date desc, id desc);
alter table public.news enable row level security;

create or replace function public.news_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists news_touch_t on public.news;
create trigger news_touch_t before update on public.news for each row execute function public.news_touch();

create or replace function public.news_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'news.' || lower(tg_op), 'news ' || (r->>'id'),
          jsonb_build_object('title', r->'title', 'status', r->'status'));
  return coalesce(new, old);
end $$;
revoke all on function public.news_audit_trg() from anon, authenticated, public;
drop trigger if exists audit_news on public.news;
create trigger audit_news after insert or update or delete on public.news for each row execute function public.news_audit_trg();

drop policy if exists news_read_pub on public.news;
drop policy if exists news_read_super on public.news;
drop policy if exists news_ins_super on public.news;
drop policy if exists news_upd_super on public.news;
drop policy if exists news_del_super on public.news;
create policy news_read_pub on public.news for select to anon, authenticated using (status = 'live');
create policy news_read_super on public.news for select to authenticated using (public.is_super());
create policy news_ins_super on public.news for insert to authenticated with check (public.is_super());
create policy news_upd_super on public.news for update to authenticated using (public.is_super()) with check (public.is_super());
create policy news_del_super on public.news for delete to authenticated using (public.is_super());

revoke all on public.news from anon, authenticated, public;
grant select (id, created_at, updated_at, news_date, chip, title, body, points, image_key, image_alt, source_label, source_href, status) on public.news to anon, authenticated;
grant insert (news_date, chip, title, body, points, image_key, image_alt, source_label, source_href, status) on public.news to authenticated;
grant update (news_date, chip, title, body, points, image_key, image_alt, source_label, source_href, status) on public.news to authenticated;
grant delete on public.news to authenticated;
grant usage, select on sequence public.news_id_seq to authenticated;
commit;
