-- Course resource categories (the buttons inside every course page): site-wide, super-admin managed.
-- Seeded with the current four so nothing changes until a super admin edits.
begin;
create table if not exists public.resource_categories (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{0,30}$'),
  ar text not null check (char_length(ar) between 1 and 60),
  icon text not null default 'books' check (icon ~ '^[a-z][a-z-]{0,30}$'),
  pos int not null default 0 check (pos between 0 and 99),
  created_at timestamptz not null default now()
);
insert into public.resource_categories (id, ar, icon, pos) values
  ('exam', 'امتحانات سابقة', 'target', 0),
  ('lecture', 'المحاضرات', 'cap', 1),
  ('slides', 'سلايدات الدكتور', 'books', 2),
  ('book', 'كتاب الكلية', 'landmark', 3)
on conflict (id) do nothing;
alter table public.resource_categories enable row level security;

create or replace function public.rescat_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; a uuid;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'rescat.' || lower(tg_op), 'category ' || (r->>'id'),
          jsonb_build_object('ar', r->'ar', 'icon', r->'icon', 'pos', r->'pos'));
  return coalesce(new, old);
end $$;
revoke all on function public.rescat_audit_trg() from anon, authenticated, public;
drop trigger if exists audit_rescat on public.resource_categories;
create trigger audit_rescat after insert or update or delete on public.resource_categories for each row execute function public.rescat_audit_trg();

drop policy if exists rescat_read on public.resource_categories;
drop policy if exists rescat_ins_super on public.resource_categories;
drop policy if exists rescat_upd_super on public.resource_categories;
drop policy if exists rescat_del_super on public.resource_categories;
create policy rescat_read on public.resource_categories for select to anon, authenticated using (true);
create policy rescat_ins_super on public.resource_categories for insert to authenticated with check (public.is_super());
create policy rescat_upd_super on public.resource_categories for update to authenticated using (public.is_super()) with check (public.is_super());
create policy rescat_del_super on public.resource_categories for delete to authenticated using (public.is_super());

revoke all on public.resource_categories from anon, authenticated, public;
grant select on public.resource_categories to anon, authenticated;
grant insert (id, ar, icon, pos) on public.resource_categories to authenticated;
grant update (ar, icon, pos) on public.resource_categories to authenticated;
grant delete on public.resource_categories to authenticated;
commit;
