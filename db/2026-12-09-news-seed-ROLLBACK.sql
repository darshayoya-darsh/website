-- ROLLBACK for db/2026-12-09-news-seed.sql
-- Deletes exactly the rows that file adds, including its seed markers.

begin;

delete from news where title in ('فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)','Applications open for the fifth call of the STDF Basic Science Research Support programme') and lang in ('ar','en');

delete from site_content where key in ('seed.news.ar','seed.news.en');

commit;
