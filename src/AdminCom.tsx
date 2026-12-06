import React from 'react';
import { adminBoard, adminRemoveUser, type AdminBoardRow } from './studyRace';

/* Super admin: moderate the study-race board (remove an offensive nickname). The database allows only the root admin. */
export function ComAdmin() {
    const [rows, setRows] = React.useState<AdminBoardRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);
    const load = React.useCallback(() => { setRows(null); setErr(''); adminBoard().then(setRows).catch(() => setErr('Could not load the board. Try again.')); }, []);
    React.useEffect(() => { load(); }, [load]);
    const remove = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try { const n = await adminRemoveUser(id); setOk(n > 0 ? 'The name was removed from the board.' : 'The name does not exist.'); setConfirm(null); load(); }
        catch { setErr('Could not delete. Try again.'); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">Community: study race (real names){rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">The list has every participant under their account name. Removing a participant deletes their minutes from the board, and they can join again. For offensive names, change the name from the account itself or remove the participant.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <input className="azu-input" type="search" dir="auto" placeholder="Search by nickname…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">No matching names.</p>}
        {shown.map((r) => <div key={r.user_id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.name}</span>
                <span className="azu-admin-row-meta">{r.total_minutes} minutes (total)</span>
            </div>
            <div className="azu-admin-row-actions">
                {confirm === r.user_id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r.user_id)}>Confirm deletion</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>Cancel</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.user_id)}>Remove from board</button>}
            </div>
        </div>)}
    </div>;
}
