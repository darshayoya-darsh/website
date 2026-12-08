import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { msgList, msgSetRead, msgDelete, type MsgRow } from './msg';

/* Messages from the Contact and Report forms. Super admin only (RLS enforces it too). */

const KIND_LABEL: Record<string, string> = { contact: 'Contact', report: 'Problem report', suggestion: 'Suggestion' };

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString(dateLoc(), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}
const firstLine = (s: string) => (s.split('\n').find((l) => l.trim()) || '').trim().slice(0, 90);

export function MessagesAdmin() {
    const [rows, setRows] = React.useState<MsgRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);

    const load = React.useCallback(() => msgList().then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_messages_try_again'))), []);
    React.useEffect(() => { load(); }, [load]);

    const act = async (fn: () => Promise<void>) => {
        setBusy(true); setErr('');
        try { await fn(); setConfirmDel(null); await load(); }
        catch { setErr(tr('adm.t.could_not_carry_out_the_action_try_again')); }
        finally { setBusy(false); }
    };
    const open = (r: MsgRow) => {
        if (openId === r.id) { setOpenId(null); return; }
        setOpenId(r.id);
        if (!r.read_at) msgSetRead(r.id, true).then(load).catch(() => { /* leave unread */ });
    };
    const unread = (rows || []).filter((r) => !r.read_at).length;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.messages')}{rows ? ` (${rows.length}${unread ? `, ${unread} ${tr('adm.t.unread_count')}` : ''})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.messages_sent_from_the_contact_and_report_pages_for_the_supe')}</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_messages_yet')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{!r.read_at && <strong>{tr('adm.t.new')} </strong>}{firstLine(r.body) || tr('adm.t.empty')}</span>
                <span className="azu-admin-row-meta" dir="auto">{fmtDate(r.created_at)} · {KIND_LABEL[r.kind] || r.kind} · {r.name}</span>
                {openId === r.id && <div dir="auto" style={{ display: 'grid', gap: 8 }}>
                    <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</span>
                    {r.subject && <span className="azu-admin-row-meta">{tr('adm.t.subject')}: {r.subject}</span>}
                    <span className="azu-admin-row-meta">{tr('adm.t.name')}: {r.name}{r.email ? <> · الإيميل: <span dir="ltr">{r.email}</span></> : null}{r.phone ? <> · الموبايل: <span dir="ltr">{r.phone}</span></> : null}</span>
                    {r.page && <span className="azu-admin-row-meta" dir="ltr">{tr('adm.t.page')}: {r.page}</span>}
                </div>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(r)}>{openId === r.id ? tr('adm.t.hide') : tr('adm.t.open')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => msgSetRead(r.id, !r.read_at))}>{r.read_at ? tr('adm.t.mark_unread') : tr('adm.t.mark_read')}</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => msgDelete(r.id))}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}
