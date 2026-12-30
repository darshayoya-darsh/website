-- Read-only security watch (S3). Run daily by the maintenance assistant. SELECT only, no writes.
-- Each query returns rows ONLY when something needs attention; zero rows = quiet.

-- Approved state (owner, 2026-12-04): the only admin is mustafatitios.u@gmail.com (super admin).
-- One scoped track grant stays on purpose: yossefyossefali7@gmail.com, boys-cairo / physics-math, basic/full.
-- The 4 admin_grants.delete rows of 2026-12-03 21:18-21:19 UTC were the owner's own action.

-- 1. Admin set differs from the approved baseline (update the list only with the owner's approval).
select 'admin_set_changed' as alert, email, role from profiles
 where role = 'admin' and email not in ('mustafatitios.u@gmail.com');
select 'admin_missing' as alert, e as email from (values ('mustafatitios.u@gmail.com')) v(e)
 where not exists (select 1 from profiles p where p.email = v.e and p.role = 'admin');

-- 2. Any admin without a verified TOTP factor.
select 'admin_without_totp' as alert, p.email from profiles p
 where p.role = 'admin' and not exists (
   select 1 from auth.mfa_factors f where f.user_id = p.id and f.factor_type = 'totp' and f.status = 'verified');

-- 3. Sensitive changes in the last 26 hours (role changes, grants, approvals): list who/what/when only.
select 'sensitive_change' as alert, ts, actor_email, action, target from admin_audit
 where ts > now() - interval '26 hours'
   and (action like 'profiles.role%' or action like 'admin_grants.%' or action like 'admin_requests.%' or action like 'root_admins.%')
 order by ts;

-- 4. Mass deletion: more than 20 delete actions in 24 hours.
select 'mass_delete' as alert, count(*) as n from admin_audit
 where ts > now() - interval '24 hours' and action like '%.delete' having count(*) > 20;

-- 5. Signup spike: more than 200 new accounts in 24 hours.
select 'signup_spike' as alert, count(*) as n from auth.users
 where created_at > now() - interval '24 hours' having count(*) > 200;

-- 6. Activity by someone who is not an admin in the audit log (should never happen).
--    ٣٠ ديسمبر (بموافقة المالك): التعديل الذاتي على البروفايل — الفاعل هو صاحب البروفايل نفسه —
--    مش تنبيه. الطالب بيعدّل بياناته الدراسية بنفسه بعد التسجيل، وده سلوك عادي.
--    الصف بيفضل في سجل التدقيق زي ما هو؛ إحنا بنفلتر التنبيه بس، مش السجل.
--    أي تعديل على بروفايل حد تاني بيفضل تنبيه عادي (الشرط بيقارن الهدف بالفاعل نفسه).
select 'audit_actor_not_admin' as alert, a.ts, a.actor_email, a.action from admin_audit a
 where a.ts > now() - interval '26 hours'
   and not exists (select 1 from profiles p where p.id = a.actor and p.role = 'admin')
   and not exists (select 1 from admin_grants g where lower(g.email) = lower(a.actor_email))
   and a.actor is not null
   and not (a.target = 'profile ' || a.actor::text)  -- تعديل ذاتي على بروفايل الفاعل نفسه
   -- not someone who was promoted to admin before this action (later demotions are caught by check 3)
   and not exists (select 1 from admin_audit r where r.action = 'profiles.role_change' and r.detail->>'to' = 'admin'
                   and r.target = 'profile ' || a.actor::text and r.ts <= a.ts);

-- 6b. معلوماتي فقط — مش تنبيه ومش بيفشل الفحص: عدد التعديلات الذاتية على البروفايل
--     في آخر ٢٦ ساعة. الرقم ده بيتقال في تقرير المتابعة اليومي من غير تنبيه.
select 'self_profile_changes' as info, count(*) as n from admin_audit a
 where a.ts > now() - interval '26 hours'
   and a.actor is not null
   and a.target = 'profile ' || a.actor::text;
