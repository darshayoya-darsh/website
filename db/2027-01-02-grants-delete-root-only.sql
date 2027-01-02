/* بند ٢: مسح صلاحية مشرف كان بيرجع «تم» من غير مسح، أو بيمسح لحساب مش جذر.
   السياسات الحالية permissive (is_super)، فبنضيف سياسة restrictive للـDELETE بس:
   أي مسح لازم يعدي is_root() كمان. الإضافة والتعديل زي ما هما. */
drop policy if exists grants_delete_root_only on public.admin_grants;
create policy grants_delete_root_only on public.admin_grants as restrictive for delete using (public.is_root());
