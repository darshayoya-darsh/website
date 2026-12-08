import React from 'react';
import { t as tr } from './i18n';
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
        resCatsList().then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_categories_try_again')));
    }, []);
    React.useEffect(() => { load(); setEdit(null); setAdd(null); setConfirm(null); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); await loadResCats(true); setOk(msg); setEdit(null); setAdd(null); setConfirm(null); load(); }
        catch { setErr(tr('adm.t.could_not_save_try_again')); load(); }
        finally { setBusy(false); }
    };

    const tryDelete = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try {
            if (await resCatHasFiles(id)) { setErr(tr('adm.t.this_category_cannot_be_deleted_because_it_has_uploaded_file')); setConfirm(null); }
            else setConfirm(id);
        } catch { setErr(tr('adm.t.could_not_check_the_category_files_try_again')); }
        finally { setBusy(false); }
    };

    const saveAdd = () => {
        if (!add) return;
        const ar = add.ar.trim();
        if (!ar) { setErr(tr('adm.t.enter_the_category_name')); return; }
        if ((rows || []).some((r) => r.ar.trim() === ar)) { setErr(tr('adm.t.a_category_with_this_name_already_exists')); return; }
        const id = 'cat' + Date.now().toString(36);
        const pos = Math.max(-1, ...(rows || []).map((r) => r.pos)) + 1;
        void run(() => resCatAdd({ id, ar, icon: add.icon, pos }), tr('adm.t.category_added'));
    };

    const iconSel = (v: string, on: (x: string) => void) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)} aria-label={tr('adm.t.icon')}>
            {ICON_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.course_file_categories')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.the_categories_shown_inside_each_course_page_faculty_book_sl')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={60} placeholder={tr('adm.t.category_name')} value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                    {iconSel(edit.icon, (x) => setEdit({ ...edit, icon: x }))}
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.ar.trim()} onClick={() => run(() => resCatUpdate(r.id, { ar: edit.ar.trim(), icon: edit.icon }), tr('adm.t.saved_toast'))}>{tr('adm.t.save')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{tr('adm.t.cancel')}</button>
                    </div>
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title"><Icon name={r.icon} size={16} /> {r.ar}</span>
                        <span className="azu-admin-row-meta">{r.id}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, ar: r.ar, icon: r.icon })}>{tr('adm.t.rename')}</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => resCatDelete(r.id), tr('adm.t.the_category_was_deleted'))}>{tr('adm.t.confirm_deletion')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{tr('adm.t.cancel')}</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => void tryDelete(r.id)}>{tr('adm.t.delete')}</button>}
                    </div>
                </>}
        </div>)}
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ ar: '', icon: 'books' })}>{tr('adm.t.add_new_category')}</button>
        </div>}
        {add && <div className="azu-admin-track">
            <p className="azu-admin-term-head">{tr('adm.t.new_category')}</p>
            <input className="azu-input" dir="auto" maxLength={60} placeholder={tr('adm.t.category_name_example_summaries')} value={add.ar} onChange={(e) => setAdd({ ...add, ar: e.target.value })} />
            {iconSel(add.icon, (x) => setAdd({ ...add, icon: x }))}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>{tr('adm.t.add')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>{tr('adm.t.cancel')}</button>
            </div>
        </div>}
    </div>;
}
