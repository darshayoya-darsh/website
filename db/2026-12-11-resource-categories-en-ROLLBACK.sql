-- رجوع: إزالة الاسم الإنجليزي لفئات ملفات المقررات
-- (بيتمسح العمود بالكامل مع القيم اللي فيه)

alter table public.resource_categories drop column if exists en;
