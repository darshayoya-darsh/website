-- رجوع بند ٥: نشيل التريجرات والدوال الجديدة (الإشعارات القديمة تفضل زي ما هي).
begin;
drop trigger if exists notif_t_exp on public.experiences;
drop trigger if exists notif_t_req on public.admin_requests;
drop function if exists public.notif_exp_status();
drop function if exists public.notif_req_status();
commit;
