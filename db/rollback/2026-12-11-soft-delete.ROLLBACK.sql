begin;
drop function if exists public.admin_trash(text, text, text);
alter table public.news drop column if exists deleted_at, drop column if exists deleted_by;
alter table public.opportunities drop column if exists deleted_at, drop column if exists deleted_by;
alter table public.scholarships drop column if exists deleted_at, drop column if exists deleted_by;
alter table public.experiences drop column if exists deleted_at, drop column if exists deleted_by;
alter table public.suggestions drop column if exists deleted_at, drop column if exists deleted_by;
alter table public.files drop column if exists deleted_at, drop column if exists deleted_by;
commit;
