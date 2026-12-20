import React from 'react';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { BYLAW, bylawTracksFromCode } from './bylaw';
import { loadAcad, staticCatalogPilot } from './acadStore';
import { pickLang, cityLabel } from './labels';
import { acadSearch, acadList, acadAdd, acadEdit, acadDelete, acadRenameTrack, acadDeleteTrack, acadSetTrackPos, acadSwapPos, type AcadAdminRow } from './admin';
import { ConfirmDelete } from './ConfirmDelete';

const L = (en: string, ar: string) => pickLang(en, ar);
const deptLabel = (id: string) => {
    const d = DEPARTMENTS.find((x) => x.id === id);
    return d ? pickLang(d.en || d.ar, d.ar) : id;
};

const DEPTS: { id: string }[] = [{ id: 'physics-math' }, { id: 'chemistry' }, { id: 'geology' }, { id: 'biology' }]
    .filter((d) => d.id in BYLAW);

/* Bylaw course code: 1-4 Arabic letters + 3 digits, optionally dual like ك101/ك102. Empty allowed. */
const CODE_RE = /^[\u0621-\u064A]{1,4}[0-9]{3}(\/[\u0621-\u064A]{1,4}[0-9]{3})?$/;
const codeOk = (c: string) => c === '' || CODE_RE.test(c);
const norm = (x: string) => x.trim().replace(/\s+/g, ' ');

/* Super admin: edit the courses and divisions of every faculty. Each faculty has its own independent copy. The database allows only super admins. */
export function AcadAdmin() {
    const [fac, setFac] = React.useState(FACULTIES[0].id);
    const [dept, setDept] = React.useState(DEPTS[0].id);
    const [year, setYear] = React.useState(2);
    const [rows, setRows] = React.useState<AcadAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);
    const [edit, setEdit] = React.useState<{ id: number; code: string; name: string } | null>(null);
    const [add, setAdd] = React.useState<{ track: string; term: number; code: string; name: string; newTrack: boolean } | null>(null);
    const [ren, setRen] = React.useState<{ from: string; to: string } | null>(null);
    const [q, setQ] = React.useState('');
    const [sRows, setSRows] = React.useState<AcadAdminRow[] | null>(null);
    const [sBusy, setSBusy] = React.useState(false);
    const [sEdit, setSEdit] = React.useState<{ id: number; code: string; name: string } | null>(null);
    const ERR_SEARCH = L('Could not run the search. Try again.', 'مش قادرين ندوّر. جرّب تاني.');
    const ERR_SAVE = L('Could not save. Try again.', 'مش قادرين نحفظ. جرّب تاني.');
    const ERR_CODE = L('The code format does not match the bylaw. A valid example: ر151 or ك101/ك102.', 'صيغة الكود مش مطابقة للائحة. مثال صحيح: ر151 أو ك101/ك102.');
    const ERR_DUP = L('The course already exists in this section and term.', 'المقرر موجود بالفعل في الشعبة والترم دول.');
    const find = React.useCallback((term: string) => {
        if (term.trim().length < 2) { setSRows(null); return; }
        setSBusy(true); setErr('');
        acadSearch(term).then(setSRows).catch(() => setErr(ERR_SEARCH)).finally(() => setSBusy(false));
    }, [ERR_SEARCH]);
    /* keepErr: بعد فشل الحفظ بنعيد التحميل من غير ما نمسح رسالة الخطأ اللي لسه اتقالت. */
    const load = React.useCallback((keepErr = false) => { setRows(null); if (!keepErr) setErr(''); acadList(fac, dept, year).then(setRows).catch(() => setErr(L('Could not load the courses. Try again.', 'مش قادرين نحمل المقررات. جرّب تاني.'))); }, [fac, dept, year]);
    React.useEffect(() => { load(); setConfirm(null); setEdit(null); setAdd(null); setRen(null); }, [load]);
    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); await loadAcad(true); setOk(msg); setConfirm(null); setEdit(null); setAdd(null); setRen(null); load(); }
        catch (e) {
            /* لو الفشل جاي من الكتابة، بنضيف الكود الرقمي جانب الرسالة عشان السبب يبان. */
            const m = String((e as Error)?.message || '');
            const code = /^acad-write \d+ (\S+)$/.exec(m)?.[1] || '';
            setErr(code ? `${ERR_SAVE} (${code})` : ERR_SAVE);
            load(true);
        } finally { setBusy(false); }
    };
    const tracks: { name: string; pos: number; terms: Record<number, AcadAdminRow[]> }[] = [];
    for (const r of rows || []) {
        let t = tracks.find((x) => x.name === r.track);
        if (!t) { t = { name: r.track, pos: r.track_pos, terms: { 1: [], 2: [] } }; tracks.push(t); }
        t.terms[r.term].push(r);
    }
    const isDup = (track: string, term: number, name: string, code: string, exceptId?: number) =>
        (rows || []).some((r) => r.track === track && r.term === term && r.id !== exceptId &&
            (code ? r.code.trim() === code : norm(r.name) === norm(name)));
    const officialTracks = bylawTracksFromCode(fac, dept, year).map((t) => t.track);
    const officialNames = [...new Set(bylawTracksFromCode(fac, dept, year).flatMap((t) => [...t.t1, ...t.t2].map((c) => c[1])))] as string[];
    const nextPos = (track: string, term: number) => Math.max(-1, ...(rows || []).filter((r) => r.track === track && r.term === term).map((r) => r.pos)) + 1;
    const saveAdd = () => {
        if (!add) return;
        const name = add.name.trim(), track = add.track.trim().replace(/^شعبة\s+/, ''), code = add.code.trim();
        if (!name || !track) { setErr(L('Enter the section name and the course name.', 'اكتب اسم الشعبة واسم المقرر.')); return; }
        if (add.newTrack && tracks.some((t) => t.name === track)) { setErr(L('The section name already exists.', 'اسم الشعبة موجود بالفعل.')); return; }
        if (!codeOk(code)) { setErr(ERR_CODE); return; }
        if (isDup(add.track, add.term, name, code)) { setErr(ERR_DUP); return; }
        const tp = add.newTrack ? Math.max(-1, ...tracks.map((t) => t.pos)) + 1 : tracks.find((t) => t.name === track)?.pos ?? 0;
        void run(() => acadAdd({ faculty: fac, dept, year, track, track_pos: tp, term: add.term, pos: nextPos(track, add.term), code, name }), L('Added.', 'اتضاف.'));
    };
    const moveTrack = (i: number, d: number) => {
        const a = tracks[i], b = tracks[i + d]; if (!a || !b) return;
        void run(async () => { await acadSetTrackPos(fac, dept, year, a.name, b.pos); await acadSetTrackPos(fac, dept, year, b.name, a.pos); }, L('The order was changed.', 'الترتيب اتغيّر.'));
    };
    const moveCourse = (list: AcadAdminRow[], i: number, d: number) => { const a = list[i], b = list[i + d]; if (a && b) void run(() => acadSwapPos(a, b), L('The order was changed.', 'الترتيب اتغيّر.')); };
    const sel = (v: string | number, on: (v: string) => void, opts: [string | number, string][]) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)}>{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Courses and sections', 'المقررات والشعب')}{rows ? ` (${rows.length} ${L('courses', 'مقرر')})` : ''}</h3>
        {!staticCatalogPilot && <p className="azu-admin-note">{L('Each faculty has its own copy: editing a course in one faculty does not carry over to another, and each faculty is edited separately. Changes appear on the site immediately.', 'كل كلية ليها نسخة لوحدها: تعديل مقرر في كلية مش بينتقل لكلية تانية، وكل كلية بتتعدل لوحدها. التغييرات بتظهر على الموقع فورًا.')}</p>}
        {staticCatalogPilot && <p className="azu-admin-note" role="status">{L('Static trial preview: student course listings change only after a new snapshot is published. This panel still reads and writes the trial database.', 'معاينة ستاتيك على التجريبي: عرض المقررات للطلاب بيتغير بعد نشر نسخة بيانات جديدة. اللوحة لسه بتقرأ وتكتب في قاعدة التجريبي.')}</p>}
        <div className="azu-admin-search">
            <h4 className="azu-admin-h">{L('Find a course anywhere', 'دوّر على مقرر في أي مكان')}</h4>
            <input className="azu-input" type="search" dir="auto" placeholder={L('Find a course anywhere: name or code, for example ر151…', 'دوّر على مقرر: الاسم أو الكود، مثال ر151…')} value={q}
                onChange={(e) => { setQ(e.target.value); find(e.target.value); }} aria-label={L('Search every course', 'ابحث في كل المقررات')} />
            {sBusy && <p className="azu-admin-note">{L('Searching…', 'بيدوّر…')}</p>}
            {!sBusy && sRows && sRows.length === 0 && <p className="azu-admin-note">{L(`No course matches "${q.trim()}".`, `مفيش مقرر مطابق لـ"${q.trim()}".`)}</p>}
            {!sBusy && !!sRows?.length && <p className="azu-admin-note">{L(`${sRows.length} match${sRows.length === 1 ? '' : 'es'} across every faculty, department and year`, `${sRows.length} نتيجة في كل الكليات والأقسام والسنين`)}</p>}
            {(sRows || []).map((c) => <div key={c.id} className="azu-admin-row">
                {sEdit && sEdit.id === c.id
                    ? <div className="azu-admin-row-main">
                        <input className="azu-input" dir="auto" maxLength={30} placeholder={L('Code', 'الكود')} value={sEdit.code} onChange={(e) => setSEdit({ ...sEdit, code: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={200} placeholder={L('Course name', 'اسم المقرر')} value={sEdit.name} onChange={(e) => setSEdit({ ...sEdit, name: e.target.value })} />
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={sBusy || !sEdit.name.trim()} onClick={() => {
                                if (!codeOk(sEdit.code.trim())) { setErr(ERR_CODE); return; }
                                setSBusy(true); setErr('');
                                acadEdit(c.id, { code: sEdit.code.trim(), name: sEdit.name.trim() })
                                    .then(async () => { await loadAcad(true); setOk(L('Saved.', 'اتحفظ.')); setSEdit(null); find(q); })
                                    .catch(() => setErr(ERR_SAVE))
                                    .finally(() => setSBusy(false));
                            }}>{L('Save', 'حفظ')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setSEdit(null)}>{L('Cancel', 'إلغاء')}</button>
                        </div>
                    </div>
                    : <><div className="azu-admin-row-main">
                        <span className="azu-admin-row-title">{c.name}</span>
                        <span className="azu-admin-row-meta">{c.code || L('No code', 'بدون كود')} · {FACULTIES.find((f) => f.id === c.faculty)?.ar || c.faculty} · {deptLabel(c.dept)} · {YEAR_NAMES[c.year] || c.year} · {c.track} · {L('term', 'الترم')} {c.term}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={sBusy} onClick={() => setSEdit({ id: c.id, code: c.code, name: c.name })}>{L('Edit', 'تعديل')}</button>
                    </div></>}
            </div>)}
        </div>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <datalist id="acad-course-names">{officialNames.map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="acad-track-names">{officialTracks.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="azu-admin-row-actions">
            {sel(fac, (v) => { setFac(v); if (dept === 'geology' && v.startsWith('girls')) setDept(DEPTS[0].id); }, FACULTIES.map((f) => [f.id, `${pickLang(f.en, f.ar)} - ${cityLabel(f.city)}`]))}
            {sel(dept, setDept, DEPTS.filter((d) => !(d.id === 'geology' && fac.startsWith('girls'))).map((d) => [d.id, deptLabel(d.id)]))}
            {sel(year, (v) => setYear(Number(v)), [1, 2, 3, 4].map((y) => [y, YEAR_NAMES[y]]))}
        </div>
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '4px 0 10px' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ track: '', term: 1, code: '', name: '', newTrack: true })}>{L('Add a new section', 'إضافة شعبة جديدة')}</button>
        </div>}
        {add && <div className="azu-admin-row" style={{ display: 'block' }}>
            <p className="azu-admin-note"><b>{add.newTrack ? L('New section (needs a first course)', 'شعبة جديدة (محتاجة أول مقرر)') : L(`New course in ${add.track}`, `مقرر جديد في ${add.track}`)}</b></p>
            {add.newTrack && (() => {
                const avail = officialTracks.filter((n) => !tracks.some((t) => t.name === n));
                const custom = add.track !== '' && !avail.includes(add.track);
                return <>
                    {sel(custom ? '__custom' : add.track, (v) => setAdd({ ...add, track: v === '__custom' ? ' ' : v }),
                        [['', L('Choose the official section…', 'اختار الشعبة الرسمية…')], ...avail.map((n): [string, string] => [n, n]), ['__custom', L('Custom section (outside the bylaw)', 'شعبة مخصصة (خارج اللائحة)')]])}
                    {custom && <input className="azu-input" dir="auto" maxLength={120} placeholder={L('Custom section name', 'اسم الشعبة المخصصة')} value={add.track.trim()} onChange={(e) => setAdd({ ...add, track: e.target.value || ' ' })} />}
                </>;
            })()}
            {add.newTrack && sel(add.term, (v) => setAdd({ ...add, term: Number(v) }), [[1, L('Term 1', 'الترم الأول')], [2, L('Term 2', 'الترم التاني')]])}
            <input className="azu-input" dir="auto" maxLength={30} placeholder={L('Code (optional)', 'الكود (اختياري)')} value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={200} placeholder={L('Course name', 'اسم المقرر')} list="acad-course-names" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>{L('Add', 'إضافة')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>{L('Cancel', 'إلغاء')}</button></div>
        </div>}
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && tracks.length === 0 && <p className="azu-admin-note">{L('No sections or courses for this year.', 'مفيش شعب ولا مقررات للسنة دي.')}</p>}
        {tracks.map((t, i) => <div key={t.name} className="azu-admin-track">
            <div className="azu-admin-track-head">
                <span className="azu-admin-track-title">{t.name}</span>
                <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || i === 0} onClick={() => moveTrack(i, -1)} aria-label={L('Move the section up', 'طلّع الشعبة')}>{L('Up', 'فوق')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || i === tracks.length - 1} onClick={() => moveTrack(i, 1)} aria-label={L('Move the section down', 'نزّل الشعبة')}>{L('Down', 'تحت')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setRen({ from: t.name, to: t.name })}>{L('Rename', 'تغيير الاسم')}</button>
                {confirm === 'T' + t.name
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => acadDeleteTrack(fac, dept, year, t.name), L('The section was deleted.', 'الشعبة اتمسحت.'))}>{L('Confirm deleting the section and its courses', 'تأكيد مسح الشعبة ومقرراتها')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{L('Cancel', 'إلغاء')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm('T' + t.name)}>{L('Delete the section', 'مسح الشعبة')}</button>}
                </div>
            </div>
            {ren && ren.from === t.name && <div className="azu-admin-row-actions">
                <input className="azu-input" dir="auto" maxLength={120} list="acad-track-names" value={ren.to} onChange={(e) => setRen({ from: ren.from, to: e.target.value })} aria-label={L('New section name', 'اسم الشعبة الجديد')} />
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !ren.to.trim() || (ren.to.trim() !== t.name && tracks.some((x) => x.name === ren.to.trim()))}
                    onClick={() => run(() => acadRenameTrack(fac, dept, year, ren.from, ren.to.trim()), L('Renamed.', 'الاسم اتغيّر.'))}>{L('Save', 'حفظ')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRen(null)}>{L('Cancel', 'إلغاء')}</button>
            </div>}
            {[1, 2].map((term) => <div key={term} className="azu-admin-term">
                <p className="azu-admin-term-head">{L('Term', 'الترم')} {term === 1 ? '1' : '2'} ({t.terms[term].length})</p>
                {t.terms[term].map((c, ci, list) => <div key={c.id} className="azu-admin-row">
                    {edit && edit.id === c.id
                        ? <div className="azu-admin-row-main">
                            <input className="azu-input" dir="auto" maxLength={30} placeholder={L('Code', 'الكود')} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
                            <input className="azu-input" dir="auto" maxLength={200} placeholder={L('Course name', 'اسم المقرر')} list="acad-course-names" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                            <div className="azu-admin-row-actions">
                                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.name.trim()} onClick={() => {
                                if (!codeOk(edit.code.trim())) { setErr(ERR_CODE); return; }
                                if (isDup(c.track, c.term, edit.name, edit.code.trim(), c.id)) { setErr(ERR_DUP); return; }
                                void run(() => acadEdit(c.id, { code: edit.code.trim(), name: edit.name.trim() }), L('Saved.', 'اتحفظ.'));
                            }}>{L('Save', 'حفظ')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{L('Cancel', 'إلغاء')}</button></div></div>
                        : <><div className="azu-admin-row-main"><span className="azu-admin-row-title">{c.name}</span><span className="azu-admin-row-meta">{c.code || L('No code', 'بدون كود')}</span></div>
                            <div className="azu-admin-row-actions">
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || ci === 0} onClick={() => moveCourse(list, ci, -1)} aria-label={L('Move the course up', 'طلّع المقرر')}>{L('Up', 'فوق')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || ci === list.length - 1} onClick={() => moveCourse(list, ci, 1)} aria-label={L('Move the course down', 'نزّل المقرر')}>{L('Down', 'تحت')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: c.id, code: c.code, name: c.name })}>{L('Edit', 'تعديل')}</button>
                                {confirm === 'C' + c.id ? <>
                                    <ConfirmDelete name={c.name} busy={busy} onConfirm={() => run(() => acadDelete(c.id), L('The course was deleted.', 'المقرر اتمسح.'))} onCancel={() => setConfirm(null)} /> </>
                                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm('C' + c.id)}>{L('Delete', 'مسح')}</button>}
                            </div></>}
                </div>)}
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setAdd({ track: t.name, term, code: '', name: '', newTrack: false })}>{L(`Add a course to term ${term === 1 ? '1' : '2'}`, `إضافة مقرر للترم ${term === 1 ? '1' : '2'}`)}</button>
            </div>)}
        </div>)}
    </div>;
}
