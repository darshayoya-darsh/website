-- Restores the nickname version. Shortens names so the old 20-char limit and unique index can come back.
update public.study_board set nickname = left(nickname, 15) || '-' || substr(user_id::text, 1, 4) where char_length(nickname) > 20;
update public.study_board b set nickname = left(b.nickname, 15) || '-' || substr(b.user_id::text, 1, 4)
  where exists (select 1 from public.study_board o where lower(o.nickname) = lower(b.nickname) and o.user_id <> b.user_id);
alter table public.study_board drop constraint if exists study_board_nickname_check;
alter table public.study_board add constraint study_board_nickname_check check (char_length(nickname) between 2 and 20);
create unique index if not exists study_board_nick_uq on public.study_board (lower(nickname));
drop function if exists public.study_admin_board();
drop function if exists public.study_admin_remove_user(uuid);
-- then re-run the study_join, study_leaderboard and study_me definitions from 2026-11-29-study-board.sql
