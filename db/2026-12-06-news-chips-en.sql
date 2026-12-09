-- News categories: English copy of the stored chip values (prepared, NOT applied).
-- The `news` table is shared by the test lane and live, so this file is applied only at the
-- live publish, with Mustafa's word. The interface already shows the English label through
-- chipLabel in src/admin.ts, so this file only cleans the stored values.
-- Any chip value added later from the admin panel is not covered here.

begin;

update public.news set chip = 'News' where chip = 'خبر';
update public.news set chip = 'Research funding opportunity' where chip = 'فرصة تمويل بحثي';
update public.news set chip = 'Scholarship' where chip = 'scholarship';
update public.news set chip = 'Announcement' where chip = 'إعلان';
update public.news set chip = 'Event' where chip = 'فعالية';
update public.news set chip = 'Academic notice' where chip = 'تنبيه أكاديمي';

commit;
