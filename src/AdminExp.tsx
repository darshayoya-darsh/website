import React from 'react';
import { listExpAdmin, setExpStatus, deleteExp, type ExpAdminRow } from './admin';

/* Super admin: moderate all experiences (pending, published, rejected). */
const ST_AR: Record<string, string> = { pending: 'بانتظار المراجعة', published: 'Published', rejected: 'مرفوضة' };

export function ExpAdmin() {
    const [rows, setRows] = React.useState<ExpAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'all' | 'pending' | 'published' | 'rejected'>('all');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const load = React.useCallback(() => listExpAdmin().then(setRows).catch(() => setErr('تعذر تحميل التجارب. أعد المحاولة.')), []);
    React.useEffect(() => { load(); }, [load]);
    const act = async (fn: () => Promise<void>, done: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); setOk(done); setConfirmDel(null); await load(); }
        catch { setErr('تعذر تنفيذ الإجراء. أعد المحاولة.'); } finally { setBusy(false); }
    };
    const count = (s: string) => (rows || []).filter((r) => r.status === s).length;
    const needle = q.trim();
    const shown = (rows || []).filter((r) => (flt === 'all' || r.status === flt) && (!needle || r.title.includes(needle) || r.body.includes(needle) || r.field.includes(needle)));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">التجارب والخبرات{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">النشر يظهر فورًا لكل الزوار. "إيقاف النشر" يحوّلها إلى مرفوضة وتختفي من الصفحة العامة.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', 'All'], ['pending', `بانتظار المراجعة (${count('pending')})`], ['published', `منشورة (${count('published')})`], ['rejected', `مرفوضة (${count('rejected')})`]] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={flt === k} className={`azu-btn azu-btn-sm ${flt === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt(k)}>{l}</button>)}
        </div>
        <input className="azu-input" type="search" dir="auto" placeholder="ابحث في العنوان أو النص…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">لا توجد تجارب مطابقة.</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta">{r.field} · {r.place} · {r.author_kind === 'graduate' ? 'خريج' : 'طالب'} · {ST_AR[r.status] || r.status}</span>
                {openId === r.id && <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</span>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)}>{openId === r.id ? 'إخفاء النص' : 'قراءة'}</button>
                {r.status !== 'published' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'published'), 'اتنشرت التجربة.')}>Publish</button>}
                {r.status === 'pending' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), 'تم الرفض.')}>Reject</button>}
                {r.status === 'published' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), 'تم إيقاف النشر.')}>إيقاف النشر</button>}
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => deleteExp(r.id), 'تم حذف التجربة.')}>Confirm deletion</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>Cancel</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>Delete</button>}
            </div>
        </div>)}
    </div>;
}
