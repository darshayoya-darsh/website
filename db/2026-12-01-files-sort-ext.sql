-- Sub-items inside each resource category: explicit order and file extension.
alter table public.files add column if not exists sort_order integer not null default 0;
alter table public.files add column if not exists ext text;
update public.files set ext = lower(substring(b2_key from '\.([A-Za-z0-9]+)$')) where ext is null;
create index if not exists files_course_order_idx on public.files (faculty, department, year, course_code, kind, sort_order, id);
-- Public listing reads named columns only; expose the two new ones (same as title/kind). Admins write through RLS-checked UPDATE.
grant select (sort_order, ext) on public.files to anon, authenticated;
grant insert (sort_order, ext) on public.files to authenticated;
grant update (sort_order, ext) on public.files to authenticated;
