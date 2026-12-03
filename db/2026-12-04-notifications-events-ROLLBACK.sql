-- تراجع عن أحداث الإشعارات التلقائية (db/2026-12-04-notifications-events.sql)
-- يحذف المشغّلات ودوالها فقط، ولا يمسّ أي بيانات في الجداول الأصلية.
begin;
drop trigger if exists notif_t_files on files;
drop trigger if exists notif_t_sched_ins on schedules;
drop trigger if exists notif_t_sched_upd on schedules;
drop trigger if exists notif_t_schol on scholarships;
drop trigger if exists notif_t_opps on opportunities;
drop trigger if exists notif_t_news on news;
drop trigger if exists notif_t_res on research_resources;
drop trigger if exists notif_t_lab on lab_sims;
drop trigger if exists notif_t_courses on academic_courses;
drop trigger if exists notif_t_prog on program_settings;
drop function if exists notif_files();
drop function if exists notif_schedules();
drop function if exists notif_program_open();
drop function if exists notif_simple();
commit;
