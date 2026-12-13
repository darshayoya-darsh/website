-- Phase 2 step 5: the status of an opportunity and the home statistics are worked out in the
-- database, not in the browser. Two reasons: the browser's clock and timezone can be wrong, and a
-- second client would otherwise need its own copy of the same rules.

create or replace function public.opp_state(
    p_opens date,
    p_closes date,
    p_today date default ((now() at time zone 'Africa/Cairo')::date)
) returns text language sql immutable as $$
    select case
        when p_closes is not null and p_closes < p_today then 'closed'
        when p_opens is not null and p_opens > p_today then 'upcoming'
        when p_closes is null then 'review'
        when p_closes - p_today <= 7 then 'closing'
        else 'open'
    end;
$$;

comment on function public.opp_state(date, date, date) is
    'open / closing (7 days or fewer) / closed / upcoming / review. Cairo date unless a date is passed.';

create or replace view public.opportunities_live
with (security_invoker = on) as
select
    o.*,
    public.opp_state(o.opens_at, o.closes_at) as state,
    (o.closes_at - ((now() at time zone 'Africa/Cairo')::date)) as days_left
from public.opportunities o
where o.status = 'published' and o.deleted_at is null;

grant select on public.opportunities_live to anon, authenticated;

create or replace function public.home_stats()
returns jsonb language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'faculties', (select count(distinct faculty) from public.academic_courses),
        'departments', (select count(distinct dept) from public.academic_courses),
        'programs', (select count(*) from public.program_settings),
        'students', (select count(*) from public.profiles where role = 'student')
    );
$$;

grant execute on function public.home_stats() to anon, authenticated;
