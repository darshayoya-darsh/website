import React from 'react';
import { Icon } from './Icon';
import { dictList, dictAdd, dictUpdate, dictDelete, elList, elSave, type DictRowA, type ElNameRow } from './admin';
import { SUBJECTS } from './dictData';

/* Dictionary terms and periodic-table Arabic names from the panel (M5).
   Panel terms are added to the built-in dictionary; an element name here overrides
   the Arabic name in the periodic table only. Nothing changes until someone edits. */

const EN_MAX = 120, AR_MAX = 120, DEF_MAX = 1500, AREA_MAX = 120;

export function DictAdmin() {
    const [rows, setRows] = React.useState<DictRowA[] | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [ok, setOk] = React.useState('');
    const [err, setErr] = React.useState('');
    const [form, setForm] = React.useState({ en: '', ar: '', def: '', subject: 'physics', area: 'General' });
    const [edit, setEdit] = React.useState<DictRowA | null>(null);

    const run = async (f: () => Promise<void>, msg: string) => {
        setBusy(true); setOk(''); setErr('');
        try { await f(); setOk(msg); setRows(await dictList()); } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };
    React.useEffect(() => { dictList().then(setRows).catch(() => { setRows([]); setErr('Could not load the dictionary.'); }); }, []);

    const bad = (r: { en: string; ar: string; def: string; area: string }) =>
        !r.en.trim() || r.en.length > EN_MAX || !r.ar.trim() || r.ar.length > AR_MAX ||
        r.def.trim().length < 5 || r.def.length > DEF_MAX || r.area.length > AREA_MAX;

    const subjAr = (id: string) => SUBJECTS.find((s) => s.id === id)?.ar || id;

    return <div>
        <h4 className="azu-admin-h">Terms dictionary</h4>
        <p className="azu-admin-note">Any term you add here appears in the science dictionary alongside the original terms. "Hide" removes it from the site without deleting it; delete is permanent.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <div className="azu-admin-row-main" style={{ gap: 8 }}>
            <input className="azu-input" dir="ltr" maxLength={EN_MAX} placeholder="The term in English" value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={AR_MAX} placeholder="The term in Arabic" value={form.ar} onChange={(e) => setForm({ ...form, ar: e.target.value })} />
            <textarea className="azu-input" dir="auto" rows={2} maxLength={DEF_MAX} placeholder="Definition (5 characters at least)" value={form.def} onChange={(e) => setForm({ ...form, def: e.target.value })} />
            <select className="azu-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
            </select>
            <input className="azu-input" dir="auto" maxLength={AREA_MAX} placeholder="Branch (for example: Mechanics)" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || bad(form)}
                    onClick={() => void run(async () => {
                        await dictAdd({ pos: 0, en: form.en.trim(), ar: form.ar.trim(), def: form.def.trim(), subject: form.subject, area: form.area.trim() || 'General' });
                        setForm({ en: '', ar: '', def: '', subject: form.subject, area: 'General' });
                    }, 'The term was added.')}>Add a term</button>
            </div>
        </div>

        {!rows ? <p className="azu-admin-note">One moment…</p> : rows.length === 0
            ? <p className="azu-admin-note">No terms added from the panel yet.</p>
            : rows.map((r) => <div key={r.id} className="azu-admin-row">
                {edit && edit.id === r.id
                    ? <div className="azu-admin-row-main" style={{ gap: 8 }}>
                        <input className="azu-input" dir="ltr" maxLength={EN_MAX} value={edit.en} onChange={(e) => setEdit({ ...edit, en: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={AR_MAX} value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={DEF_MAX} value={edit.def} onChange={(e) => setEdit({ ...edit, def: e.target.value })} />
                        <select className="azu-input" value={edit.subject} onChange={(e) => setEdit({ ...edit, subject: e.target.value })}>
                            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
                        </select>
                        <input className="azu-input" dir="auto" maxLength={AREA_MAX} value={edit.area} onChange={(e) => setEdit({ ...edit, area: e.target.value })} />
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || bad(edit)}
                                onClick={() => void run(async () => {
                                    await dictUpdate(r.id, { en: edit.en.trim(), ar: edit.ar.trim(), def: edit.def.trim(), subject: edit.subject, area: edit.area.trim() || 'General' });
                                    setEdit(null);
                                }, 'The edit was saved.')}>Save</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{r.ar} · <bdi dir="ltr">{r.en}</bdi></span>
                            <span className="azu-admin-row-meta" dir="auto">{subjAr(r.subject)} · {r.area} · {r.status === 'live' ? 'Visible' : 'Hidden'}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit(r)}>Edit</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => dictUpdate(r.id, { status: r.status === 'live' ? 'hidden' : 'live' }), r.status === 'live' ? 'The term was hidden.' : 'The term is visible again.')}>
                                {r.status === 'live' ? 'Hide' : 'Show'}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => dictDelete(r.id), 'The term was deleted.')}>Clear</button>
                        </div>
                    </>}
            </div>)}
        <ElSection />
    </div>;
}

function ElSection() {
    const [rows, setRows] = React.useState<ElNameRow[] | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [ok, setOk] = React.useState('');
    const [err, setErr] = React.useState('');
    const [z, setZ] = React.useState('');
    const [ar, setAr] = React.useState('');
    const run = async (f: () => Promise<void>, msg: string) => {
        setBusy(true); setOk(''); setErr('');
        try { await f(); setOk(msg); setRows(await elList()); } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };
    React.useEffect(() => { elList().then(setRows).catch(() => { setRows([]); }); }, []);
    const zOk = /^\d{1,3}$/.test(z.trim()) && +z >= 1 && +z <= 118;
    return <div style={{ marginTop: 24 }}>
        <h4 className="azu-admin-h">Element names in Arabic</h4>
        <p className="azu-admin-note">If an element name in the periodic table is wrong, enter its atomic number and the correct name. This name overrides the original name in the table only.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-main" style={{ gap: 8 }}>
            <input className="azu-input" dir="ltr" inputMode="numeric" maxLength={3} placeholder="Atomic number (1-118)" value={z} onChange={(e) => setZ(e.target.value)} />
            <input className="azu-input" dir="auto" maxLength={60} placeholder="The name in Arabic" value={ar} onChange={(e) => setAr(e.target.value)} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !zOk || !ar.trim()}
                    onClick={() => void run(async () => { await elSave(+z, ar.trim()); setZ(''); setAr(''); }, 'The element name was saved.')}>Save the name</button>
            </div>
        </div>
        {!rows ? <p className="azu-admin-note">One moment…</p> : rows.length === 0
            ? <p className="azu-admin-note">No edited names yet.</p>
            : rows.map((r) => <div key={r.z} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="auto">Element {r.z} · {r.ar}</span>
                    <span className="azu-admin-row-meta" dir="auto">{r.status === 'live' ? 'Applied' : 'Off'}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => elSave(r.z, null), 'Back to the original name.')}>Back to the original</button>
                </div>
            </div>)}
    </div>;
}
