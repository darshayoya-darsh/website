\set ON_ERROR_STOP off
\pset pager off
begin;
create temp table before_state as select id, email, year, track, role from public.profiles;
select '--- 1) admin state, no cycle yet' as step;
select set_config('request.jwt.claims', json_build_object('sub','48eea8eb-97a9-4a22-be5a-76f3307049ee')::text, true);
select yt_state() -> 'counts' as counts_before;

select '--- 2) student announce must fail' as step;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
savepoint s2; select yt_announce('2026/2027'); rollback to s2;

select '--- 3) admin announces (one notification for everyone)' as step;
select set_config('request.jwt.claims', json_build_object('sub','48eea8eb-97a9-4a22-be5a-76f3307049ee')::text, true);
select yt_announce('2026/2027') as announce1;
savepoint s3; select yt_announce('2026/2027'); rollback to s3;
select count(*) as notif_rows, min(link) as link from notifications where event_key='year.transfer';

select '--- 4) student1 (y3, no track) promoted + track' as step;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
select yt_reply('promoted','الكيمياء التطبيقية') as reply1;
savepoint s4; select yt_reply('whatever', null); rollback to s4;

select '--- 5) student2 (y4) graduated' as step;
select set_config('request.jwt.claims', json_build_object('sub','ff8958ad-9dfe-4dad-bac2-ffb2aeb8825b')::text, true);
select yt_reply('graduated', null) as reply2;

select '--- 6) student execute must fail' as step;
savepoint s6; select yt_execute('تنفيذ'); rollback to s6;

select '--- 7) admin numbers before execute' as step;
select set_config('request.jwt.claims', json_build_object('sub','48eea8eb-97a9-4a22-be5a-76f3307049ee')::text, true);
select yt_state() -> 'counts' as counts_before_exec;

select '--- 8) wrong word must fail' as step;
savepoint s8; select yt_execute('نقل'); rollback to s8;

select '--- 9) execute' as step;
select yt_execute('تنفيذ') as exec1;
select '--- 9b) repliers after execute' as step;
select p.email, p.year, p.track from profiles p where p.email in ('azu-router7-1796375224793@euploading.com','azu-notif2@example.com') order by p.email;
select '--- 9c) exactly how many profiles changed, and did any admin change?' as step;
select count(*) filter (where b.year is distinct from a.year or b.track is distinct from a.track) as changed,
       count(*) filter (where a.role <> 'student' and (b.year is distinct from a.year or b.track is distinct from a.track)) as admin_changed
from before_state b join profiles a on a.id=b.id;
select '--- 9d) execute twice must fail' as step;
savepoint s9; select yt_execute('تنفيذ'); rollback to s9;

select '--- 10) undo' as step;
select yt_undo() as undo1;
select '--- 10b) everything back to before?' as step;
select count(*) filter (where b.year is distinct from a.year or b.track is distinct from a.track or b.role is distinct from a.role) as still_different
from before_state b join profiles a on a.id=b.id;
select yt_state() -> 'cycle' as cycle_after_undo;
select action, target, detail from admin_audit where action like 'year_transfer.%' order by ts;

select '--- 11) second cycle: student1 chooses stayed + track (track only)' as step;
select set_config('request.jwt.claims', json_build_object('sub','48eea8eb-97a9-4a22-be5a-76f3307049ee')::text, true);
select yt_announce('2027/2028') as announce2;
select set_config('request.jwt.claims', json_build_object('sub','4d05edf5-7a45-408b-b27d-c55bd9fd0a37')::text, true);
select yt_reply('stayed','الكيمياء الخاصة') as reply3;
select set_config('request.jwt.claims', json_build_object('sub','48eea8eb-97a9-4a22-be5a-76f3307049ee')::text, true);
select yt_execute('تنفيذ') as exec2;
select p.email, p.year, p.track from profiles p where p.email='azu-router7-1796375224793@euploading.com';
select yt_undo() as undo2;
select p.email, p.year, p.track from profiles p where p.email='azu-router7-1796375224793@euploading.com';
rollback;
select '--- 12) after rollback: nothing persisted' as step;
select (select count(*) from yt_cycles) as cycles, (select count(*) from yt_replies) as replies, (select count(*) from yt_snapshot) as snaps,
       (select count(*) from notifications where event_key='year.transfer') as notifs,
       (select count(*) from admin_audit where action like 'year_transfer.%') as audit;
select p.email, p.year, p.track from profiles p where p.email in ('azu-router7-1796375224793@euploading.com','azu-notif2@example.com') order by p.email;
