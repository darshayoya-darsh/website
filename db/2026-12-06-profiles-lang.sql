-- Language preference on the account (en | ar).
-- The site keeps the choice on the device too; the account value wins when
-- the student is signed in, so the choice follows them between phone and laptop.
-- Existing rows default to English: nobody sees a language they did not pick.
alter table public.profiles add column if not exists lang text not null default 'en';
alter table public.profiles drop constraint if exists profiles_lang_check;
alter table public.profiles add constraint profiles_lang_check check (lang in ('en', 'ar'));
-- Own-row update only, same shape as faculty / department / year / track.
grant update (lang) on public.profiles to authenticated;
