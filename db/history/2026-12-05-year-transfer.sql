-- ملاحظة: النسخة الجماعية دي اتلغت واستبدلت بالتصميم المعتمد في db/2026-12-05-year-transfer-v2.sql
-- نقل الطلبة للسنة التالية: يشغّله المدير الأعلى بس، مرة واحدة، وينشئ إعلان واحد للكل.
-- الطالب اللي من غير مسار بيكمل عادي (مش بيتوقف)، وبيظهر له تنبيه صغير في المنصة.
begin;

create or replace function public.year_transfer_preview()
returns table (yr int, n int)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501';
  end if;
  return query
    select coalesce(p.year, 0)::int as yr, count(*)::int
    from public.profiles p
    where p.role = 'student' and coalesce(p.status, 'active') = 'active'
    group by 1 order by 1;
end $$;

create or replace function public.year_transfer_run(p_confirm text, p_label text default null)
returns table (moved int, skipped int, notified int)
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); mv int := 0; sk int := 0; nid bigint; key text;
begin
  if not exists (select 1 from public.profiles where id = u and role = 'admin') then
    raise exception 'الأمر ده للمدير الأعلى بس.' using errcode = '42501';
  end if;
  if p_confirm is distinct from 'نقل' then
    raise exception 'التأكيد مطلوب: اكتب كلمة نقل.' using errcode = '22023';
  end if;
  key := 'year.transfer.' || coalesce(p_label, to_char(now(), 'YYYY'));

  /* اللي بيتخطى: من غير سنة، أو سنة رابعة (خريج). بنحسبهم قبل النقل. */
  select count(*)::int into sk
  from public.profiles p
  where p.role = 'student' and coalesce(p.status, 'active') = 'active' and (p.year is null or p.year >= 4);

  /* سنة ١ و٢ و٣ بتزيد واحدة. سنة ٤ (خريج) مش بتتحرك. */
  with moved as (
    update public.profiles p set year = p.year + 1
    where p.role = 'student' and coalesce(p.status, 'active') = 'active' and p.year between 1 and 3
    returning 1
  ) select count(*)::int into mv from moved;

  /* إعلان واحد للكل: من غير تخصيص بكلية أو قسم أو سنة. */
  insert into public.notifications (source, event_key, title, body, link, dedupe_key, created_by)
  values ('auto', 'year.transfer', 'السنة الدراسية الجديدة',
          'اتنقلت لسنتك الجديدة على المنصة. راجع مقرراتك من صفحة الأكاديمي، واختار مسارك لو لسه مختارتوش.',
          '/academic', key, u)
  on conflict (dedupe_key) do nothing
  returning id into nid;

  return query select mv, sk, case when nid is null then 0 else 1 end;
end $$;

revoke all on function public.year_transfer_preview() from public, anon;
revoke all on function public.year_transfer_run(text, text) from public, anon;
grant execute on function public.year_transfer_preview() to authenticated;
grant execute on function public.year_transfer_run(text, text) to authenticated;
commit;
