import React from 'react';
import { listSchAdmin, saveSch, deleteSch } from './admin';
import type { SchRow } from './schStore';
import { SCH_SECTIONS, LEVEL_AR } from './scholarships';

/* Super admin: manage the scholarships list shown on /scholarships. Lists are typed one item per line. */

const LEVELS = ['bachelor', 'master', 'phd', 'diploma', 'research'] as const;
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const isHttps = (u: string) => /^https:\/\/[^\s]{4,250}$/.test(u);

interface Form {
    id: string; name: string; ar: string; country: string; cc: string; levels: string[]; fields: string[];
    coverage: string; eligibility: string; conditions: string; deadline: string; status_note: string;
    url: string; extra_label: string; extra_url: string; pub: 'published' | 'hidden'; sort: number;
    /* English versions of the same fields: the English site reads these columns, and
       before this they could not be entered at all, so a new scholarship was created
       with empty English content. */
    country_en: string; coverage_en: string; eligibility_en: string; conditions_en: string;
    deadline_en: string; status_note_en: string; extra_label_en: string;
}
const empty = (sort: number): Form => ({ id: '', name: '', ar: '', country: '', cc: '', levels: ['master'], fields: [], coverage: '', eligibility: '', conditions: '', deadline: '', status_note: '', url: '', extra_label: '', extra_url: '', pub: 'published', sort, country_en: '', coverage_en: '', eligibility_en: '', conditions_en: '', deadline_en: '', status_note_en: '', extra_label_en: '' });
const toForm = (r: SchRow): Form => ({
    id: r.id, name: r.name, ar: r.ar, country: r.country, cc: r.cc.join('\n'), levels: r.levels, fields: r.fields,
    coverage: r.coverage.join('\n'), eligibility: r.eligibility.join('\n'), conditions: r.conditions.join('\n'),
    deadline: r.deadline, status_note: r.status_note || '', url: r.url, extra_label: r.extra_label || '', extra_url: r.extra_url || '', pub: r.pub, sort: r.sort,
    country_en: r.country_en || '', coverage_en: (r.coverage_en || []).join('\n'), eligibility_en: (r.eligibility_en || []).join('\n'),
    conditions_en: (r.conditions_en || []).join('\n'), deadline_en: r.deadline_en || '', status_note_en: r.status_note_en || '', extra_label_en: r.extra_label_en || '',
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
    const load = React.useCallback(() => listSchAdmin().then(setRows).catch(() => setErr('Could not load the scholarships. Try again.')), []);
    React.useEffect(() => { load(); }, [load]);
    const nextSort = () => ((rows || []).reduce((m, r) => Math.max(m, r.sort), 0) || 0) + 10;
    const reset = () => { setOpen(false); setV(empty(10)); };
    const toggle = (key: 'levels' | 'fields', val: string) => setV((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val] }));
    const submit = async () => {
        setErr(''); setOk('');
        const id = v.id.trim().toLowerCase();
        if (isNew && !/^[a-z0-9][a-z0-9-]{1,59}$/.test(id)) { setErr('The ID must be lowercase English letters, digits and hyphens only (at least two characters).'); return; }
        if (v.name.trim().length < 2 || v.ar.trim().length < 2) { setErr('Enter the scholarship name in English and Arabic.'); return; }
        if (!v.country.trim()) { setErr('Enter the country.'); return; }
        if (!v.levels.length) { setErr('Choose at least one degree.'); return; }
        if (!v.fields.length) { setErr('Choose the specialisations or "All fields".'); return; }
        if (!isHttps(v.url.trim())) { setErr('The official page link is required and must start with https://'); return; }
        const el = v.extra_label.trim(), eu = v.extra_url.trim();
        if ((el && !eu) || (!el && eu)) { setErr('Extra link: enter the name and link together, or leave both empty.'); return; }
        if (eu && !isHttps(eu)) { setErr('The extra link must start with https://'); return; }
        const cc = lines(v.cc.replace(/،/g, '\n').replace(/,/g, '\n'));
        const payload = {
            id, sort: isNew ? nextSort() : v.sort, name: v.name.trim(), ar: v.ar.trim(), country: v.country.trim(), cc: cc.length ? cc : [v.country.trim()],
            levels: v.levels, fields: v.fields.includes('all') ? ['all'] : v.fields,
            coverage: lines(v.coverage), eligibility: lines(v.eligibility), conditions: lines(v.conditions),
            deadline: v.deadline.trim(), status_note: v.status_note.trim() || null, url: v.url.trim(),
            extra_label: el || null, extra_url: eu || null, pub: v.pub,
            country_en: v.country_en.trim() || null,
            coverage_en: lines(v.coverage_en).length ? lines(v.coverage_en) : null,
            eligibility_en: lines(v.eligibility_en).length ? lines(v.eligibility_en) : null,
            conditions_en: lines(v.conditions_en).length ? lines(v.conditions_en) : null,
            deadline_en: v.deadline_en.trim() || null,
            status_note_en: v.status_note_en.trim() || null,
            extra_label_en: v.extra_label_en.trim() || null,
        } as SchRow;
        setBusy(true);
        try { await saveSch(isNew, payload); setOk(isNew ? 'The scholarship was added.' : 'The edit was saved.'); reset(); await load(); }
        catch { setErr('Could not save. Check the data (the ID may be a duplicate) and try again.'); } finally { setBusy(false); }
    };
    const remove = async (r: SchRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await deleteSch(r.id); setOk('The scholarship was deleted.'); setConfirmDel(null); await load(); }
        catch { setErr('Could not delete. Try again.'); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.ar.includes(needle) || r.country.includes(needle) || r.id.includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">Scholarships{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">Do not add or edit a scholarship except from its official page. The deadline is entered only if the official page states it. A scholarship marked "Hidden" is not shown to students.</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setOpen(true); setIsNew(true); setOk(''); setErr(''); setV(empty(nextSort())); }}>New scholarship</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{isNew ? 'New scholarship' : 'Edit the scholarship'}</h4>
            <div className="azu-admin-row2">
                <label className="azu-field">ID (English, cannot change after adding)<input className="azu-input" dir="ltr" value={v.id} disabled={!isNew} maxLength={60} onChange={(e) => setV({ ...v, id: e.target.value })} /></label>
                <label className="azu-field">Publication
                    <select className="azu-input" value={v.pub} onChange={(e) => setV({ ...v, pub: e.target.value as Form['pub'] })}><option value="published">Published</option><option value="hidden">Hidden</option></select>
                </label>
            </div>
            <label className="azu-field">Name in English<input className="azu-input" dir="ltr" value={v.name} maxLength={200} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
            <label className="azu-field">Name in Arabic<input className="azu-input" value={v.ar} maxLength={200} onChange={(e) => setV({ ...v, ar: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">Country (for display)<input className="azu-input" value={v.country} maxLength={100} onChange={(e) => setV({ ...v, country: e.target.value })} /></label>
                <label className="azu-field">Filter countries (one per line, leave empty for the same country)<textarea className="azu-input" rows={2} value={v.cc} onChange={(e) => setV({ ...v, cc: e.target.value })} /></label>
                <label className="azu-field">Country in English (optional)<input className="azu-input" dir="ltr" value={v.country_en} maxLength={100} onChange={(e) => setV({ ...v, country_en: e.target.value })} /></label>
            </div>
            <fieldset className="azu-field"><legend>Degrees</legend>
                {LEVELS.map((l) => <label key={l} className="azu-check"><input type="checkbox" checked={v.levels.includes(l)} onChange={() => toggle('levels', l)} /> {LEVEL_AR[l]}</label>)}
            </fieldset>
            <fieldset className="azu-field"><legend>Specialisations</legend>
                <label className="azu-check"><input type="checkbox" checked={v.fields.includes('all')} onChange={() => toggle('fields', 'all')} /> All fields</label>
                {SCH_SECTIONS.map((s) => <label key={s.id} className="azu-check"><input type="checkbox" checked={v.fields.includes(s.id)} disabled={v.fields.includes('all')} onChange={() => toggle('fields', s.id)} /> {s.ar}</label>)}
            </fieldset>
            <label className="azu-field">What the scholarship covers (one item per line)<textarea className="azu-input" rows={3} value={v.coverage} onChange={(e) => setV({ ...v, coverage: e.target.value })} /></label>
            <label className="azu-field">What the scholarship covers in English (one item per line)<textarea className="azu-input" dir="ltr" rows={3} value={v.coverage_en} onChange={(e) => setV({ ...v, coverage_en: e.target.value })} /></label>
            <label className="azu-field">Application conditions (one per line)<textarea className="azu-input" rows={4} value={v.eligibility} onChange={(e) => setV({ ...v, eligibility: e.target.value })} /></label>
            <label className="azu-field">Application conditions in English (one per line)<textarea className="azu-input" dir="ltr" rows={4} value={v.eligibility_en} onChange={(e) => setV({ ...v, eligibility_en: e.target.value })} /></label>
            <label className="azu-field">Notes (one per line)<textarea className="azu-input" rows={3} value={v.conditions} onChange={(e) => setV({ ...v, conditions: e.target.value })} /></label>
            <label className="azu-field">Notes in English (one per line)<textarea className="azu-input" dir="ltr" rows={3} value={v.conditions_en} onChange={(e) => setV({ ...v, conditions_en: e.target.value })} /></label>
            <label className="azu-field">Deadline (only as stated on the official page, or leave empty)<textarea className="azu-input" rows={2} value={v.deadline} maxLength={600} onChange={(e) => setV({ ...v, deadline: e.target.value })} /></label>
            <label className="azu-field">Deadline in English (optional)<textarea className="azu-input" dir="ltr" rows={2} value={v.deadline_en} maxLength={600} onChange={(e) => setV({ ...v, deadline_en: e.target.value })} /></label>
            <label className="azu-field">Special status (optional)<input className="azu-input" value={v.status_note} maxLength={300} onChange={(e) => setV({ ...v, status_note: e.target.value })} /></label>
            <label className="azu-field">Special status in English (optional)<input className="azu-input" dir="ltr" value={v.status_note_en} maxLength={300} onChange={(e) => setV({ ...v, status_note_en: e.target.value })} /></label>
            <label className="azu-field">Official page link (https, required)<input className="azu-input" dir="ltr" inputMode="url" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">Extra link label (optional)<input className="azu-input" value={v.extra_label} maxLength={100} onChange={(e) => setV({ ...v, extra_label: e.target.value })} /></label>
                <label className="azu-field">Extra link label in English (optional)<input className="azu-input" dir="ltr" value={v.extra_label_en} maxLength={100} onChange={(e) => setV({ ...v, extra_label_en: e.target.value })} /></label>
                <label className="azu-field">Extra link (https)<input className="azu-input" dir="ltr" inputMode="url" value={v.extra_url} onChange={(e) => setV({ ...v, extra_url: e.target.value })} /></label>
            </div>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? 'One moment…' : isNew ? 'Add' : 'Save changes'}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>Cancel</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">Current scholarships</h4>
        <input className="azu-input" type="search" dir="auto" placeholder="Search by name or country…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">One moment…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">No matching scholarships.</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.ar}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.name}</span>
                <span className="azu-admin-row-meta">{r.country} · {r.levels.map((l) => (LEVEL_AR as Record<string, string>)[l]).join(', ')} · {r.pub === 'published' ? 'Published' : 'Hidden'}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => { setOpen(true); setIsNew(false); setOk(''); setErr(''); setV(toForm(r)); window.scrollTo({ top: 0 }); }}>Edit</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>Confirm deletion</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>Cancel</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>Delete</button>}
            </div>
        </div>)}
    </div>;
}
