-- Community: a report tied to one WhatsApp group.
-- One report per account per group per day. Three reports from three different
-- accounts within 24 hours close the group (status = full), which makes the next
-- open group show to students automatically, and notify the faculty group admins.
-- Everything is free and in-platform: the site never talks to WhatsApp, so the
-- member count stays what the faculty supervisor types.

begin;

create table if not exists public.community_group_reports (
    id bigint generated always as identity primary key,
    group_id bigint not null references public.community_groups(id) on delete cascade,
    reporter_id uuid not null,
    faculty text not null,
    note text,
    report_day date not null default (now() at time zone 'utc')::date,
    created_at timestamp with time zone not null default now()
);

create unique index if not exists cgr_one_per_day
    on public.community_group_reports (group_id, reporter_id, report_day);
create index if not exists cgr_group_time_idx
    on public.community_group_reports (group_id, created_at desc);

alter table public.community_group_reports enable row level security;

drop policy if exists cgr_read on public.community_group_reports;
create policy cgr_read on public.community_group_reports for select to authenticated
  using (public.is_faculty_group_admin(faculty) or public.is_super());

create or replace function public.community_report_link(p_id bigint, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_me public.profiles; g public.community_groups; n int; v_closed boolean := false;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if g.faculty is distinct from v_me.faculty then raise exception 'forbidden' using errcode='42501'; end if;
  if g.status <> 'open' then
    return jsonb_build_object('ok', true, 'already_closed', true, 'reports', 0, 'closed', false);
  end if;

  insert into public.community_group_reports (group_id, reporter_id, faculty, note)
  values (p_id, v_me.id, g.faculty, nullif(btrim(coalesce(p_note, '')), ''))
  on conflict (group_id, reporter_id, report_day) do nothing;
  if not found then
    raise exception 'already_reported_today' using errcode='23505';
  end if;

  select count(distinct reporter_id) into n
    from public.community_group_reports
   where group_id = p_id and created_at > now() - interval '24 hours';

  if n >= 3 then
    update public.community_groups
       set status = 'full', updated_at = now(), updated_by = auth.uid()
     where id = p_id and status = 'open';
    if found then
      v_closed := true;
      perform public.notif_user(
        f.profile_id,
        'group_full',
        'جروب واتساب اتملى',
        'الجروب ' || g.label || ' اتقفل بعد ' || n::text || ' بلاغات من حسابات مختلفة في ٢٤ ساعة. الطلبة بيشوفوا الجروب اللي بعده دلوقتي.',
        '/admin',
        'group_full:' || p_id::text || ':' || f.profile_id::text
      )
      from public.faculty_group_admins f
      where f.faculty = g.faculty;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'reports', n, 'closed', v_closed, 'already_closed', false);
end $fn$;

-- The student page needs the group id to report that one group.
create or replace function public.community_my_link()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_me public.profiles; g public.community_groups; v_open int;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then raise exception 'signin_required' using errcode='42501'; end if;

  select count(*) into v_open from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity;

  select * into g from public.community_groups
   where faculty = v_me.faculty and kind = 'students' and status = 'open'
     and member_count < capacity
   order by seq
   limit 1;

  if g.id is null then
    return jsonb_build_object('ok', true, 'has_group', false, 'faculty', v_me.faculty,
                              'open_count', v_open);
  end if;
  return jsonb_build_object('ok', true, 'has_group', true, 'faculty', v_me.faculty,
    'id', g.id, 'label', g.label, 'seq', g.seq, 'invite_url', g.invite_url,
    'member_count', g.member_count, 'capacity', g.capacity, 'open_count', v_open);
end $fn$;

revoke all on function public.community_my_link() from public, anon;
grant execute on function public.community_my_link() to authenticated;

revoke all on function public.community_report_link(bigint, text) from public, anon;
grant execute on function public.community_report_link(bigint, text) to authenticated;

commit;
