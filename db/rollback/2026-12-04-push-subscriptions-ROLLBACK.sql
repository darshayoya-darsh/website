begin;
drop function if exists public.push_targets(bigint);
drop table if exists public.push_subscriptions cascade;
commit;
