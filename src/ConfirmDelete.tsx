import React from 'react';
import { pickLang } from './labels';

/* تأكيد المسح لازم يسمّي الصف اللي هيتمسح. زر «تأكيد المسح» لوحده مش بيقول
   للمشرف هو بيمسح إيه، ولو الصفوف اتحركت أو اتغير ترتيبها بين الفتح والتأكيد
   الغلط بيعدي من غير ما حد ياخد باله. الاسم هو اللي بيمنع الغلط، مش الرقم. */
export function ConfirmDelete({ name, busy, onConfirm, onCancel }: {
    name: string;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return <>
        <span className="azu-confirm-what" dir="auto">
            {pickLang('Deleting', 'هتحذف')}: <strong>{name}</strong>
        </span>
        <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={onConfirm}>
            {pickLang('Confirm deletion', 'تأكيد المسح')}
        </button>
        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={onCancel}>
            {pickLang('Cancel', 'إلغاء')}
        </button>
    </>;
}
