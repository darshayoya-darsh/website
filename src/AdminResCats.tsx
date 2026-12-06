import React from 'react';
import { Icon } from './Icon';
import { resCatsList, resCatAdd, resCatUpdate, resCatDelete, resCatHasFiles, type ResCatRow } from './admin';
import { loadResCats } from './resStore';

/* Icons the super admin can pick for a category (all exist in the Icon set). */
const ICON_OPTIONS: [string, string][] = [
    ['books', 'Books'], ['cap', 'Graduation'], ['target', 'Target'], ['landmark', 'Building'], ['journal', 'Notes'],
    ['flask', 'Lab'], ['atom', 'Atom'], ['microscope', 'Microscope'], ['brain', 'Brain'], ['globe', 'Globe'],
    ['download', 'Download'], ['briefcase', 'Briefcase'], ['clock', 'Clock'], ['calc', 'Calculator'], ['database', 'Database'],
    ['leaf', 'Leaf'], ['rock', 'Rock'], ['planet', 'Planet'], ['dna', 'DNA'], ['paw', 'Animal'], ['sigma', 'Maths'], ['code', 'Code'], ['chip', 'Slide'], ['cloud', 'Cloud'],
];

/* Super admin: manage the resource categories shown inside every course page. Site-wide, stored in the database. */
export function ResCatsAdmin() {
    const [rows, setRows] = React.useState<ResCatRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [edit, setEdit] = React.useState<{ id: string; ar: string; icon: string } | null>(null);
    const [add, setAdd] = React.useState<{ ar: string; icon: string } | null>(null);
    const [confirm, setConfirm] = React.useState<string | null>(null);

    const load = React.useCallback(() => {
        setRows(null); setErr('');
        resCatsList().then(setRows).catch(() => setErr('Could not load the categories. Try again.'));
    }, []);
    React.useEffect(() => { load(); setEdit(null); setAdd(null); setConfirm(null); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); await loadResCats(true); setOk(msg); setEdit(null); setAdd(null); setConfirm(null); load(); }
        catch { setErr('Could not save. Try again.'); load(); }
        finally { setBusy(false); }
    };

    const tryDelete = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try {
            if (await resCatHasFiles(id)) { setErr('This category cannot be deleted because it has uploaded files. Move or delete the files first.'); setConfirm(null); }
            else setConfirm(id);
        } catch { setErr('Could not check the category files. Try again.'); }
        finally { setBusy(false); }
    };

    const saveAdd = () => {
        if (!add) return;
        const ar = add.ar.trim();
        if (!ar) { setErr('Enter the category name.'); return; }
        if ((rows || []).some((r) => r.ar.trim() === ar)) { setErr('A category with this name already exists.'); return; }
        const id = 'cat' + Date.now().toString(36);
        const pos = Math.max(-1, ...(rows || []).map((r) => r.pos)) + 1;
        void run(() => resCatAdd({ id, ar, icon: add.icon, pos }), 'The category was added.');
    };

    const iconSel = (v: string, on: (x: string) => void) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)} aria-label="Icon">
            {ICON_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">Course file categories{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">The categories shown inside each course page (faculty book, slides, lectures, exams…). Adding and renaming appear across the site immediately. A category with files on it is not deleted.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={60} placeholder="Category name" value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                    {iconSel(edit.icon, (x) => setEdit({ ...edit, icon: x }))}
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.ar.trim()} onClick={() => run(() => resCatUpdate(r.id, { ar: edit.ar.trim(), icon: edit.icon }), 'Saved.')}>Save</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                    </div>
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title"><Icon name={r.icon} size={16} /> {r.ar}</span>
                        <span className="azu-admin-row-meta">{r.id}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, ar: r.ar, icon: r.icon })}>Rename</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => resCatDelete(r.id), 'The category was deleted.')}>Confirm deletion</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => void tryDelete(r.id)}>Delete</button>}
                    </div>
                </>}
        </div>)}
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ ar: '', icon: 'books' })}>Add New category</button>
        </div>}
        {add && <div className="azu-admin-track">
            <p className="azu-admin-term-head">New category</p>
            <input className="azu-input" dir="auto" maxLength={60} placeholder="Category name (example: summaries)" value={add.ar} onChange={(e) => setAdd({ ...add, ar: e.target.value })} />
            {iconSel(add.icon, (x) => setAdd({ ...add, icon: x }))}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>Add</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>Cancel</button>
            </div>
        </div>}
    </div>;
}
