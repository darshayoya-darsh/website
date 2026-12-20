-- إصلاح قيدين في القاعدة بيرفضوا أي لينك:
-- lab_sims.url و news.source_href معرّفين بـ '^https://[^\s]{4,300}$'، وPostgreSQL
-- بيرفض أي عدد تكرار أكبر من 255 في التعبيرات النمطية (خطأ 2201B: invalid repetition
-- count(s)) — يعني أي إضافة فيها لينك بتفشل. الحد بيتغير لـ255 وهو أطول من أي لينك
-- مستخدم فعلًا. مفيش أي تغيير في الصلاحيات ولا في شكل البيانات.

begin;

alter table public.lab_sims drop constraint if exists lab_sims_url_check;
alter table public.lab_sims add constraint lab_sims_url_check
  check (url is null or url ~ '^https://[^\s]{4,255}$');

alter table public.news drop constraint if exists news_source_href_check;
alter table public.news add constraint news_source_href_check
  check (source_href is null or source_href ~ '^https://[^\s]{4,255}$');

commit;
