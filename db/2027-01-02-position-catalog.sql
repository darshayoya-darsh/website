/* بند ١: أسماء المناصب كانت مكتوبة في الكود (POSITIONS في AdminObservers.tsx)، فأي منصب
   جديد محتاج تعديل كود وبناء. الكتالوج ده بيحمل نفس الأسماء بالحرف، والواجهة بتقرأ منه
   وترجع للكود لو الصف مش موجود. الصلاحيات وقيم position في admin_grants مااتلمستش. */
create table if not exists public.position_catalog (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  sort_order int not null default 0
);

alter table public.position_catalog enable row level security;
drop policy if exists position_catalog_read on public.position_catalog;
create policy position_catalog_read on public.position_catalog for select using (true);

insert into public.position_catalog (id, name_ar, name_en, sort_order) values
  ('head',   'مقرر أسرة',            'Family head',            10),
  ('deputy', 'مقرر مساعد الأسرة',    'Family deputy head',     20),
  ('scientific_lead', 'أمين اللجنة العلمية',   'Scientific Committee secretary',   110),
  ('scientific_dep',  'أمين مساعد اللجنة العلمية', 'Scientific Committee assistant secretary', 120),
  ('cultural_lead',   'أمين اللجنة الثقافية',   'Cultural Committee secretary',    130),
  ('cultural_dep',    'أمين مساعد اللجنة الثقافية', 'Cultural Committee assistant secretary', 140),
  ('artistic_lead',   'أمين اللجنة الفنية',    'Artistic Committee secretary',    150),
  ('artistic_dep',    'أمين مساعد اللجنة الفنية', 'Artistic Committee assistant secretary', 160),
  ('sports_lead',     'أمين اللجنة الرياضية',   'Sports Committee secretary',      170),
  ('sports_dep',      'أمين مساعد اللجنة الرياضية', 'Sports Committee assistant secretary', 180),
  ('social_lead',     'أمين اللجنة الاجتماعية',  'Social Committee secretary',     190),
  ('social_dep',      'أمين مساعد اللجنة الاجتماعية', 'Social Committee assistant secretary', 200),
  ('scouts_lead',     'أمين لجنة الجوالة',     'Scouts Committee secretary',      210),
  ('scouts_dep',      'أمين مساعد لجنة الجوالة', 'Scouts Committee assistant secretary', 220)
on conflict (id) do update set name_ar = excluded.name_ar, name_en = excluded.name_en, sort_order = excluded.sort_order;

/* الجدول الجديد مش واخد grants تلقائي على anon/authenticated، فنداء REST كان بيرجع
   permission denied والواجهة كانت بترجع لقايمة الكود في صمت. القراءة بس، والكتابة
   للسيرفر. */
grant select on public.position_catalog to anon, authenticated;
