import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { suggListAdmin, suggSetStatus, suggSaveNotes, suggSetArchived, suggDelete, suggImageUrl, SUGG_CAT_AR, SUGG_STATUS_AR, type SuggRow, type SuggStatus, type SuggCategory } from './sugg';
import { humanErr } from './errs';

/* لوحة Suggestion box — سوبر أدمن فقط (RLS يفرض ذلك أيضًا). */

const STATUS_FLOW: SuggStatus[] = ['received', 'reviewing', 'working', 'done', 'closed'];

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}

export function SuggAdmin() {
    /* Built inside the component so a language switch re-renders the labels. */
    const CAT_TXT: Record<SuggCategory, string> = { suggestion: tr('adm.t.cat_suggestion'), complaint: tr('adm.t.cat_complaint'), technical: tr('adm.t.cat_technical'), inquiry: tr('adm.t.cat_inquiry'), praise: tr('adm.t.cat_praise') };
    const ST_TXT: Record<SuggStatus, string> = { received: tr('adm.t.st_received'), reviewing: tr('adm.t.st_reviewing'), working: tr('adm.t.st_working'), done: tr('adm.t.st_done'), closed: tr('adm.t.st_closed') };
    const [rows, setRows] = React.useState<SuggRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'all' | SuggStatus>('all');
    const [cat, setCat] = React.useState<'all' | SuggCategory>('all');
    const [q, setQ] = React.useState('');
    const [showArchived, setShowArchived] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [notes, setNotes] = React.useState('');
    const [imgUrl, setImgUrl] = React.useState('');
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);

    const load = React.useCallback(() => suggListAdmin().then(setRows).catch(() => setErr(tr('adm.t.suggest_load_err'))), []);
    React.useEffect(() => { load(); }, [load]);
    React.useEffect(() => () => { if (imgUrl) URL.revokeObjectURL(imgUrl); }, [imgUrl]);

    const act = async (fn: () => Promise<void>, done: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); setOk(done); setConfirmDel(null); await load(); }
        catch (e) { setErr(humanErr(e, tr('adm.t.could_not_carry_out_the_action_try_again'))); }
        finally { setBusy(false); }
    };

    const open = async (r: SuggRow) => {
        if (openId === r.id) { setOpenId(null); if (imgUrl) { URL.revokeObjectURL(imgUrl); setImgUrl(''); } return; }
        setOpenId(r.id); setNotes(r.admin_notes || '');
        if (imgUrl) { URL.revokeObjectURL(imgUrl); setImgUrl(''); }
        if (r.attachment_key) { try { setImgUrl(await suggImageUrl(r.attachment_key)); } catch { /* attachment unavailable */ } }
    };

    const count = (s: SuggStatus) => (rows || []).filter((r) => r.status === s && !r.archived).length;
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) =>
        (showArchived ? r.archived : !r.archived) &&
        (flt === 'all' || r.status === flt) &&
        (cat === 'all' || r.category === cat) &&
        (!needle || r.ref.toLowerCase().includes(needle) || r.title.toLowerCase().includes(needle)));
    const total = (rows || []).filter((r) => !r.archived).length;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.suggestion_box')}{rows ? ` (${total})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.for_the_super_admin_only_replies_to_suggesters_are_sent_manu')}</p>
        {rows && <p className="azu-admin-note">{tr('adm.t.statistics')}: {tr('adm.t.received')} {count('received')} · {tr('adm.t.under_review')} {count('reviewing')} · {tr('adm.t.in_progress')} {count('working')} · {tr('adm.t.done')} {count('done')} · {tr('adm.t.closed')} {count('closed')} · {tr('adm.t.archived')} {(rows || []).filter((r) => r.archived).length}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', `${tr('adm.t.all')} (${total})`], ...STATUS_FLOW.map((s) => [s, `${ST_TXT[s]} (${count(s)})`] as const)] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={flt === k} className={`azu-btn azu-btn-sm ${flt === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt(k as 'all' | SuggStatus)}>{l}</button>)}
        </div>
        <div className="azu-admin-grid">
            <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_reference_number_or_title')} value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="azu-input" value={cat} onChange={(e) => setCat(e.target.value as 'all' | SuggCategory)}>
                <option value="all">{tr('adm.t.all_types')}</option>
                {(Object.keys(SUGG_CAT_AR) as SuggCategory[]).map((c) => <option key={c} value={c}>{CAT_TXT[c]}</option>)}
            </select>
        </div>
        <label className="azu-admin-note" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> {tr('adm.t.show_archived')}
        </label>
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_matching_suggestions')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.ref}</span>
                <span className="azu-admin-row-meta">{CAT_TXT[r.category] || r.category} · {r.target_section} · {ST_TXT[r.status] || r.status} · {fmtDate(r.created_at)}</span>
                {openId === r.id && <div dir="auto" style={{ display: 'grid', gap: 8 }}>
                    <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.description}</span>
                    <span className="azu-admin-row-meta">Name: {r.contact_name} · Email: <span dir="ltr">{r.contact_email}</span></span>
                    {r.attachment_key && (imgUrl
                        ? <a href={imgUrl} target="_blank" rel="noopener noreferrer"><img src={imgUrl} alt={tr('adm.t.suggestion_attachment')} style={{ maxWidth: '100%', borderRadius: 8 }} /></a>
                        : <span className="azu-admin-row-meta">{tr('adm.t.opening_the_attachment')}</span>)}
                    <label className="azu-field">{tr('adm.t.internal_admin_notes')}<textarea className="azu-input" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSaveNotes(r.id, notes.trim()), tr('adm.t.the_notes_were_saved'))}>{tr('adm.t.save_notes')}</button>
                    </div>
                </div>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(r)}>{openId === r.id ? tr('adm.t.hide') : tr('adm.t.details')}</button>
                {r.status === 'received' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'reviewing'), 'is now under review.')}>{tr('adm.t.start_review')}</button>}
                {r.status === 'reviewing' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'working'), 'is now in progress.')}>{tr('adm.t.start_work')}</button>}
                {r.status === 'working' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'done'), tr('adm.t.done'))}>{tr('adm.t.mark_done')}</button>}
                {(r.status === 'received' || r.status === 'reviewing') && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'closed'), tr('adm.t.the_request_was_closed'))}>{tr('adm.t.close')}</button>}
                {!r.archived && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetArchived(r.id, true), tr('adm.t.archived'))}>{tr('adm.t.archive')}</button>}
                {r.archived && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetArchived(r.id, false), tr('adm.t.unarchived'))}>{tr('adm.t.unarchive')}</button>}
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => suggDelete(r.id), tr('adm.t.the_suggestion_was_permanently_deleted'))}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}
