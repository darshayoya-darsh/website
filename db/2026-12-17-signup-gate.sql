-- signup_gate() and the signup_ip table existed only in the database, never in the repo.
-- It is the per-IP signup limiter: attempts are counted per address and per day, and
-- the call is guarded by the shared secret the Worker sends as x-azu-rl.
--
-- OPEN QUESTION recorded when this was committed (17 Dec 2026): on both projects the
-- function is executable by postgres and service_role only, nothing in the repository
-- calls it, and the deployed Worker source is not in the repository, so it could not be
-- proven that the limiter is actually running. Verify the deployed Worker before relying
-- on this limit.
--
-- Reconstructed from pg_get_functiondef and information_schema on 17 Dec 2026.
begin;

create table if not exists public.signup_ip (
  ip   text not null,
  hour timestamp with time zone not null,
  n    integer not null,
  constraint signup_ip_pkey primary key (ip, hour)
);
alter table public.signup_ip enable row level security;

CREATE OR REPLACE FUNCTION public.signup_gate(p_ip text, p_day_cap integer DEFAULT 200, p_ip_hour_cap integer DEFAULT 8, p_ip_day_cap integer DEFAULT 25)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_hdr text := nullif(current_setting('request.headers', true), '')::json->>'x-azu-rl';
  v_ip  text := nullif(btrim(coalesce(p_ip,'')), '');
  v_day integer;
  v_ipn integer;
  v_ipd integer;
begin
  -- same shared secret the Worker already sends on every other guarded call
  if v_hdr is null or encode(digest(v_hdr,'sha256'),'hex') <> (select token_hash from public.rate_secret where id = 1) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_ip is null or length(v_ip) > 60 then
    raise exception 'bad args' using errcode = '22023';
  end if;

  -- attempts are always counted per address (a flood must be visible even when it is refused)
  insert into public.signup_ip(ip, hour, n) values (v_ip, date_trunc('hour', now()), 0) on conflict (ip, hour) do nothing;
  update public.signup_ip set n = n + 1 where ip = v_ip and hour = date_trunc('hour', now()) returning n into v_ipn;
  select coalesce(sum(n),0) into v_ipd from public.signup_ip where ip = v_ip and hour >= date_trunc('day', now());

  -- housekeeping: old counters are not needed
  delete from public.signup_ip where hour < now() - interval '2 days';
  delete from public.signup_day where day < current_date - 2;

  if v_ipn > p_ip_hour_cap or v_ipd > p_ip_day_cap then
    return jsonb_build_object('ok', false, 'reason', 'ip', 'used_hour', v_ipn, 'used_day', v_ipd,
                              'cap_hour', p_ip_hour_cap, 'cap_day', p_ip_day_cap);
  end if;

  -- the daily ceiling counts only accounts that were actually created
  insert into public.signup_day(day, n) values (current_date, 0) on conflict (day) do nothing;
  select n into v_day from public.signup_day where day = current_date;
  if v_day >= p_day_cap then
    return jsonb_build_object('ok', false, 'reason', 'day', 'used', v_day, 'cap', p_day_cap);
  end if;
  update public.signup_day set n = n + 1 where day = current_date returning n into v_day;

  return jsonb_build_object('ok', true, 'day_used', v_day, 'day_cap', p_day_cap,
                            'ip_hour_used', v_ipn, 'ip_day_used', v_ipd);
end $function$


-- ACL as found on the trial project: postgres and service_role only.
revoke all on function public.signup_gate(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.signup_gate(text, integer, integer, integer) to service_role;

commit;
