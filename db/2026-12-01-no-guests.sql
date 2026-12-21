-- No guests (Mustafa, Dec 1). Run in one transaction. Rollback: 2026-12-01-no-guests-ROLLBACK.sql
-- Apply ONLY at final publish (the live guest site reads these tables as anon today).
begin;

-- 1) Cohort check: the signed-in student's own faculty + department/program + year.
create or replace function public.my_scope(p_faculty text, p_department text, p_year smallint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = auth.uid() and faculty = p_faculty and department = p_department and year = p_year)
$$;
revoke all on function public.my_scope(text, text, smallint) from public, anon;
grant execute on function public.my_scope(text, text, smallint) to authenticated;

-- 2) Cohort-scoped content: files, schedules, batch links.
alter policy files_read_live on public.files to authenticated
  using (status = 'live' and public.my_scope(faculty, department, year));
alter policy schedules_read on public.schedules to authenticated
  using (public.my_scope(faculty, department, year) or public.can_manage_cat(faculty, category, department, year));
alter policy batch_links_read on public.batch_links to authenticated
  using (public.my_scope(faculty, department, year) or public.can_manage_cat(faculty, category, department, year));

-- 3) Signed-in only (no cohort filter): shared content.
alter policy acad_read on public.academic_courses to authenticated;
alter policy rescat_read on public.resource_categories to authenticated;
alter policy knowledge_read on public.knowledge_docs to authenticated;
alter policy news_read_pub on public.news to authenticated;
alter policy opp_read_pub on public.opportunities to authenticated;
alter policy sch_read_pub on public.scholarships to authenticated;
alter policy exp_read_pub on public.experiences to authenticated;
alter policy ts_read_accepted on public.term_suggestions to authenticated;

-- 4) Anonymous role loses every table grant and the functions it does not need.
revoke all on all tables in schema public from anon;
revoke execute on function public.can_manage_cat(text, text, text, smallint) from anon;
revoke execute on function public.can_manage_full_cat(text, text, text, smallint) from anon;
revoke execute on function public.exp_heart_counts() from anon;
revoke execute on function public.sugg_track(text) from anon;
revoke execute on function public.log_term_miss(text) from anon;
-- kept for anon on purpose: rate_hit (rate limit of the public contact form via the Worker),
-- submit_agent_feedback (Worker), trigger functions (never called directly).

-- 5) Account states: active | suspended (new column; users cannot update it, only super admins/SQL).
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('active','suspended'));
create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
$$;
revoke all on function public.is_active_user() from public, anon;
grant execute on function public.is_active_user() to authenticated;
-- a suspended account reads nothing but its own profile
create or replace function public.my_scope(p_faculty text, p_department text, p_year smallint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = auth.uid() and status = 'active' and faculty = p_faculty and department = p_department and year = p_year)
$$;
alter policy acad_read on public.academic_courses using (public.is_active_user());
alter policy rescat_read on public.resource_categories using (public.is_active_user());
alter policy knowledge_read on public.knowledge_docs using (public.is_active_user());
alter policy news_read_pub on public.news using (status = 'live' and public.is_active_user());
alter policy opp_read_pub on public.opportunities using (status = 'published' and public.is_active_user());
alter policy sch_read_pub on public.scholarships using (pub = 'published' and public.is_active_user());
alter policy exp_read_pub on public.experiences using (status = 'published' and public.is_active_user());
alter policy ts_read_accepted on public.term_suggestions using (status = 'accepted' and public.is_active_user());
revoke insert on public.profiles from authenticated; -- profiles are created only by the signup trigger
commit;
