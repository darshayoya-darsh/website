-- Restores the exact previous anon grants (as recorded 2026-11-29 before the revoke).
grant select, insert, update, delete on public.admin_grants, public.admin_requests, public.knowledge_docs, public.term_reports, public.term_suggestions to anon;
grant select, insert, delete on public.profiles to anon;
grant insert, update, delete on public.files to anon;
grant select on public.schedules to anon;
