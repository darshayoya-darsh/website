-- رجوع إصلاح قيدي اللينك (بيرجّع التعريف القديم اللي كان بيرفض أي لينك).
begin;

alter table public.lab_sims drop constraint if exists lab_sims_url_check;
alter table public.lab_sims add constraint lab_sims_url_check
  check (url is null or url ~ '^https://[^\s]{4,300}$');

alter table public.news drop constraint if exists news_source_href_check;
alter table public.news add constraint news_source_href_check
  check (source_href is null or source_href ~ '^https://[^\s]{4,300}$');

commit;
