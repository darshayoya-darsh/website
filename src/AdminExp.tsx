import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
import React from 'react';
import { listExpAdmin, setExpStatus, deleteExp, type ExpAdminRow } from './admin';

/* Super admin: moderate all experiences (pending, published, rejected). */
const ST_AR: Record<string, string> = { pending: 'Waiting for review', published: 'Published', rejected: 'Rejected' };
const ST_AR_AR: Record<string, string> = { pending: 'مستنية مراجعة', published: 'منشورة', rejected: 'مرفوضة' };

export function ExpAdmin() {
    const [rows, setRows] = React.useState<ExpAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'all' | 'pending' | 'published' | 'rejected'>('all');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const load = React.useCallback(() => listExpAdmin().then(setRows).catch(() => setErr(L('Could not load the experiences. Try again.', 'مش قادرين نحمل التجارب. جرّب تاني.'))), []);
    React.useEffect(() => { load(); }, [load]);
    const act = async (fn: () => Promise<void>, done: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); setOk(done); setConfirmDel(null); await load(); }
        catch { setErr(L(L('Could not carry out the action. Try again.','مش قادرين ننفذ الإجراء. جرّب تاني.'), 'مش قادرين ننفذ الإجراء. جرّب تاني.')); } finally { setBusy(false); }
    };
    const count = (s: string) => (rows || []).filter((r) => r.status === s).length;
    const needle = q.trim();
    const shown = (rows || []).filter((r) => (flt === 'all' || r.status === flt) && (!needle || r.title.includes(needle) || r.body.includes(needle) || r.field.includes(needle)));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Experiences', 'التجارب')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{L('Publishing appears immediately to every visitor. "Unpublish" turns it into rejected and it disappears from the public page.', 'النشر بيظهر لكل الزوار فورًا. «إلغاء النشر» بيرجّعه مرفوض وبيختفي من الصفحة العامة.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', L('All', 'الكل')], ['pending', `${L('Waiting for review', 'مستنية مراجعة')} (${count('pending')})`], ['published', `${L('Published', 'منشورة')} (${count('published')})`], ['rejected', `${L('Rejected', 'مرفوضة')} (${count('rejected')})`]] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={flt === k} className={`azu-btn azu-btn-sm ${flt === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt(k)}>{l}</button>)}
        </div>
        <input className="azu-input" type="search" dir="auto" placeholder={L('Search the title or text…', 'ابحث في العنوان أو النص…')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{L('No matching experiences.', 'مفيش تجارب مطابقة.')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta">{r.field} · {r.place} · {r.author_kind === 'graduate' ? 'Graduate' : 'Student'} · {ST_AR[r.status] || r.status}</span>
                {openId === r.id && <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</span>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)}>{openId === r.id ? 'Hide text' : 'Read'}</button>
                {r.status !== 'published' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'published'), L('The experience was published.', 'التجربة اتنشرت.'))}>{L('Publish', 'نشر')}</button>}
                {r.status === 'pending' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), L('Rejected.', 'اترفضت.'))}>{L('Reject', 'رفض')}</button>}
                {r.status === 'published' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), L('Unpublished.', 'اتلغى نشرها.'))}>{L('Unpublish', 'إلغاء النشر')}</button>}
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => deleteExp(r.id), L('The experience was deleted.', 'التجربة اتمسحت.'))}>{L('Confirm deletion', 'تأكيد المسح')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{L('Cancel', 'إلغاء')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{L('Delete', 'مسح')}</button>}
            </div>
        </div>)}
    </div>;
}
