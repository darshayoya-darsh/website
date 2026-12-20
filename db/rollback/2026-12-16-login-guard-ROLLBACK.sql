-- رجوع 2026-12-16-login-guard.sql
-- ترتيب مهم: اقفل الـHook من لوحة Supabase الأول (Authentication → Hooks → Password
-- Verification Attempt → Disable)، وبعدين نفّذ الملف ده. لو الدالة اتشالت والـHook
-- لسه مفعّل، كل محاولات الدخول بترجع خطأ.

drop function if exists public.hook_password_verification_attempt(jsonb);
drop function if exists public.login_guard_clear(text);
drop function if exists public.login_guard_hit(text, integer, integer, integer);
drop function if exists public.login_guard_wait(text);
drop function if exists public.login_guard_bump(text, integer, integer, integer);
drop table if exists public.login_guard;
