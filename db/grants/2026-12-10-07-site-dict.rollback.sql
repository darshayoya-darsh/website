-- رجوع: إلغاء قراءة الزائر على القاموس العلمي (جدول site_dict)
drop policy if exists site_dict_read_guest on public.site_dict;
revoke select on public.site_dict from anon;
