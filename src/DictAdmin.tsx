import React from 'react';
import { Icon } from './Icon';
import { dictList, dictAdd, dictUpdate, dictSetLinkable, dictDelete, elList, elSave, type DictRowA, type ElNameRow } from './admin';
import { SUBJECTS } from './dictData';
import { humanErr } from './errs';
import { pickLang } from './labels';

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
        try { await f(); setOk(msg); setRows(await dictList()); } catch (e) { setErr(humanErr(e, pickLang('Something went wrong.', 'حصلت مشكلة.'))); }
        setBusy(false);
    };
    React.useEffect(() => { dictList().then(setRows).catch(() => { setRows([]); setErr(pickLang('Could not load the dictionary.', 'مش قادرين نحمل القاموس.')); }); }, []);

    const bad = (r: { en: string; ar: string; def: string; area: string }) =>
        !r.en.trim() || r.en.length > EN_MAX || !r.ar.trim() || r.ar.length > AR_MAX ||
        r.def.trim().length < 5 || r.def.length > DEF_MAX || r.area.length > AREA_MAX;

    const subjAr = (id: string) => SUBJECTS.find((s) => s.id === id)?.ar || id;

    return <div>
        <h4 className="azu-admin-h">{pickLang('Terms dictionary', 'قاموس المصطلحات')}</h4>
        <p className="azu-admin-note">{pickLang('Any term you add here appears in the science dictionary alongside the original terms. "Hide" removes it from the site without deleting it; delete is permanent.', 'أي مصطلح تضيفه هنا بيظهر في القاموس العلمي مع المصطلحات الأصلية. «إخفاء» بيشيله من الموقع من غير ما يتحذف؛ الحذف نهائي.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <div className="azu-admin-row-main" style={{ gap: 8 }}>
            <input className="azu-input" dir="ltr" maxLength={EN_MAX} placeholder={pickLang('The term in English', 'المصطلح بالإنجليزي')} value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={AR_MAX} placeholder={pickLang('The term in Arabic', 'المصطلح بالعربي')} value={form.ar} onChange={(e) => setForm({ ...form, ar: e.target.value })} />
            <textarea className="azu-input" dir="auto" rows={2} maxLength={DEF_MAX} placeholder={pickLang('Definition (5 characters at least)', 'التعريف (٥ حروف على الأقل)')} value={form.def} onChange={(e) => setForm({ ...form, def: e.target.value })} />
            <select className="azu-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{pickLang(s.en, s.ar)}</option>)}
            </select>
            <input className="azu-input" dir="auto" maxLength={AREA_MAX} placeholder={pickLang('Branch (for example: Mechanics)', 'الفرع (مثال: الميكانيكا)')} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || bad(form)}
                    onClick={() => void run(async () => {
                        await dictAdd({ pos: 0, en: form.en.trim(), ar: form.ar.trim(), def: form.def.trim(), subject: form.subject, area: form.area.trim() || pickLang('General', 'عام') });
                        setForm({ en: '', ar: '', def: '', subject: form.subject, area: 'General' });
                    }, pickLang('The term was added.', 'المصطلح اتضاف.'))}>{pickLang('Add a term', 'أضف مصطلح')}</button>
            </div>
        </div>

        {!rows ? <p className="azu-admin-note">{pickLang('One moment…', 'لحظة…')}</p> : rows.length === 0
            ? <p className="azu-admin-note">{pickLang('No terms added from the panel yet.', 'مفيش مصطلحات مضافة من اللوحة لسه.')}</p>
            : rows.map((r) => <div key={r.id} className="azu-admin-row">
                {edit && edit.id === r.id
                    ? <div className="azu-admin-row-main" style={{ gap: 8 }}>
                        <input className="azu-input" dir="ltr" maxLength={EN_MAX} value={edit.en} onChange={(e) => setEdit({ ...edit, en: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={AR_MAX} value={edit.ar} onChange={(e) => setEdit({ ...edit, ar: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={DEF_MAX} value={edit.def} onChange={(e) => setEdit({ ...edit, def: e.target.value })} />
                        <select className="azu-input" value={edit.subject} onChange={(e) => setEdit({ ...edit, subject: e.target.value })}>
                            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{pickLang(s.en, s.ar)}</option>)}
                        </select>
                        <input className="azu-input" dir="auto" maxLength={AREA_MAX} value={edit.area} onChange={(e) => setEdit({ ...edit, area: e.target.value })} />
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || bad(edit)}
                                onClick={() => void run(async () => {
                                    await dictUpdate(r.id, { en: edit.en.trim(), ar: edit.ar.trim(), def: edit.def.trim(), subject: edit.subject, area: edit.area.trim() || pickLang('General', 'عام') });
                                    setEdit(null);
                                }, pickLang('The edit was saved.', 'التعديل اتحفظ.'))}>{pickLang('Save', 'حفظ')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{pickLang('Cancel', 'إلغاء')}</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{r.ar} · <bdi dir="ltr">{r.en}</bdi></span>
                            <span className="azu-admin-row-meta" dir="auto">{subjAr(r.subject)} · {r.area} · {r.status === 'live' ? pickLang('Visible', 'ظاهر') : pickLang('Hidden', 'مخفي')}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            <label className="azu-check" style={{ fontSize: 12, marginInlineEnd: 6 }}>
                                <input type="checkbox" checked={!!r.linkable} disabled={busy}
                                    onChange={(e) => void run(() => dictSetLinkable(r.id, e.target.checked), e.target.checked ? pickLang('The term is linkable now.', 'المصطلح بقى قابل للربط.') : pickLang('The term is no longer linkable.', 'المصطلح مش قابل للربط خلاص.'))} />
                                {pickLang('Linkable', 'قابل للربط')}
                            </label>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit(r)}>{pickLang('Edit', 'تعديل')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => dictUpdate(r.id, { status: r.status === 'live' ? 'hidden' : 'live' }), r.status === 'live' ? pickLang('The term was hidden.', 'المصطلح اتخفي.') : pickLang('The term is visible again.', 'المصطلح ظاهر تاني.'))}>
                                {r.status === 'live' ? pickLang('Hide', 'إخفاء') : pickLang('Show', 'إظهار')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => dictDelete(r.id), pickLang('The term was deleted.', 'المصطلح اتحذف.'))}>{pickLang('Delete', 'حذف')}</button>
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
        try { await f(); setOk(msg); setRows(await elList()); } catch (e) { setErr(humanErr(e, pickLang('Something went wrong.', 'حصلت مشكلة.'))); }
        setBusy(false);
    };
    React.useEffect(() => { elList().then(setRows).catch(() => { setRows([]); }); }, []);
    const zOk = /^\d{1,3}$/.test(z.trim()) && +z >= 1 && +z <= 118;
    return <div style={{ marginTop: 24 }}>
        <h4 className="azu-admin-h">{pickLang('Element names in Arabic', 'أسماء العناصر بالعربي')}</h4>
        <p className="azu-admin-note">{pickLang('If an element name in the periodic table is wrong, enter its atomic number and the correct name. This name overrides the original name in the table only.', 'لو اسم عنصر في الجدول الدوري غلط، اكتب رقمه الذري والاسم الصحيح. الاسم ده بيغيّر الاسم الأصلي في الجدول بس.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-main" style={{ gap: 8 }}>
            <input className="azu-input" dir="ltr" inputMode="numeric" maxLength={3} placeholder={pickLang('Atomic number (1-118)', 'العدد الذري (١-١١٨)')} value={z} onChange={(e) => setZ(e.target.value)} />
            <input className="azu-input" dir="auto" maxLength={60} placeholder={pickLang('The name in Arabic', 'الاسم بالعربي')} value={ar} onChange={(e) => setAr(e.target.value)} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !zOk || !ar.trim()}
                    onClick={() => void run(async () => { await elSave(+z, ar.trim()); setZ(''); setAr(''); }, pickLang('The element name was saved.', 'اسم العنصر اتحفظ.'))}>{pickLang('Save the name', 'احفظ الاسم')}</button>
            </div>
        </div>
        {!rows ? <p className="azu-admin-note">{pickLang('One moment…', 'لحظة…')}</p> : rows.length === 0
            ? <p className="azu-admin-note">{pickLang('No edited names yet.', 'مفيش أسماء معدلة لسه.')}</p>
            : rows.map((r) => <div key={r.z} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="auto">{pickLang('Element', 'العنصر')} {r.z} · {r.ar}</span>
                    <span className="azu-admin-row-meta" dir="auto">{r.status === 'live' ? pickLang('Applied', 'مطبّق') : pickLang('Off', 'مقفول')}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => elSave(r.z, null), pickLang('Back to the original name.', 'رجّعنا الاسم الأصلي.'))}>{pickLang('Back to the original', 'رجّع الاسم الأصلي')}</button>
                </div>
            </div>)}
    </div>;
}
