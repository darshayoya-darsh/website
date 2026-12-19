import React from 'react';
import { adminBoard, adminRemoveUser, type AdminBoardRow } from './studyRace';
import { isRoot } from './admin';
import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
/* البورد ده للمالك بس (القاعدة بتتحقق). لو الحساب مش مالك، نقولها له بصراحة بدل «مش قادرين نحمل». */
const isPerm = (e: unknown) => /للسوبر أدمن فقط|forbidden|permission|42501/i.test(String((e as Error)?.message || ''));

/* Super admin: moderate the study-race board (remove an offensive nickname). The database allows only the root admin. */
export function ComAdmin() {
    const [rows, setRows] = React.useState<AdminBoardRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);
    /* بنسأل is_root الأول: غير المالك بياخد نفس الرسالة من غير طلب فاشل (403) في الشبكة. */
    const load = React.useCallback(async () => {
        setRows(null); setErr('');
        if (!(await isRoot())) { setErr(L('This board is for the owner account only.', 'اللوحة دي للمالك بس.')); return; }
        adminBoard().then(setRows).catch((e) => setErr(isPerm(e) ? L('This board is for the owner account only.', 'اللوحة دي للمالك بس.') : L('Could not load the board. Try again.', 'مش قادرين نحمل اللوحة. جرّب تاني.')));
    }, []);
    React.useEffect(() => { void load(); }, [load]);
    const remove = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try { const n = await adminRemoveUser(id); setOk(n > 0 ? L('The name was removed from the board.', 'الاسم اتمسح من اللوحة.') : L('The name does not exist.', 'الاسم مش موجود.')); setConfirm(null); load(); }
        catch (e) { setErr(isPerm(e) ? L('This board is for the owner account only.', 'اللوحة دي للمالك بس.') : L('Could not delete. Try again.', 'مش قادرين نمسح. جرّب تاني.')); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Community: study race (real names)', 'المجتمع: سباق الدراسة (أسماء حقيقية)')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{L('The list has every participant under their account name. Removing a participant deletes their minutes from the board, and they can join again. For offensive names, change the name from the account itself or remove the participant.', 'القائمة فيها كل المشاركين باسم الحساب. مسح مشارك بيشيل دقايقه من اللوحة، وممكن ينضم تاني. للأسماء المسيئة، غيّر الاسم من الحساب نفسه أو امسح المشارك.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <input className="azu-input" type="search" dir="auto" placeholder={L('Search by nickname…', 'ابحث بالاسم…')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{L('No matching names.', 'مفيش أسماء مطابقة.')}</p>}
        {shown.map((r) => <div key={r.user_id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.name}</span>
                <span className="azu-admin-row-meta">{r.total_minutes} {L('minutes (total)', 'دقيقة (الإجمالي)')}</span>
            </div>
            <div className="azu-admin-row-actions">
                {confirm === r.user_id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r.user_id)}>{L('Confirm deletion', 'تأكيد المسح')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{L('Cancel', 'إلغاء')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.user_id)}>{L('Remove from board', 'شيله من اللوحة')}</button>}
            </div>
        </div>)}
    </div>;
}
