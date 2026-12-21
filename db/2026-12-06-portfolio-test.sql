\set ON_ERROR_STOP off
\pset pager off
begin;
select '--- 1) طالب أ: يحفظ نبذته ومهاراته (مع تكرار ومسافات زيادة)' as step;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
select pf_profile_save('طالب كيمياء — السنة الثالثة', 'مهتم بالكيمياء التحليلية والبحث العلمي.', array[' Python ','Python','  ','أشعة سينية'], array['كيمياء تحليلية','برمجة','كيمياء تحليلية'], 'أشتغل في معمل تحاليل بعد التخرج') as save_profile;

select '--- 2) يضيف عنصر (مشروع) ويعدّله' as step;
select pf_item_save(null, 'project', 'مشروع تحليل عينات مياه', 'كلية العلوم', 'عضو فريق', date '2026-03-01', date '2026-06-15', 'قياس عسرة المياه في 20 عينة.', 'https://example.org/project') as add_item;
select pf_item_save((select id from portfolio_items order by id desc limit 1), 'project', 'مشروع تحليل عينات مياه (محدّث)', 'كلية العلوم', 'قائد فريق', date '2026-03-01', null, 'قياس عسرة المياه في 20 عينة، وتقرير نهائي.', null) as edit_item;

select '--- 3) قراءة الملف: العناصر والملف الشخصي' as step;
select jsonb_array_length(pf_load() -> 'items') as items_count,
       pf_load() -> 'items' -> 0 ->> 'title' as first_title,
       pf_load() -> 'items' -> 0 ->> 'role' as first_role,
       pf_load() -> 'profile' -> 'skills' as skills,
       jsonb_array_length(pf_load() -> 'profile' -> 'interests') as interests_count;

select '--- 4) مدخلات غير صحيحة لازم تفشل' as step;
savepoint a1; select pf_item_save(null, 'movie', 'فيلم', null, null, null, null, null, null); rollback to a1;
savepoint a2; select pf_item_save(null, 'course', 'x', null, null, null, null, null, null); rollback to a2;
savepoint a3; select pf_item_save(null, 'course', 'كورس', null, null, null, null, null, 'javascript:alert(1)'); rollback to a3;
savepoint a4; select pf_item_save(null, 'course', 'كورس', null, null, date '2026-05-01', date '2026-01-01', null, null); rollback to a4;
savepoint a5; select pf_item_save(null, 'course', 'كورس', null, null, date '1850-01-01', null, null, null); rollback to a5;
savepoint a6; select pf_profile_save(repeat('ط', 200), null, null, null, null); rollback to a6;

select '--- 5) طالب ب: ملفه فاضي ومش شايف عناصر أ' as step;
select set_config('request.jwt.claims', json_build_object('sub','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b')::text, true);
select jsonb_array_length(pf_load() -> 'items') as b_items, pf_load() -> 'profile' -> 'headline' as b_headline;

select '--- 6) طالب ب مش يقدر يعدّل أو يمسح عنصر مش بتاعه' as step;
savepoint b1; select pf_item_save((select id from portfolio_items order by id desc limit 1), 'award', 'محاولة تعديل', null, null, null, null, null, null); rollback to b1;
savepoint b2; select pf_item_delete((select id from portfolio_items order by id desc limit 1)); rollback to b2;

select '--- 7) من غير تسجيل دخول: مرفوض' as step;
select set_config('request.jwt.claims', '', true);
savepoint c1; select pf_load(); rollback to c1;
savepoint c2; select pf_item_save(null, 'course', 'كورس', null, null, null, null, null, null); rollback to c2;

select '--- 8) حذف العنصر بصاحبه + تنظيف بيانات الاختبار' as step;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
select pf_item_delete((select id from portfolio_items where user_id = '4d05edf5-7a45-408b-b27d-c55bd9fd0a37' order by id desc limit 1)) as delete_item;
delete from public.portfolio_items where user_id in ('4d05edf5-7a45-408b-b27d-c55bd9fd0a37','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b');
delete from public.portfolio_profile where user_id in ('4d05edf5-7a45-408b-b27d-c55bd9fd0a37','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b');
select (select count(*) from public.portfolio_items) as items_left, (select count(*) from public.portfolio_profile) as profiles_left;
rollback;
