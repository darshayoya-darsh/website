import React from 'react';
import { t as tr } from './i18n';
import { adminBoard, adminRemoveUser, type AdminBoardRow } from './studyRace';

/* Super admin: moderate the study-race board (remove an offensive nickname). The database allows only the root admin. */
export function ComAdmin() {
    const [rows, setRows] = React.useState<AdminBoardRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);
    const load = React.useCallback(() => { setRows(null); setErr(''); adminBoard().then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_board_try_again'))); }, []);
    React.useEffect(() => { load(); }, [load]);
    const remove = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try { const n = await adminRemoveUser(id); setOk(n > 0 ? tr('adm.t.the_name_was_removed_from_the_board') : 'The name does not exist.'); setConfirm(null); load(); }
        catch { setErr(tr('adm.t.could_not_delete_try_again')); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.community_study_race')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.the_list_has_every_participant_under_their_account_name_remo')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_nickname')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_matching_names')}</p>}
        {shown.map((r) => <div key={r.user_id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.name}</span>
                <span className="azu-admin-row-meta">{r.total_minutes} minutes (total)</span>
            </div>
            <div className="azu-admin-row-actions">
                {confirm === r.user_id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r.user_id)}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.user_id)}>{tr('adm.t.remove_from_board')}</button>}
            </div>
        </div>)}
    </div>;
}
