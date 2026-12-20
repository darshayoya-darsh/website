-- مسح كل البيانات الصناعية بالبادئة SYN-. آمن يتشغّل أكتر من مرة.
begin;
delete from public.activities where title like 'SYN-%';
delete from public.files      where title like 'SYN-%';
delete from public.profiles   where full_name like 'SYN-%' or id::text like '00000000-5e00-4000-8000-%';
delete from public.admin_grants where email like 'syn.%@azu.test';
commit;
