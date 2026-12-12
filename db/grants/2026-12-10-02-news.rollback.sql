-- رجوع: إلغاء قراءة الزائر على الأخبار (جدول news)
drop policy if exists news_read_guest on public.news;
revoke select on public.news from anon;
