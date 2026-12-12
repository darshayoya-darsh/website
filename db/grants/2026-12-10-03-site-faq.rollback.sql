-- رجوع: إلغاء قراءة الزائر على الأسئلة الشائعة (جدول site_faq)
drop policy if exists site_faq_read_guest on public.site_faq;
revoke select on public.site_faq from anon;
