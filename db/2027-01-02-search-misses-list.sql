/* بند ٦: كارت «بحث بلا نتيجة» كان بيقرأ الأرقام من مصدرين: القايمة من جدول search_misses
   تحت RLS (فرجّعت ٠ للحساب)، والتقرير الأسبوعي من دالة SECURITY DEFINER (قالت ١).
   الدالة دي بتقرأ بنفس بوابة التقرير (is_super)، فالرقمين بقوا من نفس المسار. */
create or replace function public.search_misses_list() returns jsonb
language sql stable security definer
set search_path to 'public'
as $$
  select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb)
  from (
    select term, lang, faculty, created_at
    from public.search_misses
    where public.is_super()
    order by created_at desc
    limit 500
  ) x
$$;
revoke all on function public.search_misses_list() from public;
grant execute on function public.search_misses_list() to authenticated;
