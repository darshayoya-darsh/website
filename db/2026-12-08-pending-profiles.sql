-- Academic registration data saved on the account instead of the browser (approved by Mustafa 2026-12-08).
-- Today the sign-up page keeps it in localStorage (azu_pending_profile), so it is lost on another
-- device or when the browser data is cleared. This migration keeps it server-side until the account
-- is confirmed, then hands it back to the owner to confirm in the academic form (no silent write).
--
-- Design rules agreed before writing this file:
--   1. The anonymous visitor gets no SELECT at all: the three tables carry RLS with no policy and
--      every privilege is revoked. The only entry point is the SECURITY DEFINER function below.
--   2. save_pending_profile validates every value against profile_scopes, which is generated from
--      the site's own approved lists (src/data.ts + src/bylaw.ts). Anything else is refused.
--   3. Attempt limits per email (10/hour) and per IP (30/hour) live inside the function.
--   4. Rows expire after 14 days and are swept by the same function. The signed-in owner reads the
--      row with get_pending_profile (read only) and clears it with clear_pending_profile once they
--      have confirmed the values themselves. Nothing is ever written into profiles by this code.
-- Rollback: db/2026-12-08-pending-profiles-ROLLBACK.sql
begin;

-- 1. The approved academic scopes, one row per allowed (faculty, department, year, track).
--    track = '' means "no track choice" (a single-track cohort or a special programme).
create table public.profile_scopes (
    faculty    text not null,
    department text not null,
    year       int  not null,
    track      text not null default '',
    primary key (faculty, department, year, track)
);

insert into public.profile_scopes (faculty, department, year, track) values
  ('boys-cairo', 'physics-math', 1, null),
  ('boys-cairo', 'physics-math', 1, 'الفيزياء والرياضيات'),
  ('boys-cairo', 'physics-math', 2, null),
  ('boys-cairo', 'physics-math', 2, 'الفيزياء والرياضيات'),
  ('boys-cairo', 'physics-math', 2, 'الفلك والأرصاد الجوية'),
  ('boys-cairo', 'physics-math', 3, null),
  ('boys-cairo', 'physics-math', 3, 'الفيزياء الخاصة'),
  ('boys-cairo', 'physics-math', 3, 'الفيزياء الحيوية'),
  ('boys-cairo', 'physics-math', 3, 'الرياضيات الخاصة'),
  ('boys-cairo', 'physics-math', 3, 'الرياضيات البحتة وعلوم الحاسب'),
  ('boys-cairo', 'physics-math', 3, 'الفلك الخاص'),
  ('boys-cairo', 'physics-math', 3, 'الأرصاد الجوية الخاصة'),
  ('boys-cairo', 'physics-math', 4, null),
  ('boys-cairo', 'physics-math', 4, 'الفيزياء الخاصة'),
  ('boys-cairo', 'physics-math', 4, 'الفيزياء الحيوية'),
  ('boys-cairo', 'physics-math', 4, 'الرياضيات الخاصة'),
  ('boys-cairo', 'physics-math', 4, 'الرياضيات البحتة وعلوم الحاسب'),
  ('boys-cairo', 'physics-math', 4, 'الفلك الخاص'),
  ('boys-cairo', 'physics-math', 4, 'الأرصاد الجوية الخاصة'),
  ('boys-cairo', 'chemistry', 1, null),
  ('boys-cairo', 'chemistry', 1, 'الكيمياء'),
  ('boys-cairo', 'chemistry', 2, null),
  ('boys-cairo', 'chemistry', 2, 'الكيمياء الخاصة والتطبيقية'),
  ('boys-cairo', 'chemistry', 2, 'الكيمياء الحيوية'),
  ('boys-cairo', 'chemistry', 3, null),
  ('boys-cairo', 'chemistry', 3, 'الكيمياء الخاصة'),
  ('boys-cairo', 'chemistry', 3, 'الكيمياء التطبيقية'),
  ('boys-cairo', 'chemistry', 3, 'الكيمياء الحيوية'),
  ('boys-cairo', 'chemistry', 4, null),
  ('boys-cairo', 'chemistry', 4, 'الكيمياء الخاصة'),
  ('boys-cairo', 'chemistry', 4, 'الكيمياء التطبيقية'),
  ('boys-cairo', 'chemistry', 4, 'الكيمياء الحيوية'),
  ('boys-cairo', 'geology', 1, null),
  ('boys-cairo', 'geology', 1, 'الجيولوجيا'),
  ('boys-cairo', 'geology', 2, null),
  ('boys-cairo', 'geology', 2, 'الجيولوجي'),
  ('boys-cairo', 'geology', 2, 'الجيولوجي / كيمياء'),
  ('boys-cairo', 'geology', 3, null),
  ('boys-cairo', 'geology', 3, 'الجيولوجيا الخاصة'),
  ('boys-cairo', 'geology', 3, 'الجيوكيمياء'),
  ('boys-cairo', 'geology', 3, 'الجيوفيزياء'),
  ('boys-cairo', 'geology', 3, 'الجيولوجيا / الكيمياء'),
  ('boys-cairo', 'geology', 4, null),
  ('boys-cairo', 'geology', 4, 'الجيولوجيا الخاصة'),
  ('boys-cairo', 'geology', 4, 'الجيوكيمياء'),
  ('boys-cairo', 'geology', 4, 'الجيوفيزياء'),
  ('boys-cairo', 'geology', 4, 'الجيولوجيا / الكيمياء'),
  ('boys-cairo', 'biology', 1, null),
  ('boys-cairo', 'biology', 1, 'البيولوجيا'),
  ('boys-cairo', 'biology', 2, null),
  ('boys-cairo', 'biology', 2, 'البيولوجي'),
  ('boys-cairo', 'biology', 2, 'البيولوجي / كيمياء'),
  ('boys-cairo', 'biology', 3, null),
  ('boys-cairo', 'biology', 3, 'علم الحيوان الخاص'),
  ('boys-cairo', 'biology', 3, 'علم الحشرات الخاص'),
  ('boys-cairo', 'biology', 3, 'علوم البحار والأسماك الخاصة'),
  ('boys-cairo', 'biology', 3, 'النبات الخاص'),
  ('boys-cairo', 'biology', 3, 'الميكروبيولوجي الخاص'),
  ('boys-cairo', 'biology', 3, 'النبات / الكيمياء'),
  ('boys-cairo', 'biology', 3, 'الميكروبيولوجي / الكيمياء'),
  ('boys-cairo', 'biology', 3, 'علم الحيوان / الكيمياء'),
  ('boys-cairo', 'biology', 3, 'علم الحشرات / الكيمياء'),
  ('boys-cairo', 'biology', 3, 'علوم البحار والأسماك / الكيمياء'),
  ('boys-cairo', 'biology', 4, null),
  ('boys-cairo', 'biology', 4, 'علم الحيوان الخاص'),
  ('boys-cairo', 'biology', 4, 'علم الحشرات الخاص'),
  ('boys-cairo', 'biology', 4, 'علوم البحار والأسماك الخاصة'),
  ('boys-cairo', 'biology', 4, 'النبات الخاص'),
  ('boys-cairo', 'biology', 4, 'الميكروبيولوجي الخاص'),
  ('boys-cairo', 'biology', 4, 'النبات / الكيمياء'),
  ('boys-cairo', 'biology', 4, 'الميكروبيولوجي / الكيمياء'),
  ('boys-cairo', 'biology', 4, 'علم الحيوان / الكيمياء'),
  ('boys-cairo', 'biology', 4, 'علم الحشرات / الكيمياء'),
  ('boys-cairo', 'biology', 4, 'علوم البحار والأسماك / الكيمياء'),
  ('boys-cairo', 'chem-biochem', 1, null),
  ('boys-cairo', 'chem-biochem', 2, null),
  ('boys-cairo', 'chem-biochem', 3, null),
  ('boys-cairo', 'chem-biochem', 4, null),
  ('boys-cairo', 'chem-industrial', 1, null),
  ('boys-cairo', 'chem-industrial', 2, null),
  ('boys-cairo', 'chem-industrial', 3, null),
  ('boys-cairo', 'chem-industrial', 4, null),
  ('boys-cairo', 'nuclear-physics', 1, null),
  ('boys-cairo', 'nuclear-physics', 2, null),
  ('boys-cairo', 'nuclear-physics', 3, null),
  ('boys-cairo', 'nuclear-physics', 4, null),
  ('boys-cairo', 'rad-physics', 1, null),
  ('boys-cairo', 'rad-physics', 2, null),
  ('boys-cairo', 'rad-physics', 3, null),
  ('boys-cairo', 'rad-physics', 4, null),
  ('boys-cairo', 'biotech', 1, null),
  ('boys-cairo', 'biotech', 2, null),
  ('boys-cairo', 'biotech', 3, null),
  ('boys-cairo', 'biotech', 4, null),
  ('boys-cairo', 'micro-biochem', 1, null),
  ('boys-cairo', 'micro-biochem', 2, null),
  ('boys-cairo', 'micro-biochem', 3, null),
  ('boys-cairo', 'micro-biochem', 4, null),
  ('boys-cairo', 'smart-computing', 1, null),
  ('boys-cairo', 'smart-computing', 2, null),
  ('boys-cairo', 'smart-computing', 3, null),
  ('boys-cairo', 'smart-computing', 4, null),
  ('boys-cairo', 'bio-analysis', 1, null),
  ('boys-cairo', 'bio-analysis', 2, null),
  ('boys-cairo', 'bio-analysis', 3, null),
  ('boys-cairo', 'bio-analysis', 4, null),
  ('girls-cairo', 'physics-math', 1, null),
  ('girls-cairo', 'physics-math', 1, 'الفيزياء والرياضيات'),
  ('girls-cairo', 'physics-math', 2, null),
  ('girls-cairo', 'physics-math', 2, 'الفيزياء والرياضيات'),
  ('girls-cairo', 'physics-math', 3, null),
  ('girls-cairo', 'physics-math', 3, 'الفيزياء الخاصة'),
  ('girls-cairo', 'physics-math', 3, 'الفيزياء الحيوية'),
  ('girls-cairo', 'physics-math', 3, 'الرياضيات الخاصة'),
  ('girls-cairo', 'physics-math', 3, 'الرياضيات البحتة وعلوم الحاسب'),
  ('girls-cairo', 'physics-math', 4, null),
  ('girls-cairo', 'physics-math', 4, 'الفيزياء الخاصة'),
  ('girls-cairo', 'physics-math', 4, 'الفيزياء الحيوية'),
  ('girls-cairo', 'physics-math', 4, 'الرياضيات الخاصة'),
  ('girls-cairo', 'physics-math', 4, 'الرياضيات البحتة وعلوم الحاسب'),
  ('girls-cairo', 'chemistry', 1, null),
  ('girls-cairo', 'chemistry', 1, 'الكيمياء'),
  ('girls-cairo', 'chemistry', 2, null),
  ('girls-cairo', 'chemistry', 2, 'خاصة وتطبيقية'),
  ('girls-cairo', 'chemistry', 2, 'كيمياء حيوي'),
  ('girls-cairo', 'chemistry', 3, null),
  ('girls-cairo', 'chemistry', 3, 'خاصة'),
  ('girls-cairo', 'chemistry', 3, 'تطبيقية'),
  ('girls-cairo', 'chemistry', 3, 'كيمياء حيوي'),
  ('girls-cairo', 'chemistry', 4, null),
  ('girls-cairo', 'chemistry', 4, 'خاصة'),
  ('girls-cairo', 'chemistry', 4, 'تطبيقية'),
  ('girls-cairo', 'chemistry', 4, 'كيمياء حيوي'),
  ('girls-cairo', 'geology', 1, null),
  ('girls-cairo', 'geology', 2, null),
  ('girls-cairo', 'geology', 3, null),
  ('girls-cairo', 'geology', 4, null),
  ('girls-cairo', 'biology', 1, null),
  ('girls-cairo', 'biology', 1, 'البيولوجيا'),
  ('girls-cairo', 'biology', 2, null),
  ('girls-cairo', 'biology', 2, 'بايو كيمياء'),
  ('girls-cairo', 'biology', 2, 'بايو خاص'),
  ('girls-cairo', 'biology', 3, null),
  ('girls-cairo', 'biology', 3, 'حيوان كيمياء'),
  ('girls-cairo', 'biology', 3, 'نبات كيمياء'),
  ('girls-cairo', 'biology', 3, 'ميكرو كيمياء'),
  ('girls-cairo', 'biology', 3, 'حشرات كيمياء'),
  ('girls-cairo', 'biology', 3, 'حيوان خاص'),
  ('girls-cairo', 'biology', 3, 'نبات خاص'),
  ('girls-cairo', 'biology', 3, 'ميكرو خاص'),
  ('girls-cairo', 'biology', 3, 'حشرات خاص'),
  ('girls-cairo', 'biology', 4, null),
  ('girls-cairo', 'biology', 4, 'حيوان كيمياء'),
  ('girls-cairo', 'biology', 4, 'نبات كيمياء'),
  ('girls-cairo', 'biology', 4, 'ميكرو كيمياء'),
  ('girls-cairo', 'biology', 4, 'حشرات كيمياء'),
  ('girls-cairo', 'biology', 4, 'حيوان خاص'),
  ('girls-cairo', 'biology', 4, 'نبات خاص'),
  ('girls-cairo', 'biology', 4, 'ميكرو خاص'),
  ('girls-cairo', 'biology', 4, 'حشرات خاص'),
  ('girls-cairo', 'chem-industrial', 1, null),
  ('girls-cairo', 'chem-industrial', 2, null),
  ('girls-cairo', 'chem-industrial', 3, null),
  ('girls-cairo', 'chem-industrial', 4, null),
  ('girls-cairo', 'rad-physics', 1, null),
  ('girls-cairo', 'rad-physics', 2, null),
  ('girls-cairo', 'rad-physics', 3, null),
  ('girls-cairo', 'rad-physics', 4, null),
  ('girls-cairo', 'bio-analysis', 1, null),
  ('girls-cairo', 'bio-analysis', 2, null),
  ('girls-cairo', 'bio-analysis', 3, null),
  ('girls-cairo', 'bio-analysis', 4, null),
  ('boys-assiut', 'physics-math', 1, null),
  ('boys-assiut', 'physics-math', 1, 'الفيزياء والرياضيات'),
  ('boys-assiut', 'physics-math', 2, null),
  ('boys-assiut', 'physics-math', 2, 'الفيزياء والرياضيات'),
  ('boys-assiut', 'physics-math', 3, null),
  ('boys-assiut', 'physics-math', 3, 'الفيزياء الخاصة'),
  ('boys-assiut', 'physics-math', 3, 'الرياضيات الخاصة'),
  ('boys-assiut', 'physics-math', 3, 'الرياضيات البحتة وعلوم الحاسب'),
  ('boys-assiut', 'physics-math', 4, null),
  ('boys-assiut', 'physics-math', 4, 'الفيزياء الخاصة'),
  ('boys-assiut', 'physics-math', 4, 'الرياضيات الخاصة'),
  ('boys-assiut', 'physics-math', 4, 'الرياضيات البحتة وعلوم الحاسب'),
  ('boys-assiut', 'chemistry', 1, null),
  ('boys-assiut', 'chemistry', 1, 'الكيمياء'),
  ('boys-assiut', 'chemistry', 2, null),
  ('boys-assiut', 'chemistry', 2, 'الكيمياء الخاصة والتطبيقية'),
  ('boys-assiut', 'chemistry', 3, null),
  ('boys-assiut', 'chemistry', 3, 'الكيمياء الخاصة'),
  ('boys-assiut', 'chemistry', 3, 'الكيمياء التطبيقية'),
  ('boys-assiut', 'chemistry', 4, null),
  ('boys-assiut', 'chemistry', 4, 'الكيمياء الخاصة'),
  ('boys-assiut', 'chemistry', 4, 'الكيمياء التطبيقية'),
  ('boys-assiut', 'geology', 1, null),
  ('boys-assiut', 'geology', 1, 'الجيولوجيا'),
  ('boys-assiut', 'geology', 2, null),
  ('boys-assiut', 'geology', 2, 'الجيولوجي'),
  ('boys-assiut', 'geology', 3, null),
  ('boys-assiut', 'geology', 3, 'الجيولوجيا الخاصة'),
  ('boys-assiut', 'geology', 3, 'الجيوفيزياء'),
  ('boys-assiut', 'geology', 4, null),
  ('boys-assiut', 'geology', 4, 'الجيولوجيا الخاصة'),
  ('boys-assiut', 'geology', 4, 'الجيوفيزياء'),
  ('boys-assiut', 'biology', 1, null),
  ('boys-assiut', 'biology', 1, 'البيولوجيا'),
  ('boys-assiut', 'biology', 2, null),
  ('boys-assiut', 'biology', 2, 'البيولوجي'),
  ('boys-assiut', 'biology', 2, 'البيولوجي / كيمياء'),
  ('boys-assiut', 'biology', 3, null),
  ('boys-assiut', 'biology', 3, 'النبات الخاص'),
  ('boys-assiut', 'biology', 3, 'النبات / الكيمياء'),
  ('boys-assiut', 'biology', 3, 'الميكروبيولوجي الخاص'),
  ('boys-assiut', 'biology', 3, 'الميكروبيولوجي / الكيمياء'),
  ('boys-assiut', 'biology', 3, 'علم الحيوان الخاص'),
  ('boys-assiut', 'biology', 3, 'علم الحيوان / الكيمياء'),
  ('boys-assiut', 'biology', 3, 'علوم البحار والأسماك الخاصة'),
  ('boys-assiut', 'biology', 3, 'علوم البحار والأسماك / الكيمياء'),
  ('boys-assiut', 'biology', 4, null),
  ('boys-assiut', 'biology', 4, 'النبات الخاص'),
  ('boys-assiut', 'biology', 4, 'النبات / الكيمياء'),
  ('boys-assiut', 'biology', 4, 'الميكروبيولوجي الخاص'),
  ('boys-assiut', 'biology', 4, 'الميكروبيولوجي / الكيمياء'),
  ('boys-assiut', 'biology', 4, 'علم الحيوان الخاص'),
  ('boys-assiut', 'biology', 4, 'علم الحيوان / الكيمياء'),
  ('boys-assiut', 'biology', 4, 'علوم البحار والأسماك الخاصة'),
  ('boys-assiut', 'biology', 4, 'علوم البحار والأسماك / الكيمياء'),
  ('boys-assiut', 'chem-biochem', 1, null),
  ('boys-assiut', 'chem-biochem', 2, null),
  ('boys-assiut', 'chem-biochem', 3, null),
  ('boys-assiut', 'chem-biochem', 4, null),
  ('boys-assiut', 'chem-industrial', 1, null),
  ('boys-assiut', 'chem-industrial', 2, null),
  ('boys-assiut', 'chem-industrial', 3, null),
  ('boys-assiut', 'chem-industrial', 4, null),
  ('boys-assiut', 'nuclear-physics', 1, null),
  ('boys-assiut', 'nuclear-physics', 2, null),
  ('boys-assiut', 'nuclear-physics', 3, null),
  ('boys-assiut', 'nuclear-physics', 4, null),
  ('boys-assiut', 'rad-physics', 1, null),
  ('boys-assiut', 'rad-physics', 2, null),
  ('boys-assiut', 'rad-physics', 3, null),
  ('boys-assiut', 'rad-physics', 4, null),
  ('boys-assiut', 'biotech', 1, null),
  ('boys-assiut', 'biotech', 2, null),
  ('boys-assiut', 'biotech', 3, null),
  ('boys-assiut', 'biotech', 4, null),
  ('boys-assiut', 'micro-biochem', 1, null),
  ('boys-assiut', 'micro-biochem', 2, null),
  ('boys-assiut', 'micro-biochem', 3, null),
  ('boys-assiut', 'micro-biochem', 4, null),
  ('boys-assiut', 'smart-computing', 1, null),
  ('boys-assiut', 'smart-computing', 2, null),
  ('boys-assiut', 'smart-computing', 3, null),
  ('boys-assiut', 'smart-computing', 4, null),
  ('boys-assiut', 'bio-analysis', 1, null),
  ('boys-assiut', 'bio-analysis', 2, null),
  ('boys-assiut', 'bio-analysis', 3, null),
  ('boys-assiut', 'bio-analysis', 4, null),
  ('girls-assiut', 'physics-math', 1, null),
  ('girls-assiut', 'physics-math', 1, 'الفيزياء والرياضيات'),
  ('girls-assiut', 'physics-math', 2, null),
  ('girls-assiut', 'physics-math', 2, 'الفيزياء والرياضيات'),
  ('girls-assiut', 'physics-math', 3, null),
  ('girls-assiut', 'physics-math', 3, 'الفيزياء الخاصة'),
  ('girls-assiut', 'physics-math', 4, null),
  ('girls-assiut', 'physics-math', 4, 'الفيزياء الخاصة'),
  ('girls-assiut', 'chemistry', 1, null),
  ('girls-assiut', 'chemistry', 1, 'الكيمياء'),
  ('girls-assiut', 'chemistry', 2, null),
  ('girls-assiut', 'chemistry', 2, 'الكيمياء الخاصة والتطبيقية'),
  ('girls-assiut', 'chemistry', 3, null),
  ('girls-assiut', 'chemistry', 3, 'الكيمياء الخاصة'),
  ('girls-assiut', 'chemistry', 3, 'الكيمياء التطبيقية'),
  ('girls-assiut', 'chemistry', 4, null),
  ('girls-assiut', 'chemistry', 4, 'الكيمياء الخاصة'),
  ('girls-assiut', 'chemistry', 4, 'الكيمياء التطبيقية'),
  ('girls-assiut', 'geology', 1, null),
  ('girls-assiut', 'geology', 2, null),
  ('girls-assiut', 'geology', 3, null),
  ('girls-assiut', 'geology', 4, null),
  ('girls-assiut', 'biology', 1, null),
  ('girls-assiut', 'biology', 1, 'البيولوجيا'),
  ('girls-assiut', 'biology', 2, null),
  ('girls-assiut', 'biology', 2, 'البيولوجي'),
  ('girls-assiut', 'biology', 3, null),
  ('girls-assiut', 'biology', 3, 'الميكروبيولوجي الخاص'),
  ('girls-assiut', 'biology', 4, null),
  ('girls-assiut', 'biology', 4, 'الميكروبيولوجي الخاص'),
  ('girls-assiut', 'chem-biochem', 1, null),
  ('girls-assiut', 'chem-biochem', 2, null),
  ('girls-assiut', 'chem-biochem', 3, null),
  ('girls-assiut', 'chem-biochem', 4, null),
  ('girls-assiut', 'chem-industrial', 1, null),
  ('girls-assiut', 'chem-industrial', 2, null),
  ('girls-assiut', 'chem-industrial', 3, null),
  ('girls-assiut', 'chem-industrial', 4, null),
  ('girls-assiut', 'nuclear-physics', 1, null),
  ('girls-assiut', 'nuclear-physics', 2, null),
  ('girls-assiut', 'nuclear-physics', 3, null),
  ('girls-assiut', 'nuclear-physics', 4, null),
  ('girls-assiut', 'rad-physics', 1, null),
  ('girls-assiut', 'rad-physics', 2, null),
  ('girls-assiut', 'rad-physics', 3, null),
  ('girls-assiut', 'rad-physics', 4, null),
  ('girls-assiut', 'biotech', 1, null),
  ('girls-assiut', 'biotech', 2, null),
  ('girls-assiut', 'biotech', 3, null),
  ('girls-assiut', 'biotech', 4, null),
  ('girls-assiut', 'micro-biochem', 1, null),
  ('girls-assiut', 'micro-biochem', 2, null),
  ('girls-assiut', 'micro-biochem', 3, null),
  ('girls-assiut', 'micro-biochem', 4, null),
  ('girls-assiut', 'smart-computing', 1, null),
  ('girls-assiut', 'smart-computing', 2, null),
  ('girls-assiut', 'smart-computing', 3, null),
  ('girls-assiut', 'smart-computing', 4, null),
  ('girls-assiut', 'bio-analysis', 1, null),
  ('girls-assiut', 'bio-analysis', 2, null),
  ('girls-assiut', 'bio-analysis', 3, null),
  ('girls-assiut', 'bio-analysis', 4, null);

-- 2. The pending rows themselves, one per email address.
create table public.pending_profiles (
    email      text primary key,
    faculty    text not null,
    department text not null,
    year       int  not null,
    track      text not null default '',
    created_at timestamptz not null default now(),
    expires_at timestamptz not null default now() + interval '14 days'
);
create index pending_profiles_expires_idx on public.pending_profiles (expires_at);

-- 3. A write log, used only for the rate limits. Clients never read it.
create table public.pending_profile_writes (
    id    bigserial primary key,
    email text not null,
    ip    text not null,
    at    timestamptz not null default now()
);
create index pending_profile_writes_email_idx on public.pending_profile_writes (email, at desc);
create index pending_profile_writes_ip_idx    on public.pending_profile_writes (ip, at desc);

-- 4. Nothing here is reachable directly: RLS on, no policy at all, no table privileges.
alter table public.profile_scopes          enable row level security;
alter table public.pending_profiles        enable row level security;
alter table public.pending_profile_writes  enable row level security;
revoke all on public.profile_scopes         from anon, authenticated;
revoke all on public.pending_profiles       from anon, authenticated;
revoke all on public.pending_profile_writes from anon, authenticated;
revoke all on sequence public.pending_profile_writes_id_seq from anon, authenticated;

-- 5. The only way in: save the visitor's academic data for their email.
create or replace function public.save_pending_profile(
    p_email text, p_faculty text, p_department text, p_year int, p_track text default null
) returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_track text := btrim(coalesce(p_track, ''));
    v_ip    text := 'unknown';
    v_hits  int;
    v_hdr   text;
begin
    -- email shape only; the address itself is proven later by the confirmation email
    if length(v_email) > 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
        raise exception 'invalid email' using errcode = '22023';
    end if;

    -- the caller's address, as Supabase forwards it
    begin
        v_hdr := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
        if btrim(split_part(v_hdr, ',', 1)) <> '' then
            v_ip := btrim(split_part(v_hdr, ',', 1));
        end if;
    exception when others then
        v_ip := 'unknown';
    end;

    -- housekeeping: expired rows and log lines older than a day
    delete from public.pending_profiles       where expires_at < now();
    delete from public.pending_profile_writes where at < now() - interval '1 day';

    -- rate limits, per email and per IP
    select count(*) into v_hits from public.pending_profile_writes
     where email = v_email and at > now() - interval '1 hour';
    if v_hits >= 10 then
        raise exception 'too many attempts for this email' using errcode = '53400';
    end if;
    select count(*) into v_hits from public.pending_profile_writes
     where ip = v_ip and at > now() - interval '1 hour';
    if v_hits >= 30 then
        raise exception 'too many attempts from this address' using errcode = '53400';
    end if;

    -- every value must be one of the approved combinations
    if not exists (
        select 1 from public.profile_scopes s
         where s.faculty = p_faculty and s.department = p_department
           and s.year = p_year and s.track = v_track
    ) then
        raise exception 'value not allowed' using errcode = '22023';
    end if;

    insert into public.pending_profile_writes (email, ip) values (v_email, v_ip);

    insert into public.pending_profiles (email, faculty, department, year, track)
    values (v_email, p_faculty, p_department, p_year, v_track)
    on conflict (email) do update
       set faculty    = excluded.faculty,
           department = excluded.department,
           year       = excluded.year,
           track      = excluded.track,
           expires_at = now() + interval '14 days';
end $$;

revoke all on function public.save_pending_profile(text, text, text, int, text) from public;
grant execute on function public.save_pending_profile(text, text, text, int, text) to anon, authenticated;

-- 6. The signed-in owner reads their own pending row. Read only: nothing is written into
--    profiles here, so a row planted for someone else's email can never land silently in
--    their account. The student sees it in the academic form and confirms it themselves.
--    A profile that already has faculty, department and year gets nothing back.
create or replace function public.get_pending_profile()
returns table (faculty text, department text, year int, track text)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_uid      uuid := auth.uid();
    v_email    text;
    v_complete boolean := false;
begin
    if v_uid is null then
        return;
    end if;

    select lower(u.email) into v_email from auth.users u where u.id = v_uid;
    if v_email is null then
        return;
    end if;

    select (p.faculty is not null and p.faculty <> ''
            and p.department is not null and p.department <> ''
            and p.year is not null)
      into v_complete
      from public.profiles p where p.id = v_uid;
    if coalesce(v_complete, false) then
        return;
    end if;

    return query
        select s.faculty, s.department, s.year, nullif(s.track, '')
          from public.pending_profiles s
         where s.email = v_email and s.expires_at > now()
         limit 1;
end $$;

revoke all on function public.get_pending_profile() from public;
grant execute on function public.get_pending_profile() to authenticated;

-- 7. After the student confirms the data in the form, the pending row is dropped. Only the
--    caller's own row, and only for the address proven by their session.
create or replace function public.clear_pending_profile()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_uid   uuid := auth.uid();
    v_email text;
begin
    if v_uid is null then
        return;
    end if;
    select lower(u.email) into v_email from auth.users u where u.id = v_uid;
    if v_email is null then
        return;
    end if;
    delete from public.pending_profiles where email = v_email;
end $$;

revoke all on function public.clear_pending_profile() from public;
grant execute on function public.clear_pending_profile() to authenticated;

commit;
