/* نتائج عدّ خلايا الدم: حفظ على الحساب + عرضها + تصديرها تقرير معمل.
   قواعد الحفظ: مفيش صف من غير معامل تخفيف صحيح (>= 1) ومن غير عدّ أكبر من صفر —
   القاعدة بتفرضها الدالة نفسها، مش الواجهة بس. */

create table if not exists public.haemo_results (
    id bigserial primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    mode text not null check (mode in ('rbc', 'wbc', 'plt')),
    dilution numeric not null check (dilution >= 1),
    cells1 integer not null check (cells1 > 0),
    cells2 integer,
    result1 numeric not null check (result1 > 0),
    result2 numeric,
    result_final numeric not null check (result_final > 0),
    note text,
    created_at timestamptz not null default now()
);
create index if not exists haemo_results_user_idx on public.haemo_results(user_id, created_at desc);

alter table public.haemo_results enable row level security;

drop policy if exists haemo_results_own on public.haemo_results;
create policy haemo_results_own on public.haemo_results for select using (user_id = auth.uid());

/* الحفظ: الدالة بتاخد الأرقام اللي الواجهة حسبتها، وبترفض أي حفظ ناقص (بدون عدّ أو بدون
   معامل تخفيف). الدالة مش بتعيد حساب التركيز بنفسها — بترفض القيم الناقصة أو المستحيلة بس
   (خلايا > ٠، نتيجة > ٠، تخفيف >= ١)، والكاتب الوحيد للجدول هو واجهة الأداة. */
create or replace function public.haemo_save(
    p_mode text,
    p_dilution numeric,
    p_cells1 integer,
    p_result1 numeric,
    p_cells2 integer default null,
    p_result2 numeric default null,
    p_result_final numeric default null,
    p_note text default null
) returns bigint language plpgsql security definer set search_path to 'public' as $fn$
declare me uuid := auth.uid(); new_id bigint;
begin
    if me is null then raise exception 'auth_required'; end if;
    if p_mode not in ('rbc', 'wbc', 'plt') then raise exception 'bad_mode'; end if;
    if p_dilution is null or p_dilution < 1 then raise exception 'dilution_required'; end if;
    if p_cells1 is null or p_cells1 <= 0 or p_result1 is null or p_result1 <= 0 then raise exception 'count_required'; end if;
    if p_cells2 is not null and (p_cells2 <= 0 or p_result2 is null or p_result2 <= 0) then raise exception 'bad_second_count'; end if;

    insert into public.haemo_results(user_id, mode, dilution, cells1, cells2, result1, result2, result_final, note)
    values (me, p_mode, p_dilution, p_cells1, p_cells2, p_result1, p_result2,
            coalesce(p_result_final, p_result1), nullif(left(coalesce(p_note, ''), 300), ''))
    returning id into new_id;
    return new_id;
end $fn$;

/* قائمة المحفوظات للطالب نفسه. */
create or replace function public.haemo_list(p_limit integer default 50)
returns jsonb language sql security definer set search_path to 'public' as $fn$
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'mode', r.mode, 'dilution', r.dilution,
        'cells1', r.cells1, 'cells2', r.cells2,
        'result1', r.result1, 'result2', r.result2, 'result_final', r.result_final,
        'note', r.note, 'created_at', r.created_at) order by r.created_at desc), '[]'::jsonb)
      from (select * from public.haemo_results
             where user_id = auth.uid()
             order by created_at desc
             limit greatest(1, least(coalesce(p_limit, 50), 200))) r;
$fn$;

create or replace function public.haemo_delete(p_id bigint)
returns boolean language plpgsql security definer set search_path to 'public' as $fn$
declare me uuid := auth.uid(); n int;
begin
    if me is null then raise exception 'auth_required'; end if;
    delete from public.haemo_results where id = p_id and user_id = me;
    get diagnostics n = row_count;
    return n > 0;
end $fn$;

revoke all on function public.haemo_save(text, numeric, integer, numeric, integer, numeric, numeric, text) from public;
revoke all on function public.haemo_list(integer) from public;
revoke all on function public.haemo_delete(bigint) from public;
grant execute on function public.haemo_save(text, numeric, integer, numeric, integer, numeric, numeric, text) to authenticated;
grant execute on function public.haemo_list(integer) to authenticated;
grant execute on function public.haemo_delete(bigint) to authenticated;
