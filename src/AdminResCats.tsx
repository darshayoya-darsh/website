import React from 'react';
import { Icon } from './Icon';
import { resCatsList, resCatAdd, resCatUpdate, resCatDelete, resCatHasFiles, type ResCatRow } from './admin';
import { loadResCats } from './resStore';

/* Icons the super admin can pick for a category (all exist in the Icon set). */
const ICON_OPTIONS: [string, string][] = [
    ['books', 'كتب'], ['cap', 'تخرج'], ['target', 'هدف'], ['landmark', 'مبنى'], ['journal', 'مذكرة'],
    ['flask', 'معمل'], ['atom', 'ذرة'], ['microscope', 'ميكروسكوب'], ['brain', 'عقل'], ['globe', 'كرة أرضية'],
    ['download', 'Download'], ['briefcase', 'حقيبة'], ['clock', 'ساعة'], ['calc', 'آلة حاسبة'], ['database', 'قاعدة بيانات'],
    ['leaf', 'ورقة'], ['rock', 'صخرة'], ['planet', 'كوكب'], ['dna', 'DNA'], ['paw', 'حيوان'], ['sigma', 'رياضيات'], ['code', 'كود'], ['chip', 'شريحة'], ['cloud', 'سحابة'],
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
        resCatsList().then(setRows).catch(() => setErr('تعذر تحميل الفئات. أعد المحاولة.'));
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
            if (await resCatHasFiles(id)) { setErr('لا يمكن حذف هذه الفئة لأن عليها ملفات مرفوعة. انقل الملفات أو احذفها أولًا.'); setConfirm(null); }
            else setConfirm(id);
        } catch { setErr('تعذر فحص ملفات الفئة. أعد المحاولة.'); }
        finally { setBusy(false); }
    };

    const saveAdd = () => {
        if (!add) return;
        const ar = add.ar.trim();
        if (!ar) { setErr('اكتب اسم الفئة.'); return; }
        if ((rows || []).some((r) => r.ar.trim() === ar)) { setErr('يوجد فئة بهذا الاسم بالفعل.'); return; }
        const id = 'cat' + Date.now().toString(36);
        const pos = Math.max(-1, ...(rows || []).map((r) => r.pos)) + 1;
        void run(() => resCatAdd({ id, ar, icon: add.icon, pos }), 'تمت إضافة الفئة.');
    };

    const iconSel = (v: string, on: (x: string) => void) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)} aria-label="الأيقونة">
            {ICON_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">فئات ملفات المواد{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">الفئات اللي بتظهر جوه صفحة كل مادة (كتاب الكلية، السلايدات، المحاضرات، الامتحانات…). الإضافة وإعادة التسمية بتظهر على الموقع كله فورًا. الفئة اللي عليها ملفات مش بتتحذف.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={60} placeholder="اسم الفئة" value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                    {iconSel(edit.icon, (x) => setEdit({ ...edit, icon: x }))}
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.ar.trim()} onClick={() => run(() => resCatUpdate(r.id, { ar: edit.ar.trim(), icon: edit.icon }), 'تم الحفظ.')}>Save</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                    </div>
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title"><Icon name={r.icon} size={16} /> {r.ar}</span>
                        <span className="azu-admin-row-meta">{r.id}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, ar: r.ar, icon: r.icon })}>إعادة تسمية</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => resCatDelete(r.id), 'تم حذف الفئة.')}>Confirm deletion</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => void tryDelete(r.id)}>Delete</button>}
                    </div>
                </>}
        </div>)}
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ ar: '', icon: 'books' })}>إضافة فئة جديدة</button>
        </div>}
        {add && <div className="azu-admin-track">
            <p className="azu-admin-term-head">فئة جديدة</p>
            <input className="azu-input" dir="auto" maxLength={60} placeholder="اسم الفئة (مثال: ملخصات)" value={add.ar} onChange={(e) => setAdd({ ...add, ar: e.target.value })} />
            {iconSel(add.icon, (x) => setAdd({ ...add, icon: x }))}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>Add</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>Cancel</button>
            </div>
        </div>}
    </div>;
}
