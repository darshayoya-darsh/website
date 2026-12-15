-- Alumni as one community for all four faculties, plus graduate-posted opportunities
-- with admin approval before anything reaches the public Opportunities page.
-- Applied to the trial database; safe to re-run (every step is create-or-replace / if-exists).
begin;

-- 1) A graduate-posted opportunity is an ordinary row in public.opportunities, marked
--    with alumni_id, and it starts in a 'pending' state.
alter table public.opportunities
    add column if not exists alumni_id bigint references public.alumni_profiles(id) on delete set null;

do $$
declare c record;
begin
    for c in select conname from pg_constraint
             where conrelid = 'public.opportunities'::regclass and contype = 'c'
               and pg_get_constraintdef(oid) ilike '%status%'
    loop
        execute format('alter table public.opportunities drop constraint %I', c.conname);
    end loop;
end $$;
alter table public.opportunities
    add constraint opportunities_status_check check (status in ('published', 'hidden', 'pending'));

-- 2) The public Opportunities view keeps its own rule: only approved rows, so a pending
--    graduate post can never reach a guest.
create or replace view public.opportunities_live
with (security_invoker = on) as
select
    o.*,
    public.opp_state(o.opens_at, o.closes_at) as state,
    (o.closes_at - ((now() at time zone 'Africa/Cairo')::date)) as days_left
from public.opportunities o
where o.status = 'published' and o.deleted_at is null;
grant select on public.opportunities_live to anon, authenticated;

-- 3) The graduate directory is one list for every faculty: no faculty scoping at all.
create or replace view public.v_alumni_public as
select id, full_name, faculty, department, grad_year, job_title, employer, city, country,
       linkedin_url, portfolio_url, open_to_mentoring, mentoring_topics, verification, visibility
from public.alumni_profiles a
where status = 'published' and deleted_at is null
  and visibility in ('public', 'members')
  and switch_on('alumnidir');

-- 4) The board inside the alumni tab shows approved posts and the ones still waiting,
--    for signed-in people only. Guests never read this view.
create or replace view public.v_alumni_opportunities as
select o.id, o.title, o.org, o.kind, o.section, o.description, o.specialties,
       o.opens_at, o.closes_at, o.apply_url, o.source_url, o.last_verified, o.created_at,
       o.alumni_id, ap.full_name as posted_by, o.status
from public.opportunities o
left join public.alumni_profiles ap on ap.id = o.alumni_id
where o.alumni_id is not null and o.deleted_at is null
  and o.status in ('published', 'pending')
  and o.section in ('jobs', 'career', 'scholarships_training')
  and (o.closes_at is null or o.closes_at >= current_date)
  and switch_on('alumni');
revoke all on public.v_alumni_opportunities from anon;
grant select on public.v_alumni_opportunities to authenticated;

-- 5) Posting: a reviewed graduate profile is the gate, and the row lands as 'pending'.
create or replace function public.alumni_post_opportunity(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
    a public.alumni_profiles;
    v_id bigint;
    v_url text;
    v_section text;
begin
    if auth.uid() is null then raise exception 'signin_required' using errcode = '42501'; end if;
    select * into a from public.alumni_profiles where profile_id = auth.uid() and deleted_at is null;
    if a.id is null then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
    if a.status <> 'published' then raise exception 'not_verified' using errcode = '42501'; end if;

    v_url := nullif(trim(coalesce(p_payload->>'apply_url', '')), '');
    if v_url is null or v_url !~ '^https://[^\s]{4,250}$' then
        raise exception 'bad_url' using errcode = '23514';
    end if;
    v_section := coalesce(nullif(trim(coalesce(p_payload->>'section', '')), ''), 'jobs');
    if v_section not in ('jobs', 'career', 'scholarships_training') then
        raise exception 'bad_section' using errcode = '22000';
    end if;
    if char_length(trim(coalesce(p_payload->>'title', ''))) < 4
       or char_length(trim(coalesce(p_payload->>'org', ''))) < 2
       or char_length(trim(coalesce(p_payload->>'description', ''))) < 20 then
        raise exception 'too_short' using errcode = '22000';
    end if;

    insert into public.opportunities (
        section, title, org, kind, description, specialties, audience, conditions,
        opens_at, closes_at, apply_url, source_url, last_verified, status, alumni_id, created_by)
    values (
        v_section, trim(p_payload->>'title'), trim(p_payload->>'org'),
        nullif(trim(coalesce(p_payload->>'kind', '')), ''),
        trim(p_payload->>'description'),
        coalesce((select array_agg(t) from jsonb_array_elements_text(coalesce(p_payload->'specialties', '[]'::jsonb)) t), '{}'::text[]),
        nullif(trim(coalesce(p_payload->>'audience', '')), ''),
        nullif(trim(coalesce(p_payload->>'conditions', '')), ''),
        nullif(p_payload->>'opens_at', '')::date,
        nullif(p_payload->>'closes_at', '')::date,
        v_url, v_url, current_date, 'pending', a.id, auth.uid())
    returning id into v_id;

    return jsonb_build_object('ok', true, 'id', v_id, 'section', v_section, 'status', 'pending');
end $$;
revoke all on function public.alumni_post_opportunity(jsonb) from anon;
grant execute on function public.alumni_post_opportunity(jsonb) to authenticated;

-- 6) The directory is live from now on (the earlier "keep it off" decision was reversed).
update public.site_switches set enabled = true where key = 'alumnidir';

commit;

select (select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.opportunities'::regclass and conname = 'opportunities_status_check') as opp_status_check,
       (select enabled from public.site_switches where key = 'alumnidir') as alumnidir,
       (select count(*) from public.v_alumni_opportunities) as board_rows;
