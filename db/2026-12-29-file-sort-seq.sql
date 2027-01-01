-- ٢٩ ديسمبر ٢٠٢٦ — ترتيب الملفات برقم مضمون مختلف لكل ملف (بدل القفل اللي مبيغطيش
-- لحظة الإدخال).
--
-- ليه: النسخة الأولى كانت بتاخد pg_advisory_xact_lock وتقرا «آخر رقم + ١». القفل
-- بيتفكّ مع نهاية معاملة النداء، والـWorker بيعمل الإدخال بعدها في طلب تاني — فرفعين
-- متزامنين كانوا بياخدوا نفس الرقم (اتأكد بالتجربة: ٣ جلسات متوازية رجّعت 1 1 1).
--
-- الحل: صف عدّاد واحد لكل نطاق (كلية/قسم/سنة/مقرر/نوع)، والزيادة بتحصل في جملة
-- واحدة (`insert ... on conflict do update ... returning`) — ذرّية بطبيعتها، وكل
-- نداء بياخد رقم مختلف مهما حصل تزامن. الحجم: صف واحد لكل نطاق.

begin;

create table if not exists public.file_sort_seq (
  scope_key text primary key,
  n integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.file_sort_seq enable row level security;
revoke all on public.file_sort_seq from anon, authenticated;

create or replace function public.files_next_sort(
  p_faculty text,
  p_department text,
  p_year smallint,
  p_course_code text,
  p_kind text
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  k text := 'files_sort:' || coalesce(p_faculty,'') || '|' || coalesce(p_department,'') || '|' ||
            coalesce(p_year::text,'') || '|' || coalesce(p_course_code,'') || '|' || coalesce(p_kind,'');
  v_n integer;
  v_max integer;
begin
  insert into public.file_sort_seq (scope_key, n) values (k, 1)
  on conflict (scope_key) do update
    set n = public.file_sort_seq.n + 1, updated_at = now()
  returning public.file_sort_seq.n into v_n;

  /* أول مرة على نطاق فيه ملفات قديمة: نكمّل من آخر رقم موجود بدل ما نبدأ من ١. */
  select coalesce(max(sort_order), 0) into v_max
    from public.files
   where faculty = p_faculty
     and department is not distinct from p_department
     and year is not distinct from p_year
     and course_code is not distinct from p_course_code
     and kind = p_kind;
  if v_max >= v_n then
    /* greatest(...) مش v_max لوحده: لو اتنين نداءوا في نفس اللحظة على نطاق جديد،
       الاتنين هيقروا نفس v_max — القفل على صف العدادة بيخلّي التاني يقرا الرقم
       اللي الأول كتبه، فالنتيجة رقمين مختلفين مهما حصل تزامن. */
    update public.file_sort_seq set n = greatest(public.file_sort_seq.n, v_max) + 1, updated_at = now()
     where scope_key = k
    returning public.file_sort_seq.n into v_n;
  end if;

  return least(coalesce(v_n, 1), 9999);
end $$;

revoke all on function public.files_next_sort(text, text, smallint, text, text) from public;
grant execute on function public.files_next_sort(text, text, smallint, text, text) to authenticated;

commit;

-- التحقق: ‏٣ نداءات متوازية لنفس النطاق لازم ترجّع ٣ أرقام مختلفة.
