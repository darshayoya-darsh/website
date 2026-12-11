import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
import React from 'react';
import { listSchAdmin, saveSch, deleteSch } from './admin';
import type { SchRow } from './schStore';
import { SCH_SECTIONS } from './scholarships';
import { t } from './i18n';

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
    const load = React.useCallback(() => listSchAdmin().then(setRows).catch(() => setErr(L('Could not load the scholarships. Try again.','مش قادرين نحمل المنح. جرّب تاني.'))), []);
    React.useEffect(() => { load(); }, [load]);
    const nextSort = () => ((rows || []).reduce((m, r) => Math.max(m, r.sort), 0) || 0) + 10;
    const reset = () => { setOpen(false); setV(empty(10)); };
    const toggle = (key: 'levels' | 'fields', val: string) => setV((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val] }));
    const submit = async () => {
        setErr(''); setOk('');
        const id = v.id.trim().toLowerCase();
        if (isNew && !/^[a-z0-9][a-z0-9-]{1,59}$/.test(id)) { setErr(L('The ID must be lowercase English letters, digits and hyphens only (at least two characters).','المعرّف لازم حروف إنجليزي صغيرة وأرقام وشرطات بس (حرفين على الأقل).')); return; }
        if (v.name.trim().length < 2 || v.ar.trim().length < 2) { setErr(L('Enter the scholarship name in English and Arabic.','اكتب اسم المنحة بالإنجليزي والعربي.')); return; }
        if (!v.country.trim()) { setErr(L('Enter the country.','اكتب الدولة.')); return; }
        if (!v.levels.length) { setErr(L('Choose at least one degree.','اختار درجة واحدة على الأقل.')); return; }
        if (!v.fields.length) { setErr(L('Choose the specialisations or "All fields".','اختار التخصصات أو «كل المجالات».')); return; }
        if (!isHttps(v.url.trim())) { setErr(L('The official page link is required and must start with https://','لينك الصفحة الرسمية مطلوب ولازم يبدأ بـhttps://')); return; }
        const el = v.extra_label.trim(), eu = v.extra_url.trim();
        if ((el && !eu) || (!el && eu)) { setErr(L('Extra link: enter the name and link together, or leave both empty.','لينك إضافي: اكتب الاسم واللينك مع بعض، أو سيب الاتنين فاضيين.')); return; }
        if (eu && !isHttps(eu)) { setErr(L('The extra link must start with https://','اللينك الإضافي لازم يبدأ بـhttps://')); return; }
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
        try { await saveSch(isNew, payload); setOk(isNew ? L('The scholarship was added.', 'المنحة اتضافت.') : L('The edit was saved.', 'التعديل اتحفظ.')); reset(); await load(); }
        catch { setErr(L('Could not save. Check the data (the ID may be a duplicate) and try again.','مش قادرين نحفظ. راجع البيانات (يمكن المعرّف مكرر) وجرّب تاني.')); } finally { setBusy(false); }
    };
    const remove = async (r: SchRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await deleteSch(r.id); setOk(L('The scholarship was deleted.', 'المنحة اتمسحت.')); setConfirmDel(null); await load(); }
        catch { setErr(L(L('Could not delete. Try again.','مش قادرين نمسح. جرّب تاني.'), 'مش قادرين نمسح. جرّب تاني.')); } finally { setBusy(false); }
    };
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.ar.includes(needle) || r.country.includes(needle) || r.id.includes(needle));
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Scholarships', 'المنح الدراسية')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{L('Do not add or edit a scholarship except from its official page. The deadline is entered only if the official page states it. A scholarship marked "Hidden" is not shown to students.', 'ماتضيفش أو تعدل منحة إلا من صفحتها الرسمية. الموعد النهائي بيتكتب بس لو الصفحة الرسمية قالته. المنحة المعلّمة «مخفي» مش بتظهر للطلبة.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setOpen(true); setIsNew(true); setOk(''); setErr(''); setV(empty(nextSort())); }}>{L('New scholarship', 'منحة جديدة')}</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{isNew ? L('New scholarship', 'منحة جديدة') : L('Edit the scholarship', 'تعديل المنحة')}</h4>
            <div className="azu-admin-row2">
                <label className="azu-field">{L('ID (English, cannot change after adding)', 'المعرّف (بالإنجليزي، مش بيتغير بعد الإضافة)')}<input className="azu-input" dir="ltr" value={v.id} disabled={!isNew} maxLength={60} onChange={(e) => setV({ ...v, id: e.target.value })} /></label>
                <label className="azu-field">{L('Publication', 'النشر')}
                    <select className="azu-input" value={v.pub} onChange={(e) => setV({ ...v, pub: e.target.value as Form['pub'] })}><option value="published">{L('Published', 'منشورة')}</option><option value="hidden">{L('Hidden', 'مخفية')}</option></select>
                </label>
            </div>
            <label className="azu-field">{L('Name in English', 'الاسم بالإنجليزي')}<input className="azu-input" dir="ltr" value={v.name} maxLength={200} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
            <label className="azu-field">{L('Name in Arabic', 'الاسم بالعربي')}<input className="azu-input" value={v.ar} maxLength={200} onChange={(e) => setV({ ...v, ar: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{L('Country (for display)', 'الدولة (للعرض)')}<input className="azu-input" value={v.country} maxLength={100} onChange={(e) => setV({ ...v, country: e.target.value })} /></label>
                <label className="azu-field">{L('Filter countries (one per line, leave empty for the same country)', 'دول الفلتر (واحدة في كل سطر، سيبها فاضية لو نفس الدولة)')}<textarea className="azu-input" rows={2} value={v.cc} onChange={(e) => setV({ ...v, cc: e.target.value })} /></label>
                <label className="azu-field">{L('Country in English (optional)', 'الدولة بالإنجليزي (اختياري)')}<input className="azu-input" dir="ltr" value={v.country_en} maxLength={100} onChange={(e) => setV({ ...v, country_en: e.target.value })} /></label>
            </div>
            <fieldset className="azu-field"><legend>{L('Degrees', 'الدرجات')}</legend>
                {LEVELS.map((l) => <label key={l} className="azu-check"><input type="checkbox" checked={v.levels.includes(l)} onChange={() => toggle('levels', l)} /> {t('sch.lvl_' + l)}</label>)}
            </fieldset>
            <fieldset className="azu-field"><legend>{L('Specialisations', 'التخصصات')}</legend>
                <label className="azu-check"><input type="checkbox" checked={v.fields.includes('all')} onChange={() => toggle('fields', 'all')} /> {L('All fields', 'كل المجالات')}</label>
                {SCH_SECTIONS.map((s) => <label key={s.id} className="azu-check"><input type="checkbox" checked={v.fields.includes(s.id)} disabled={v.fields.includes('all')} onChange={() => toggle('fields', s.id)} /> {s.ar}</label>)}
            </fieldset>
            <label className="azu-field">{L('What the scholarship covers (one item per line)', 'المنحة بتغطي إيه (بند في كل سطر)')}<textarea className="azu-input" rows={3} value={v.coverage} onChange={(e) => setV({ ...v, coverage: e.target.value })} /></label>
            <label className="azu-field">{L('What the scholarship covers in English (one item per line)', 'المنحة بتغطي إيه بالإنجليزي (بند في كل سطر)')}<textarea className="azu-input" dir="ltr" rows={3} value={v.coverage_en} onChange={(e) => setV({ ...v, coverage_en: e.target.value })} /></label>
            <label className="azu-field">{L('Application conditions (one per line)', 'شروط التقديم (واحد في كل سطر)')}<textarea className="azu-input" rows={4} value={v.eligibility} onChange={(e) => setV({ ...v, eligibility: e.target.value })} /></label>
            <label className="azu-field">{L('Application conditions in English (one per line)', 'شروط التقديم بالإنجليزي (واحد في كل سطر)')}<textarea className="azu-input" dir="ltr" rows={4} value={v.eligibility_en} onChange={(e) => setV({ ...v, eligibility_en: e.target.value })} /></label>
            <label className="azu-field">{L('Notes (one per line)', 'ملاحظات (واحدة في كل سطر)')}<textarea className="azu-input" rows={3} value={v.conditions} onChange={(e) => setV({ ...v, conditions: e.target.value })} /></label>
            <label className="azu-field">{L('Notes in English (one per line)', 'ملاحظات بالإنجليزي (واحدة في كل سطر)')}<textarea className="azu-input" dir="ltr" rows={3} value={v.conditions_en} onChange={(e) => setV({ ...v, conditions_en: e.target.value })} /></label>
            <label className="azu-field">{L('Deadline (only as stated on the official page, or leave empty)', 'الموعد النهائي (زي ما هو مكتوب في الصفحة الرسمية، أو سيبه فاضي)')}<textarea className="azu-input" rows={2} value={v.deadline} maxLength={600} onChange={(e) => setV({ ...v, deadline: e.target.value })} /></label>
            <label className="azu-field">{L('Deadline in English (optional)', 'الموعد النهائي بالإنجليزي (اختياري)')}<textarea className="azu-input" dir="ltr" rows={2} value={v.deadline_en} maxLength={600} onChange={(e) => setV({ ...v, deadline_en: e.target.value })} /></label>
            <label className="azu-field">{L('Special status (optional)', 'حالة خاصة (اختياري)')}<input className="azu-input" value={v.status_note} maxLength={300} onChange={(e) => setV({ ...v, status_note: e.target.value })} /></label>
            <label className="azu-field">{L('Special status in English (optional)', 'حالة خاصة بالإنجليزي (اختياري)')}<input className="azu-input" dir="ltr" value={v.status_note_en} maxLength={300} onChange={(e) => setV({ ...v, status_note_en: e.target.value })} /></label>
            <label className="azu-field">{L('Official page link (https, required)', 'لينك الصفحة الرسمية (https، مطلوب)')}<input className="azu-input" dir="ltr" inputMode="url" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{L('Extra link label (optional)', 'اسم اللينك الإضافي (اختياري)')}<input className="azu-input" value={v.extra_label} maxLength={100} onChange={(e) => setV({ ...v, extra_label: e.target.value })} /></label>
                <label className="azu-field">{L('Extra link label in English (optional)', 'اسم اللينك الإضافي بالإنجليزي (اختياري)')}<input className="azu-input" dir="ltr" value={v.extra_label_en} maxLength={100} onChange={(e) => setV({ ...v, extra_label_en: e.target.value })} /></label>
                <label className="azu-field">{L('Extra link (https)', 'لينك إضافي (https)')}<input className="azu-input" dir="ltr" inputMode="url" value={v.extra_url} onChange={(e) => setV({ ...v, extra_url: e.target.value })} /></label>
            </div>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? L('One moment…', 'لحظة…') : isNew ? L('Add', 'إضافة') : L('Save changes', 'حفظ التغييرات')}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>{L('Cancel', 'إلغاء')}</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">{L('Current scholarships', 'المنح الحالية')}</h4>
        <input className="azu-input" type="search" dir="auto" placeholder={L('Search by name or country…', 'ابحث بالاسم أو الدولة…')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{L('No matching scholarships.', 'مفيش منح مطابقة.')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.ar}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.name}</span>
                <span className="azu-admin-row-meta">{r.country} · {r.levels.map((l) => t('sch.lvl_' + l)).join(', ')} · {r.pub === 'published' ? L('Published', 'منشورة') : L('Hidden', 'مخفية')}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => { setOpen(true); setIsNew(false); setOk(''); setErr(''); setV(toForm(r)); window.scrollTo({ top: 0 }); }}>{L('Edit', 'تعديل')}</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>{L('Confirm deletion', 'تأكيد المسح')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{L('Cancel', 'إلغاء')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{L('Delete', 'مسح')}</button>}
            </div>
        </div>)}
    </div>;
}
