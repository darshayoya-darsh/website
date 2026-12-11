-- بند ١٠: أدوات متابعة لتقييمات المساعد (كانت للعرض بس).
-- بنضيف حالة متابعة + ملاحظة داخلية، ودالة واحدة للسوبر أدمن بس (نفس شرط القراءة الحالي).
begin;

alter table public.agent_feedback add column if not exists handled_at timestamptz;
alter table public.agent_feedback add column if not exists handled_by uuid;
alter table public.agent_feedback add column if not exists note text check (note is null or char_length(note) <= 1000);

drop function if exists public.list_agent_feedback(text,int);

create or replace function public.list_agent_feedback(p_rating text default null, p_limit int default 50)
returns table(id bigint, created_at timestamptz, rating text, question text, answer text, comment text,
              handled_at timestamptz, note text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select f.id, f.created_at, f.rating, f.question, f.answer, f.comment, f.handled_at, f.note
    from public.agent_feedback f
    where (p_rating is null or f.rating = p_rating)
    order by f.created_at desc limit least(greatest(p_limit,1),200);
end $$;
revoke execute on function public.list_agent_feedback(text,int) from public, anon;
grant execute on function public.list_agent_feedback(text,int) to authenticated;

create or replace function public.agent_feedback_handle(p_id bigint, p_note text default null, p_handled boolean default true)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_note text := nullif(trim(coalesce(p_note,'')), '');
begin
  if not public.is_super() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_id is null then raise exception 'id_required'; end if;
  if v_note is not null and char_length(v_note) > 1000 then raise exception 'note_too_long'; end if;
  update public.agent_feedback set
    handled_at = case when p_handled then now() else null end,
    handled_by = case when p_handled then auth.uid() else null end,
    note = v_note
  where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('id', p_id, 'handled', p_handled);
end $$;
revoke execute on function public.agent_feedback_handle(bigint,text,boolean) from public, anon;
grant execute on function public.agent_feedback_handle(bigint,text,boolean) to authenticated;

-- نفس عدّاد التقييمات، بس بيرجّع كمان عدد اللي لسه محتاج متابعة (عشان الأدمن يشوفه مهما كان الفلتر).
drop function if exists public.agent_feedback_counts();

create or replace function public.agent_feedback_counts()
returns table(up bigint, down bigint, open_up bigint, open_down bigint)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select
    count(*) filter (where rating='up'),
    count(*) filter (where rating='down'),
    count(*) filter (where rating='up' and handled_at is null),
    count(*) filter (where rating='down' and handled_at is null)
  from public.agent_feedback;
end $$;
revoke execute on function public.agent_feedback_counts() from public, anon;
grant execute on function public.agent_feedback_counts() to authenticated;

commit;
