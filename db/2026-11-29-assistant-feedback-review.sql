-- Review list for assistant ratings. Super admin only (checked inside the function).
-- Rows hold no user identity: rating, question, answer, optional comment.
create or replace function public.list_agent_feedback(p_rating text default null, p_limit int default 50)
returns table(id bigint, created_at timestamptz, rating text, question text, answer text, comment text)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select f.id, f.created_at, f.rating, f.question, f.answer, f.comment
    from public.agent_feedback f
    where (p_rating is null or f.rating = p_rating)
    order by f.created_at desc limit least(greatest(p_limit,1),200);
end $$;
revoke execute on function public.list_agent_feedback(text,int) from public, anon;
grant execute on function public.list_agent_feedback(text,int) to authenticated;

create or replace function public.agent_feedback_counts()
returns table(up bigint, down bigint)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_super() then raise exception 'للسوبر أدمن فقط' using errcode = '42501'; end if;
  return query select count(*) filter (where rating='up'), count(*) filter (where rating='down') from public.agent_feedback;
end $$;
revoke execute on function public.agent_feedback_counts() from public, anon;
grant execute on function public.agent_feedback_counts() to authenticated;
