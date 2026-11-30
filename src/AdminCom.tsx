import React from 'react';
import { fetchBoard, adminRemove, type Row } from './studyRace';

/* Super admin: moderate the study-race board (remove an offensive nickname). The database allows only the root admin. */
export function ComAdmin() {
    const [rows, setRows] = React.useState<Row[] | null>(null);
    const [period, setPeriod] = React.useState<'week' | 'all'>('all');
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);
    const load = React.useCallback(() => { setRows(null); setErr(''); fetchBoard(period).then(setRows).catch(() => setErr('تعذر تحميل اللوحة. أعد المحاولة.')); }, [period]);
    React.useEffect(() => { load(); }, [load]);
    const remove = async (nick: string) => {
        setBusy(true); setErr(''); setOk('');
        try { const n = await adminRemove(nick); setOk(n > 0 ? 'تم حذف الاسم من اللوحة.' : 'الاسم غير موجود.'); setConfirm(null); load(); }
        catch { setErr('تعذر الحذف. أعد المحاولة.'); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.nickname.toLowerCase().includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">المجتمع: سباق المذاكرة{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">احذف أي اسم مستعار غير لائق. صاحب الاسم يقدر يدخل السباق من جديد باسم آخر. اللوحة تعرض أعلى المشاركين.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', 'الإجمالي'], ['week', 'هذا الأسبوع']] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={period === k} className={`azu-btn azu-btn-sm ${period === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setPeriod(k)}>{l}</button>)}
        </div>
        <input className="azu-input" type="search" dir="rtl" placeholder="ابحث بالاسم المستعار…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">لحظات…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">لا توجد أسماء مطابقة.</p>}
        {shown.map((r) => <div key={r.rank + r.nickname} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.rank}. {r.nickname}</span>
                <span className="azu-admin-row-meta">{r.minutes} دقيقة</span>
            </div>
            <div className="azu-admin-row-actions">
                {confirm === r.nickname
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r.nickname)}>تأكيد الحذف</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>إلغاء</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.nickname)}>حذف من اللوحة</button>}
            </div>
        </div>)}
    </div>;
}
