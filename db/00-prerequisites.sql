-- المتطلبات المسبقة — تتشغّل أول حاجة، قبل أي ميجريشن.
-- آمن يتشغّل أكتر من مرة.
--
-- ليه ده موجود: الميجريشنز بتفترض أدوارًا وسكيمات بتوفّرها Supabase، ومش موجودة
-- في مستودع الميجريشنز. على مشروع Supabase حقيقي معظمها موجود أصلًا؛ الملف ده
-- بيضمن المتبقي وبيوثّق الاعتماد بدل ما يفضل مخفي.

-- سكيما public (السناب القديم كان بيعمل CREATE SCHEMA من غير IF NOT EXISTS ويفشل)
create schema if not exists public;

-- امتدادات
create extension if not exists pgcrypto  with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

-- دور القراءة فقط للنسخ الاحتياطي (بيستخدمه .github/workflows/backup.yml)
do $$
begin
    if not exists (select 1 from pg_roles where rolname = 'backup_ro') then
        create role backup_ro nologin;
    end if;
end $$;

-- سكيما pg_cron (بتوفّرها Supabase على المشاريع الحقيقية؛ الملف بيضمنها للتشغيل المحلي)
create schema if not exists cron;

-- تنبيه: السكيما auth وstorage والأدوار anon/authenticated/service_role
-- بتوفّرها Supabase نفسها. **مش** بتتعمل هنا، ولو القاعدة مش مشروع Supabase
-- حقيقي، البناء هيفشل على auth.uid() — وده اعتماد على المنصة مش عيب في الميجريشنز.
