import React from 'react';
import { Icon } from './Icon';
import { resCatsList, resCatAdd, resCatUpdate, resCatDelete, resCatHasFiles, type ResCatRow } from './admin';
import { loadResCats } from './resStore';
import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);

/* Icons the super admin can pick for a category (all exist in the Icon set). */
const ICON_OPTIONS: [string, string, string][] = [
    ['books', 'Books', 'كتب'], ['cap', 'Graduation', 'تخرج'], ['target', 'Target', 'هدف'], ['landmark', 'Building', 'مبنى'], ['journal', 'Notes', 'ملاحظات'],
    ['flask', 'Lab', 'معمل'], ['atom', 'Atom', 'ذرة'], ['microscope', 'Microscope', 'ميكروسكوب'], ['brain', 'Brain', 'مخ'], ['globe', 'Globe', 'كرة أرضية'],
    ['download', 'Download', 'تحميل'], ['briefcase', 'Briefcase', 'حقيبة'], ['clock', 'Clock', 'ساعة'], ['calc', 'Calculator', 'آلة حاسبة'], ['database', 'Database', 'قاعدة بيانات'],
    ['leaf', 'Leaf', 'ورقة'], ['rock', 'Rock', 'صخر'], ['planet', 'Planet', 'كوكب'], ['dna', 'DNA', 'DNA'], ['paw', 'Animal', 'حيوان'], ['sigma', 'Maths', 'رياضيات'], ['code', 'Code', 'كود'], ['chip', 'Slide', 'شريحة'], ['cloud', 'Cloud', 'سحابة'],
];

/* Super admin: manage the resource categories shown inside every course page. Site-wide, stored in the database. */
export function ResCatsAdmin() {
    const [rows, setRows] = React.useState<ResCatRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [edit, setEdit] = React.useState<{ id: string; ar: string; en: string; icon: string } | null>(null);
    const [add, setAdd] = React.useState<{ ar: string; en: string; icon: string } | null>(null);
    const [confirm, setConfirm] = React.useState<string | null>(null);

    const load = React.useCallback(() => {
        setRows(null); setErr('');
        resCatsList().then(setRows).catch(() => setErr(L('Could not load the categories. Try again.', 'مش قادرين نحمل الفئات. جرّب تاني.')));
    }, []);
    React.useEffect(() => { load(); setEdit(null); setAdd(null); setConfirm(null); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); await loadResCats(true); setOk(msg); setEdit(null); setAdd(null); setConfirm(null); load(); }
        catch { setErr(L('Could not save. Try again.', 'مش قادرين نحفظ. جرّب تاني.')); load(); }
        finally { setBusy(false); }
    };

    const tryDelete = async (id: string) => {
        setBusy(true); setErr(''); setOk('');
        try {
            if (await resCatHasFiles(id)) { setErr(L('This category cannot be deleted because it has uploaded files. Move or delete the files first.', 'الفئة دي مش هتتمسح لأن عليها ملفات مرفوعة. انقل الملفات أو امسحها الأول.')); setConfirm(null); }
            else setConfirm(id);
        } catch { setErr(L('Could not check the category files. Try again.', 'مش قادرين نتأكد من ملفات الفئة. جرّب تاني.')); }
        finally { setBusy(false); }
    };

    const saveAdd = () => {
        if (!add) return;
        const ar = add.ar.trim();
        if (!ar) { setErr(L('Enter the category name.', 'اكتب اسم الفئة.')); return; }
        if ((rows || []).some((r) => r.ar.trim() === ar)) { setErr(L('A category with this name already exists.', 'فيه فئة بنفس الاسم بالفعل.')); return; }
        const id = 'cat' + Date.now().toString(36);
        const pos = Math.max(-1, ...(rows || []).map((r) => r.pos)) + 1;
        void run(() => resCatAdd({ id, ar, en: add.en.trim() || null, icon: add.icon, pos }), L('The category was added.', 'الفئة اتضافت.'));
    };

    const iconSel = (v: string, on: (x: string) => void) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)} aria-label={L('Icon', 'الأيقونة')}>
            {ICON_OPTIONS.map(([k, en, ar]) => <option key={k} value={k}>{pickLang(en, ar)}</option>)}
        </select>;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Course file categories', 'فئات ملفات المقررات')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{L('The categories shown inside each course page (college book, slides, lectures, exams…). Each one has an Arabic name and an optional English name used when the site is in English. Adding and renaming appear across the site immediately. A category with files on it is not deleted.', 'الفئات اللي بتظهر جوه صفحة كل مقرر (كتاب الكلية، سلايدات، محاضرات، امتحانات…). كل فئة ليها اسم عربي واسم إنجليزي اختياري بيظهر لما الموقع يبقى إنجليزي. الإضافة وتغيير الاسم بيظهروا على الموقع فورًا. الفئة اللي عليها ملفات مش بتتمسح.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={60} placeholder={L('Arabic name', 'الاسم العربي')} value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                    <input className="azu-input" dir="ltr" maxLength={60} placeholder={L('English name (optional)', 'الاسم الإنجليزي (اختياري)')} value={edit.en} onChange={(e) => setEdit({ ...edit, en: e.target.value })} />
                    {iconSel(edit.icon, (x) => setEdit({ ...edit, icon: x }))}
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.ar.trim()} onClick={() => run(() => resCatUpdate(r.id, { ar: edit.ar.trim(), en: edit.en.trim() || null, icon: edit.icon }), L('Saved.', 'اتحفظ.'))}>{L('Save', 'حفظ')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{L('Cancel', 'إلغاء')}</button>
                    </div>
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title"><Icon name={r.icon} size={16} /> {r.ar}</span>
                        <span className="azu-admin-row-meta">{pickLang((r.en ? r.en + ' · ' : '') + r.id, r.id)}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, ar: r.ar, en: r.en || '', icon: r.icon })}>{L('Rename', 'تغيير الاسم')}</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => resCatDelete(r.id), L('The category was deleted.', 'الفئة اتمسحت.'))}>{L('Confirm deletion', 'تأكيد المسح')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{L('Cancel', 'إلغاء')}</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => void tryDelete(r.id)}>{L('Delete', 'مسح')}</button>}
                    </div>
                </>}
        </div>)}
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ ar: '', en: '', icon: 'books' })}>{L('Add New category', 'إضافة فئة جديدة')}</button>
        </div>}
        {add && <div className="azu-admin-track">
            <p className="azu-admin-term-head">{L('New category', 'فئة جديدة')}</p>
            <input className="azu-input" dir="auto" maxLength={60} placeholder={L('Arabic name (example: summaries)', 'الاسم العربي (مثال: ملخصات)')} value={add.ar} onChange={(e) => setAdd({ ...add, ar: e.target.value })} />
            <input className="azu-input" dir="ltr" maxLength={60} placeholder={L('English name (optional, example: summaries)', 'الاسم الإنجليزي (اختياري، مثال: summaries)')} value={add.en} onChange={(e) => setAdd({ ...add, en: e.target.value })} />
            {iconSel(add.icon, (x) => setAdd({ ...add, icon: x }))}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>{L('Add', 'إضافة')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>{L('Cancel', 'إلغاء')}</button>
            </div>
        </div>}
    </div>;
}
