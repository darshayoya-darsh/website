/* حفظ نتائج عدّ خلايا الدم على الحساب — كل النداءات على السيرفر، والصفوف محمية
   بسياسة «صاحب الصف بس» في قاعدة البيانات. */
import { rpc } from '../api';

export type HaemoMode = 'rbc' | 'wbc' | 'plt';

export type HaemoRow = {
    id: number;
    mode: HaemoMode;
    squares: number;
    dilution: number;
    cells1: number;
    cells2: number | null;
    result1: number;
    result2: number | null;
    result_final: number;
    note: string | null;
    created_at: string;
};

export type HaemoSaveInput = {
    mode: HaemoMode;
    squares: number;
    dilution: number;
    cells1: number;
    result1: number;
    cells2?: number | null;
    result2?: number | null;
    resultFinal: number;
    note?: string | null;
};

export const saveHaemo = (v: HaemoSaveInput) => rpc<number>('haemo_save', {
    p_mode: v.mode,
    p_squares: v.squares,
    p_dilution: v.dilution,
    p_cells1: v.cells1,
    p_result1: v.result1,
    p_cells2: v.cells2 ?? null,
    p_result2: v.result2 ?? null,
    p_result_final: v.resultFinal,
    p_note: v.note ?? null,
});

export const listHaemo = () => rpc<HaemoRow[]>('haemo_list', { p_limit: 100 });
export const deleteHaemo = (id: number) => rpc<boolean>('haemo_delete', { p_id: id });
