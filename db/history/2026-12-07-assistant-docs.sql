-- Assistant documents: the super admin uploads a PDF/DOCX/TXT file and its text is
-- stored in public.knowledge_docs, which the assistant already answers from.
-- The file itself is never stored; only the extracted text goes into body.
-- Applied on 2026-12-07 with Main's authorization (before/after snapshots reported).
-- Rollback: db/2026-12-07-assistant-docs-ROLLBACK.sql

-- The table-level grants for authenticated already exist (verified before this
-- migration: DELETE, INSERT, SELECT, UPDATE), so only the policies are needed.
-- RLS is what keeps the writes to the super admin alone.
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
