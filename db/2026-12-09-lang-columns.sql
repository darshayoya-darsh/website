-- AZU Science - give news and site_faq a language, so one row is one language.
-- Do NOT run before Mustafa approves.
--
-- Why: both tables today hold one copy of a text. The content in the code is
-- bilingual (one news item, 13 FAQ entries), so a single-language row would
-- either hide the Arabic version or show Arabic to English readers.
-- With `lang`, each language gets its own row, written by a person. No machine
-- translation: the English rows are seeded from the English text that already
-- exists in the code, and the Arabic rows from the Arabic text.
--
-- Existing rows: both tables are empty right now (news 0, site_faq 0), so the
-- default never rewrites anything.

begin;

alter table news     add column if not exists lang text not null default 'ar';
alter table site_faq add column if not exists lang text not null default 'ar';

comment on column news.lang     is 'Language of this row: ar or en. One row per language.';
comment on column site_faq.lang is 'Language of this row: ar or en. One row per language.';

create index if not exists news_lang_date_idx     on news (lang, news_date desc);
create index if not exists site_faq_lang_pos_idx  on site_faq (lang, pos);

commit;
