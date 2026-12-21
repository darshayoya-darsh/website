-- رجوع لتصميم العام الدراسي الجديد: يشيل الجداول والدوال، ويرجّع الدوال القديمة (النسخة الجماعية).
-- ملاحظة: التشغيل هنا بيرجّع الشكل القديم بس؛ البيانات اللي اتغيّرت بتنفّذ مش بترجع تلقائيًا —
-- استخدم yt_undo() قبل تشغيل الملف ده لو فيه تنفيذ حاصل.
begin;
drop function if exists public.yt_undo();
drop function if exists public.yt_execute(text);
drop function if exists public.yt_state();
drop function if exists public.yt_announce(text);
drop function if exists public.yt_reply(text, text);
drop function if exists public.yt_my();
drop function if exists public.yt_is_super();
drop table if exists public.yt_snapshot;
drop table if exists public.yt_replies;
drop table if exists public.yt_cycles;
commit;
