-- نوع «اقتراح عينة» في جدول المقترحات: يظهر منفصل في اللوحة.
alter table public.suggestions drop constraint if exists suggestions_category_check;
alter table public.suggestions add constraint suggestions_category_check
  check (category = any (array['suggestion','complaint','technical','inquiry','praise','sample']));
notify pgrst, 'reload schema';
