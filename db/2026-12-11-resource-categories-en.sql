-- اسم إنجليزي لفئات ملفات المقررات (جدول resource_categories)
-- السبب: أسماء الفئات كانت عربي بس، فصفحة المقرر في الوضع الإنجليزي كانت بتعرض أسماء عربية.
-- العمود اختياري: أي فئة من غير اسم إنجليزي بترجع لاسمها العربي.

alter table public.resource_categories add column if not exists en text;

update public.resource_categories set en = 'Previous exams'  where id = 'exam';
update public.resource_categories set en = 'Lectures'        where id = 'lecture';
update public.resource_categories set en = 'Doctor''s slides' where id = 'slides';
update public.resource_categories set en = 'College book'    where id = 'book';

comment on column public.resource_categories.en is 'English category name shown when the site language is English. NULL falls back to the Arabic name.';
