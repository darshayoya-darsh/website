-- مسح كل البيانات الصناعية. آمن يتشغّل أكتر من مرة.
begin;
delete from public.activities where title_ar like 'SYN-%';
delete from public.files      where title like 'SYN-%';

commit;
