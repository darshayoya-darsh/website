-- رجوع: إلغاء قراءة الزائر على تصنيفات الملفات (جدول resource_categories)
drop policy if exists resource_categories_read_guest on public.resource_categories;
revoke select on public.resource_categories from anon;
