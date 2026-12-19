/* اختيار عدد المربعات المعدودة في المربع الأوسط: ٥ (القياسي، ٠.٠٢ ميكرولتر) أو ٢٥ (٠.١ ميكرولتر)،
   وللأركان الأربعة في وضع كرات الدم البيضاء = ٤ (٠.٤ ميكرولتر). العمود بيتحفظ مع كل نتيجة
   عشان التقرير يقول الطريقة والحجم اللي اتحسبوا بيهم. */

alter table public.haemo_results add column if not exists squares integer not null default 5;
alter table public.haemo_results drop constraint if exists haemo_results_squares_check;
alter table public.haemo_results add constraint haemo_results_squares_check check (squares in (4, 5, 25));

drop function if exists public.haemo_save(text, numeric, integer, numeric, integer, numeric, numeric, text);

create or replace function public.haemo_save(
    p_mode text,
    p_squares integer,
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
    if p_squares is null or p_squares not in (4, 5, 25) then raise exception 'bad_squares'; end if;
    if (p_mode = 'wbc') <> (p_squares = 4) then raise exception 'squares_mode_mismatch'; end if;
    if p_dilution is null or p_dilution < 1 then raise exception 'dilution_required'; end if;
    if p_cells1 is null or p_cells1 <= 0 or p_result1 is null or p_result1 <= 0 then raise exception 'count_required'; end if;
    if p_cells2 is not null and (p_cells2 <= 0 or p_result2 is null or p_result2 <= 0) then raise exception 'bad_second_count'; end if;

    insert into public.haemo_results(user_id, mode, squares, dilution, cells1, cells2, result1, result2, result_final, note)
    values (me, p_mode, p_squares, p_dilution, p_cells1, p_cells2, p_result1, p_result2,
            coalesce(p_result_final, p_result1), nullif(left(coalesce(p_note, ''), 300), ''))
    returning id into new_id;
    return new_id;
end $fn$;

create or replace function public.haemo_list(p_limit integer default 50)
returns jsonb language sql security definer set search_path to 'public' as $fn$
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'mode', r.mode, 'squares', r.squares, 'dilution', r.dilution,
        'cells1', r.cells1, 'cells2', r.cells2,
        'result1', r.result1, 'result2', r.result2, 'result_final', r.result_final,
        'note', r.note, 'created_at', r.created_at) order by r.created_at desc), '[]'::jsonb)
      from (select * from public.haemo_results
             where user_id = auth.uid()
             order by created_at desc
             limit greatest(1, least(coalesce(p_limit, 50), 200))) r;
$fn$;

revoke all on function public.haemo_save(text, integer, numeric, integer, numeric, integer, numeric, numeric, text) from public;
grant execute on function public.haemo_save(text, integer, numeric, integer, numeric, integer, numeric, numeric, text) to authenticated;
