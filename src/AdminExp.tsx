import React from 'react';
import { t as tr } from './i18n';
import { listExpAdmin, setExpStatus, deleteExp, type ExpAdminRow } from './admin';

/* Super admin: moderate all experiences (pending, published, rejected). */
const stLabel = (s: string) => s === 'pending' ? tr('adm.t.waiting_for_review') : s === 'published' ? tr('adm.t.published') : s === 'rejected' ? tr('adm.t.rejected') : s;

export function ExpAdmin() {
    const [rows, setRows] = React.useState<ExpAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'all' | 'pending' | 'published' | 'rejected'>('all');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const load = React.useCallback(() => listExpAdmin().then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_experiences_try_again'))), []);
    React.useEffect(() => { load(); }, [load]);
    const act = async (fn: () => Promise<void>, done: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); setOk(done); setConfirmDel(null); await load(); }
        catch { setErr(tr('adm.t.could_not_carry_out_the_action_try_again')); } finally { setBusy(false); }
    };
    const count = (s: string) => (rows || []).filter((r) => r.status === s).length;
    const needle = q.trim();
    const shown = (rows || []).filter((r) => (flt === 'all' || r.status === flt) && (!needle || r.title.includes(needle) || r.body.includes(needle) || r.field.includes(needle)));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.experiences')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.publishing_appears_immediately_to_every_visitor_unpublish_tu')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', tr('adm.t.all')], ['pending', `${tr('adm.t.waiting_for_review')} (${count('pending')})`], ['published', `${tr('adm.t.published')} (${count('published')})`], ['rejected', `${tr('adm.t.rejected')} (${count('rejected')})`]] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={flt === k} className={`azu-btn azu-btn-sm ${flt === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt(k)}>{l}</button>)}
        </div>
        <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_the_title_or_text')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_matching_experiences')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta">{r.field} · {r.place} · {r.author_kind === 'graduate' ? tr('adm.t.graduate') : tr('adm.t.student')} · {stLabel(r.status)}</span>
                {openId === r.id && <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</span>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)}>{openId === r.id ? tr('adm.t.hide_text') : tr('adm.t.read')}</button>
                {r.status !== 'published' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'published'), tr('adm.t.the_experience_was_published'))}>{tr('adm.t.publish')}</button>}
                {r.status === 'pending' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), tr('adm.t.rejected'))}>{tr('adm.t.reject')}</button>}
                {r.status === 'published' && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => setExpStatus(r.id, 'rejected'), tr('adm.t.unpublished'))}>{tr('adm.t.unpublish')}</button>}
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => deleteExp(r.id), tr('adm.t.the_experience_was_deleted'))}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}
