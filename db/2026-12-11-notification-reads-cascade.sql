-- قراءات الإشعارات تروح مع المستخدم (جدول notification_reads)
-- السبب: مفيش foreign key بين notification_reads.user_id و auth.users، فمسح أي مستخدم
-- كان بيسيب صفوف يتيمة (حصل فعلاً مع حساب الاختبار: 3 صفوف فضلت بعد المسح).
-- الخطوة الأولى بتمسح الصفوف اليتيمة الموجودة (وإلا إنشاء الـconstraint هيفشل)،
-- والتانية بتربط العمود بالمستخدم بـ on delete cascade.

delete from public.notification_reads r
 where not exists (select 1 from auth.users u where u.id = r.user_id);

alter table public.notification_reads
  add constraint notification_reads_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;
