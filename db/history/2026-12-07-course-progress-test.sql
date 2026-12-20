\set ON_ERROR_STOP off
\pset pager off
begin;
select '--- 1) طالب أ: القائمة فاضية' as step;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
select cp_list() as empty_list;
select '--- 2) يعلّم مقرر، ويعيد نفس التعليم (لازم يفضل واحد)' as step;
select cp_toggle('3|1|ك303', true) as mark1;
select cp_toggle('3|1|ك303', true) as mark_again;
select cp_list() -> 'count' as count_after, cp_list() -> 'keys' as keys_after;
select '--- 3) يعلّم مقرر تاني، وبعدين يلغي الأول' as step;
select cp_toggle('3|2|ك333', true) as mark2;
select cp_toggle('3|1|ك303', false) as unmark1;
select cp_list() -> 'count' as count2, cp_list() -> 'keys' as keys2;
select '--- 4) مفتاح غلط لازم يفشل' as step;
savepoint a1; select cp_toggle('x', true); rollback to a1;
select '--- 5) طالب ب مش شايف تعليمات أ' as step;
select set_config('request.jwt.claims', json_build_object('sub','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b')::text, true);
select cp_list() -> 'count' as b_count;
select '--- 6) من غير تسجيل دخول: مرفوض' as step;
select set_config('request.jwt.claims', '', true);
savepoint c1; select cp_list(); rollback to c1;
savepoint c2; select cp_toggle('3|1|ك303', true); rollback to c2;
select '--- 7) تنظيف' as step;
delete from public.course_progress where user_id in ('4d05edf5-7a45-408b-b27d-c55bd9fd0a37','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b');
select (select count(*) from public.course_progress) as rows_left;
rollback;
