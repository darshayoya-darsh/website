import React from 'react';
import { listSchAdmin, saveSch, deleteSch } from './admin';
import type { SchRow } from './schStore';
import { SCH_SECTIONS, LEVEL_AR } from './scholarships';

/* Super admin: manage the scholarships list shown on /scholarships. Lists are typed one item per line. */

const LEVELS = ['master', 'phd', 'diploma', 'research'] as const;
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const isHttps = (u: string) => /^https:\/\/[^\s]{4,250}$/.test(u);

interface Form {
    id: string; name: string; ar: string; country: string; cc: string; levels: string[]; fields: string[];
    coverage: string; eligibility: string; conditions: string; deadline: string; status_note: string;
    url: string; extra_label: string; extra_url: string; pub: 'published' | 'hidden'; sort: number;
}
const empty = (sort: number): Form => ({ id: '', name: '', ar: '', country: '', cc: '', levels: ['master'], fields: [], coverage: '', eligibility: '', conditions: '', deadline: '', status_note: '', url: '', extra_label: '', extra_url: '', pub: 'published', sort });
const toForm = (r: SchRow): Form => ({
    id: r.id, name: r.name, ar: r.ar, country: r.country, cc: r.cc.join('\n'), levels: r.levels, fields: r.fields,
    coverage: r.coverage.join('\n'), eligibility: r.eligibility.join('\n'), conditions: r.conditions.join('\n'),
    deadline: r.deadline, status_note: r.status_note || '', url: r.url, extra_label: r.extra_label || '', extra_url: r.extra_url || '', pub: r.pub, sort: r.sort,
});

export function SchAdmin() {
    const [rows, setRows] = React.useState<SchRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [open, setOpen] = React.useState(false);
    const [isNew, setIsNew] = React.useState(true);
    const [v, setV] = React.useState<Form>(empty(10));
    const [busy, setBusy] = React.useState(false);
    const [confirmDel, setConfirmDel] = React.useState<string | null>(null);
    const load = React.useCallback(() => listSchAdmin().then(setRows).catch(() => setErr('تعذر تحميل المنح. أعد المحاولة.')), []);
    React.useEffect(() => { load(); }, [load]);
    const nextSort = () => ((rows || []).reduce((m, r) => Math.max(m, r.sort), 0) || 0) + 10;
    const reset = () => { setOpen(false); setV(empty(10)); };
    const toggle = (key: 'levels' | 'fields', val: string) => setV((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val] }));
    const submit = async () => {
        setErr(''); setOk('');
        const id = v.id.trim().toLowerCase();
        if (isNew && !/^[a-z0-9][a-z0-9-]{1,59}$/.test(id)) { setErr('المعرّف بالإنجليزية الصغيرة والأرقام والشرطة فقط (حرفين على الأقل).'); return; }
        if (v.name.trim().length < 2 || v.ar.trim().length < 2) { setErr('اكتب اسم المنحة بالإنجليزية وبالعربية.'); return; }
        if (!v.country.trim()) { setErr('اكتب الدولة.'); return; }
        if (!v.levels.length) { setErr('اختار درجة واحدة على الأقل.'); return; }
        if (!v.fields.length) { setErr('اختار التخصصات أو "All fields".'); return; }
        if (!isHttps(v.url.trim())) { setErr('رابط الصفحة الرسمية مطلوب ولازم يبدأ بـ https://'); return; }
        const el = v.extra_label.trim(), eu = v.extra_url.trim();
        if ((el && !eu) || (!el && eu)) { setErr('الرابط الإضافي: اكتب الاسم والرابط معًا أو سيبهم فاضيين.'); return; }
        if (eu && !isHttps(eu)) { setErr('الرابط الإضافي لازم يبدأ بـ https://'); return; }
        const cc = lines(v.cc.replace(/،/g, '\n').replace(/,/g, '\n'));
        const payload: SchRow = {
            id, sort: isNew ? nextSort() : v.sort, name: v.name.trim(), ar: v.ar.trim(), country: v.country.trim(), cc: cc.length ? cc : [v.country.trim()],
            levels: v.levels, fields: v.fields.includes('all') ? ['all'] : v.fields,
            coverage: lines(v.coverage), eligibility: lines(v.eligibility), conditions: lines(v.conditions),
            deadline: v.deadline.trim(), status_note: v.status_note.trim() || null, url: v.url.trim(),
            extra_label: el || null, extra_url: eu || null, pub: v.pub,
        };
        setBusy(true);
        try { await saveSch(isNew, payload); setOk(isNew ? 'تمت إضافة المنحة.' : 'The edit was saved.'); reset(); await load(); }
        catch { setErr('تعذر الحفظ. تأكد من البيانات (ممكن المعرّف مكرر) وأعد المحاولة.'); } finally { setBusy(false); }
    };
    const remove = async (r: SchRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await deleteSch(r.id); setOk('تم حذف المنحة.'); setConfirmDel(null); await load(); }
        catch { setErr('تعذر الحذف. أعد المحاولة.'); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.ar.includes(needle) || r.country.includes(needle) || r.id.includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">المنح الدراسية{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">لا تضيف أو تعدّل منحة إلا من صفحتها الرسمية. الموعد النهائي يُكتب فقط لو الصفحة الرسمية ذكرته. أي منحة "Hidden" لا تظهر للطلاب.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setOpen(true); setIsNew(true); setOk(''); setErr(''); setV(empty(nextSort())); }}>منحة جديدة</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{isNew ? 'منحة جديدة' : 'تعديل المنحة'}</h4>
            <div className="azu-admin-row2">
                <label className="azu-field">المعرّف (إنجليزي، لا يتغير بعد الإضافة)<input className="azu-input" dir="ltr" value={v.id} disabled={!isNew} maxLength={60} onChange={(e) => setV({ ...v, id: e.target.value })} /></label>
                <label className="azu-field">النشر
                    <select className="azu-input" value={v.pub} onChange={(e) => setV({ ...v, pub: e.target.value as Form['pub'] })}><option value="published">منشورة</option><option value="hidden">Hidden</option></select>
                </label>
            </div>
            <label className="azu-field">الاسم بالإنجليزية<input className="azu-input" dir="ltr" value={v.name} maxLength={200} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
            <label className="azu-field">الاسم بالعربية<input className="azu-input" value={v.ar} maxLength={200} onChange={(e) => setV({ ...v, ar: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">الدولة (للعرض)<input className="azu-input" value={v.country} maxLength={100} onChange={(e) => setV({ ...v, country: e.target.value })} /></label>
                <label className="azu-field">دول الفلتر (سطر لكل دولة، اتركه فاضي للدولة نفسها)<textarea className="azu-input" rows={2} value={v.cc} onChange={(e) => setV({ ...v, cc: e.target.value })} /></label>
            </div>
            <fieldset className="azu-field"><legend>الدرجات</legend>
                {LEVELS.map((l) => <label key={l} className="azu-check"><input type="checkbox" checked={v.levels.includes(l)} onChange={() => toggle('levels', l)} /> {LEVEL_AR[l]}</label>)}
            </fieldset>
            <fieldset className="azu-field"><legend>التخصصات</legend>
                <label className="azu-check"><input type="checkbox" checked={v.fields.includes('all')} onChange={() => toggle('fields', 'all')} /> كل التخصصات</label>
                {SCH_SECTIONS.map((s) => <label key={s.id} className="azu-check"><input type="checkbox" checked={v.fields.includes(s.id)} disabled={v.fields.includes('all')} onChange={() => toggle('fields', s.id)} /> {s.ar}</label>)}
            </fieldset>
            <label className="azu-field">ماذا تغطي المنحة (سطر لكل بند)<textarea className="azu-input" rows={3} value={v.coverage} onChange={(e) => setV({ ...v, coverage: e.target.value })} /></label>
            <label className="azu-field">شروط التقديم (سطر لكل شرط)<textarea className="azu-input" rows={4} value={v.eligibility} onChange={(e) => setV({ ...v, eligibility: e.target.value })} /></label>
            <label className="azu-field">ملاحظات (سطر لكل ملاحظة)<textarea className="azu-input" rows={3} value={v.conditions} onChange={(e) => setV({ ...v, conditions: e.target.value })} /></label>
            <label className="azu-field">الموعد النهائي (كما في الصفحة الرسمية فقط، أو سيبه فاضي)<textarea className="azu-input" rows={2} value={v.deadline} maxLength={600} onChange={(e) => setV({ ...v, deadline: e.target.value })} /></label>
            <label className="azu-field">حالة خاصة (اختياري)<input className="azu-input" value={v.status_note} maxLength={300} onChange={(e) => setV({ ...v, status_note: e.target.value })} /></label>
            <label className="azu-field">رابط الصفحة الرسمية (https، مطلوب)<input className="azu-input" dir="ltr" inputMode="url" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">اسم رابط إضافي (اختياري)<input className="azu-input" value={v.extra_label} maxLength={100} onChange={(e) => setV({ ...v, extra_label: e.target.value })} /></label>
                <label className="azu-field">الرابط الإضافي (https)<input className="azu-input" dir="ltr" inputMode="url" value={v.extra_url} onChange={(e) => setV({ ...v, extra_url: e.target.value })} /></label>
            </div>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? 'One moment…' : isNew ? 'Add' : 'حفظ التعديل'}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>Cancel</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">المنح الحالية</h4>
        <input className="azu-input" type="search" dir="auto" placeholder="ابحث بالاسم أو الدولة…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">لا توجد منح مطابقة.</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.ar}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.name}</span>
                <span className="azu-admin-row-meta">{r.country} · {r.levels.map((l) => (LEVEL_AR as Record<string, string>)[l]).join('، ')} · {r.pub === 'published' ? 'منشورة' : 'Hidden'}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => { setOpen(true); setIsNew(false); setOk(''); setErr(''); setV(toForm(r)); window.scrollTo({ top: 0 }); }}>Edit</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>Confirm deletion</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>Cancel</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>حذف</button>}
            </div>
        </div>)}
    </div>;
}
