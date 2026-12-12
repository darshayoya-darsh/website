-- رجوع: إلغاء قراءة الزائر على التجارب الافتراضية (جدول lab_sims)
drop policy if exists lab_sims_read_guest on public.lab_sims;
revoke select on public.lab_sims from anon;
