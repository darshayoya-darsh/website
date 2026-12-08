-- ROLLBACK for db/2026-12-09-lang-columns.sql
-- Removes the two columns and their indexes. No row is deleted.

begin;

drop index if exists news_lang_date_idx;
drop index if exists site_faq_lang_pos_idx;

alter table news     drop column if exists lang;
alter table site_faq drop column if exists lang;

commit;
