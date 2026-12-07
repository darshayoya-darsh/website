-- Rollback for db/2026-12-07-assistant-docs.sql
drop policy if exists knowledge_ins_super on public.knowledge_docs;
drop policy if exists knowledge_upd_super on public.knowledge_docs;
drop policy if exists knowledge_del_super on public.knowledge_docs;
revoke insert, update, delete on public.knowledge_docs from authenticated;
