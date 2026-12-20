-- 2026-12-08 · بند الأمان 1: تنظيف صلاحيات الزائر (anon)
-- ما بيعمله: سحب صلاحيات الجداول والدوال اللي الزائر مش محتاجها.
-- ملاحظة: الـ8 جداول ملهاش أي سياسة RLS، يعني الزائر مكانش قادر يقرأ منها أصلاً، فالصلاحية كانت زيادة بس.
-- ملاحظة: الـ94 دالة SECURITY DEFINER كلها فيها search_path مثبت بالفعل (0 ناقصة).
-- الدوال اللي سيبناها للزائر عن قصد: about_comments_list, about_heart_counts, log_term_miss,
--   rate_hit, submit_agent_feedback, notif_digest_run, push_pending, push_targets, push_done
--   (التعليقات والقلوب والقاموس صفحات مفتوحة، ودوال الإشعارات بيستخدمها الـWorker بمفتاح سري).
BEGIN;

-- 1) صلاحيات الجداول للزائر
REVOKE ALL ON TABLE public.about_comment_reports, public.about_comments, public.course_progress,
  public.portfolio_items, public.portfolio_profile, public.yt_cycles, public.yt_replies, public.yt_snapshot
  FROM anon;

-- 2) صلاحيات الدوال للزائر
REVOKE EXECUTE ON FUNCTION public.about_comments_on() FROM anon;
REVOKE EXECUTE ON FUNCTION public.acad_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.content_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.cp_list() FROM anon;
REVOKE EXECUTE ON FUNCTION public.cp_toggle(p_key text, p_done boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.experiences_guard() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.news_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.notif_files() FROM anon;
REVOKE EXECUTE ON FUNCTION public.notif_program_open() FROM anon;
REVOKE EXECUTE ON FUNCTION public.notif_schedules() FROM anon;
REVOKE EXECUTE ON FUNCTION public.notif_simple() FROM anon;
REVOKE EXECUTE ON FUNCTION public.opp_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.pf_clean_list(p_in text[], p_max integer, p_len integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pf_item_delete(p_id bigint) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pf_item_save(p_id bigint, p_kind text, p_title text, p_org text, p_role text, p_start date, p_end date, p_desc text, p_link text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.pf_load() FROM anon;
REVOKE EXECUTE ON FUNCTION public.pf_profile_save(p_headline text, p_summary text, p_skills text[], p_interests text[], p_goal text, p_show_email boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.sch_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.suggestions_status_log() FROM anon;
REVOKE EXECUTE ON FUNCTION public.suggestions_touch() FROM anon;
REVOKE EXECUTE ON FUNCTION public.term_reports_limit() FROM anon;
REVOKE EXECUTE ON FUNCTION public.term_suggestions_limit() FROM anon;

-- 3) منع تكرار المشكلة: الدوال الجديدة ما بتاخدش صلاحية للزائر تلقائي
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;

COMMIT;
