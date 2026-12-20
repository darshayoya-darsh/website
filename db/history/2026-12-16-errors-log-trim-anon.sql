-- error_logs_trim: سحب التنفيذ من الزائر.
--
-- ليه: الدالة ممنوحة لـanon (db/2026-12-08-errors-log.sql:64)، فأي زائر من غير حساب
-- يقدر يناديها وتعمل delete على سجلات الأخطاء الأقدم من p_days (بحد أدنى 7 أيام).
-- مش بتلمس بيانات المستخدمين، لكنها بتمسح أثر التشخيص، ومفيش أي سبب إن حد مش داخل
-- بحساب ينادي دالة صيانة.
--
-- مين محتاجها فعلًا: الـWorker (بمفتاح الخدمة = service_role) والمشرفون (authenticated).
--
-- الرجوع: db/2026-12-16-errors-log-trim-anon-ROLLBACK.sql
begin;

revoke execute on function public.error_logs_trim(integer) from anon;

commit;
