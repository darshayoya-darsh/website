-- Indexes only where queries filter on them (tables are tiny now; these keep reads flat as files grow).
create index if not exists files_scope_idx on public.files (faculty, department, status, year);
create index if not exists admin_grants_email_idx on public.admin_grants (email);
create index if not exists agent_feedback_created_idx on public.agent_feedback (created_at desc, rating);
create index if not exists admin_requests_status_idx on public.admin_requests (status);
