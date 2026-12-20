-- Community, follow-up to 2026-12-15-community-report-link.sql
-- 1) Reopening a group works on its own: it clears today's reports and, when the
--    member count sits at the capacity, lowers it one below so students see the
--    group again straight away. The answer says what it changed.
-- 2) The panel shows how many reports a group has in the last 24 hours.

begin;

create or replace function public.community_group_status(p_id bigint, p_status text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare g public.community_groups; v_count smallint; v_cleared int := 0; v_lowered boolean := false;
begin
  select * into g from public.community_groups where id = p_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if not public.is_faculty_group_admin(g.faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_status not in ('open','full','paused','archived') then
    raise exception 'bad_status' using errcode='22000';
  end if;
  if g.status = 'archived' and p_status <> 'archived' then
    raise exception 'archived_is_final' using errcode='22000';
  end if;

  if p_status = 'open' then
    /* A group that comes back is not shielded by the reports that closed it. */
    delete from public.community_group_reports r
     where r.group_id = p_id and r.report_day = (now() at time zone 'utc')::date;
    get diagnostics v_cleared = row_count;
    v_count := g.member_count;
    if v_count >= g.capacity then
      v_count := greatest(g.capacity - 1, 0)::smallint;
      v_lowered := true;
    end if;
    update public.community_groups
       set status = 'open', member_count = v_count,
           updated_at = now(), updated_by = auth.uid()
     where id = p_id;
    return jsonb_build_object('ok', true, 'id', p_id, 'status', 'open',
                              'member_count', v_count, 'count_lowered', v_lowered,
                              'reports_cleared', v_cleared);
  end if;

  update public.community_groups
     set status = p_status,
         archived_at = case when p_status = 'archived' then now() else archived_at end,
         updated_at = now(), updated_by = auth.uid()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status,
                            'member_count', g.member_count, 'count_lowered', false,
                            'reports_cleared', 0);
end $fn$;

create or replace function public.community_panel(p_faculty text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare j jsonb; k jsonb; p jsonb;
begin
  if not public.is_faculty_group_admin(p_faculty) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.kind, x.seq), '[]'::jsonb) into j
    from (select g.id, g.faculty, g.kind, g.seq, g.label, g.invite_url, g.capacity,
                 g.member_count, g.count_source, g.status, g.note, g.opened_at, g.updated_at,
                 (select count(distinct r.reporter_id) from public.community_group_reports r
                   where r.group_id = g.id and r.created_at > now() - interval '24 hours') as report_count
            from public.community_groups g where g.faculty = p_faculty) x;
  select coalesce(jsonb_agg(to_jsonb(y)), '[]'::jsonb) into k
    from (select f.role, f.profile_id, pr.full_name, pr.email
            from public.faculty_group_admins f
            left join public.profiles pr on pr.id = f.profile_id
           where f.faculty = p_faculty) y;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.changed_at desc), '[]'::jsonb) into p
    from (select h.group_id, h.old_url, h.new_url, h.reason, h.changed_at
            from public.community_group_link_history h
            join public.community_groups g on g.id = h.group_id
           where g.faculty = p_faculty limit 50) z;
  return jsonb_build_object('faculty', p_faculty, 'groups', j, 'admins', k, 'link_history', p);
end $fn$;

revoke all on function public.community_group_status(bigint, text) from public, anon;
grant execute on function public.community_group_status(bigint, text) to authenticated;

revoke all on function public.community_panel(text) from public, anon;
grant execute on function public.community_panel(text) to authenticated;

commit;
