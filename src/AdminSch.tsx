import React from 'react';
import { t as tr } from './i18n';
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
    const load = React.useCallback(() => listSchAdmin().then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_scholarships_try_again'))), []);
    React.useEffect(() => { load(); }, [load]);
    const nextSort = () => ((rows || []).reduce((m, r) => Math.max(m, r.sort), 0) || 0) + 10;
    const reset = () => { setOpen(false); setV(empty(10)); };
    const toggle = (key: 'levels' | 'fields', val: string) => setV((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val] }));
    const submit = async () => {
        setErr(''); setOk('');
        const id = v.id.trim().toLowerCase();
        if (isNew && !/^[a-z0-9][a-z0-9-]{1,59}$/.test(id)) { setErr(tr('adm.t.the_id_must_be_lowercase_english_letters_digits_and_hyphens_')); return; }
        if (v.name.trim().length < 2 || v.ar.trim().length < 2) { setErr(tr('adm.t.enter_the_scholarship_name_in_english_and_arabic')); return; }
        if (!v.country.trim()) { setErr(tr('adm.t.enter_the_country')); return; }
        if (!v.levels.length) { setErr(tr('adm.t.choose_at_least_one_degree')); return; }
        if (!v.fields.length) { setErr(tr('adm.t.choose_the_specialisations_or_all_fields')); return; }
        if (!isHttps(v.url.trim())) { setErr(tr('adm.t.the_official_page_link_is_required_and_must_start_with_https')); return; }
        const el = v.extra_label.trim(), eu = v.extra_url.trim();
        if ((el && !eu) || (!el && eu)) { setErr(tr('adm.t.extra_link_enter_the_name_and_link_together_or_leave_both_em')); return; }
        if (eu && !isHttps(eu)) { setErr(tr('adm.t.the_extra_link_must_start_with_https')); return; }
        const cc = lines(v.cc.replace(/،/g, '\n').replace(/,/g, '\n'));
        const payload: SchRow = {
            id, sort: isNew ? nextSort() : v.sort, name: v.name.trim(), ar: v.ar.trim(), country: v.country.trim(), cc: cc.length ? cc : [v.country.trim()],
            levels: v.levels, fields: v.fields.includes('all') ? ['all'] : v.fields,
            coverage: lines(v.coverage), eligibility: lines(v.eligibility), conditions: lines(v.conditions),
            deadline: v.deadline.trim(), status_note: v.status_note.trim() || null, url: v.url.trim(),
            extra_label: el || null, extra_url: eu || null, pub: v.pub,
        };
        setBusy(true);
        try { await saveSch(isNew, payload); setOk(isNew ? tr('adm.t.the_scholarship_was_added') : 'The edit was saved.'); reset(); await load(); }
        catch { setErr(tr('adm.t.could_not_save_check_the_data_the_id_may_be_a_duplicate_and_')); } finally { setBusy(false); }
    };
    const remove = async (r: SchRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await deleteSch(r.id); setOk(tr('adm.t.the_scholarship_was_deleted')); setConfirmDel(null); await load(); }
        catch { setErr(tr('adm.t.could_not_delete_try_again')); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.ar.includes(needle) || r.country.includes(needle) || r.id.includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.scholarships')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.do_not_add_or_edit_a_scholarship_except_from_its_official_pa')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setOpen(true); setIsNew(true); setOk(''); setErr(''); setV(empty(nextSort())); }}>{tr('adm.t.new_scholarship')}</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{isNew ? tr('adm.t.new_scholarship') : tr('adm.t.edit_scholarship')}</h4>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.id_english_cannot_change_after_adding')}<input className="azu-input" dir="ltr" value={v.id} disabled={!isNew} maxLength={60} onChange={(e) => setV({ ...v, id: e.target.value })} /></label>
                <label className="azu-field">{tr('adm.t.publication')}
                    <select className="azu-input" value={v.pub} onChange={(e) => setV({ ...v, pub: e.target.value as Form['pub'] })}><option value="published">{tr('adm.t.published')}</option><option value="hidden">{tr('adm.t.hidden')}</option></select>
                </label>
            </div>
            <label className="azu-field">{tr('adm.t.name_in_english')}<input className="azu-input" dir="ltr" value={v.name} maxLength={200} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.name_in_arabic')}<input className="azu-input" value={v.ar} maxLength={200} onChange={(e) => setV({ ...v, ar: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.country_for_display')}<input className="azu-input" value={v.country} maxLength={100} onChange={(e) => setV({ ...v, country: e.target.value })} /></label>
                <label className="azu-field">{tr('adm.t.filter_countries_one_per_line_leave_empty_for_the_same_count')}<textarea className="azu-input" rows={2} value={v.cc} onChange={(e) => setV({ ...v, cc: e.target.value })} /></label>
            </div>
            <fieldset className="azu-field"><legend>{tr('adm.t.degrees')}</legend>
                {LEVELS.map((l) => <label key={l} className="azu-check"><input type="checkbox" checked={v.levels.includes(l)} onChange={() => toggle('levels', l)} /> {LEVEL_AR[l]}</label>)}
            </fieldset>
            <fieldset className="azu-field"><legend>{tr('adm.t.specialisations')}</legend>
                <label className="azu-check"><input type="checkbox" checked={v.fields.includes('all')} onChange={() => toggle('fields', 'all')} /> {tr('adm.t.all_fields')}</label>
                {SCH_SECTIONS.map((s) => <label key={s.id} className="azu-check"><input type="checkbox" checked={v.fields.includes(s.id)} disabled={v.fields.includes('all')} onChange={() => toggle('fields', s.id)} /> {s.ar}</label>)}
            </fieldset>
            <label className="azu-field">{tr('adm.t.what_the_scholarship_covers_one_item_per_line')}<textarea className="azu-input" rows={3} value={v.coverage} onChange={(e) => setV({ ...v, coverage: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.application_conditions_one_per_line')}<textarea className="azu-input" rows={4} value={v.eligibility} onChange={(e) => setV({ ...v, eligibility: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.notes_one_per_line')}<textarea className="azu-input" rows={3} value={v.conditions} onChange={(e) => setV({ ...v, conditions: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.deadline_only_as_stated_on_the_official_page_or_leave_empty')}<textarea className="azu-input" rows={2} value={v.deadline} maxLength={600} onChange={(e) => setV({ ...v, deadline: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.special_status_optional')}<input className="azu-input" value={v.status_note} maxLength={300} onChange={(e) => setV({ ...v, status_note: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.official_page_link_https_required')}<input className="azu-input" dir="ltr" inputMode="url" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.extra_link_label_optional')}<input className="azu-input" value={v.extra_label} maxLength={100} onChange={(e) => setV({ ...v, extra_label: e.target.value })} /></label>
                <label className="azu-field">{tr('adm.t.extra_link_https')}<input className="azu-input" dir="ltr" inputMode="url" value={v.extra_url} onChange={(e) => setV({ ...v, extra_url: e.target.value })} /></label>
            </div>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? tr('adm.t.one_moment') : isNew ? tr('adm.t.add') : tr('adm.t.save_changes')}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>{tr('adm.t.cancel')}</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">{tr('adm.t.current_scholarships')}</h4>
        <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_name_or_country')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_matching_scholarships')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.ar}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.name}</span>
                <span className="azu-admin-row-meta">{r.country} · {r.levels.map((l) => (LEVEL_AR as Record<string, string>)[l]).join(', ')} · {r.pub === 'published' ? tr('adm.t.published') : tr('adm.t.hidden')}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => { setOpen(true); setIsNew(false); setOk(''); setErr(''); setV(toForm(r)); window.scrollTo({ top: 0 }); }}>{tr('adm.t.edit')}</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}
