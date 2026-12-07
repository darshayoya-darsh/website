-- Assistant documents: the super admin uploads a PDF/DOCX/TXT file and its text is
-- stored in public.knowledge_docs, which the assistant already answers from.
-- The file itself is never stored; only the extracted text goes into body.
-- PREPARED ONLY — not applied. Needs Mustafa's go-ahead.
-- Rollback: db/2026-12-07-assistant-docs-ROLLBACK.sql

-- The super admin writes through PostgREST with their own JWT, so the table needs
-- table-level write privileges and a policy that admits only the super admin.
grant insert, update, delete on public.knowledge_docs to authenticated;

drop policy if exists knowledge_ins_super on public.knowledge_docs;
drop policy if exists knowledge_upd_super on public.knowledge_docs;
drop policy if exists knowledge_del_super on public.knowledge_docs;

create policy knowledge_ins_super on public.knowledge_docs
    for insert to authenticated with check (public.is_super());
create policy knowledge_upd_super on public.knowledge_docs
    for update to authenticated using (public.is_super()) with check (public.is_super());
create policy knowledge_del_super on public.knowledge_docs
    for delete to authenticated using (public.is_super());

-- The read policy is untouched: active users read, guests do not.
