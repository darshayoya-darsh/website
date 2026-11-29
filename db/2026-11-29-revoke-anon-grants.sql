-- Remove table-level grants that anon never needs. RLS already blocked these
-- (tested), this removes the second layer of exposure. authenticated, service_role,
-- policies and admin permissions are NOT touched.
-- Kept for anon: SELECT on knowledge_docs, schedules, term_suggestions (public-read policies).
revoke insert, update, delete, truncate, references, trigger
  on public.admin_grants, public.admin_requests, public.files, public.knowledge_docs,
     public.profiles, public.schedules, public.term_reports, public.term_suggestions
  from anon;
revoke select on public.admin_grants, public.admin_requests, public.profiles, public.term_reports from anon;
