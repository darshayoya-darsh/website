drop index if exists public.files_course_order_idx;
alter table public.files drop column if exists ext;
alter table public.files drop column if exists sort_order;
-- (dropping the columns removes their column grants)
