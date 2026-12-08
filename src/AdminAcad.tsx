import React from 'react';
import { t as tr } from './i18n';
import { FACULTIES, YEAR_NAMES } from './data';
import { BYLAW, bylawTracksFromCode } from './bylaw';
import { loadAcad } from './acadStore';
import { acadSearch, acadList, acadAdd, acadEdit, acadDelete, acadRenameTrack, acadDeleteTrack, acadSetTrackPos, acadSwapPos, type AcadAdminRow } from './admin';

const DEPTS: { id: string; ar: string }[] = [
    { id: 'physics-math', ar: 'الفيزياء والرياضيات' }, { id: 'chemistry', ar: 'الكيمياء' }, { id: 'geology', ar: 'الجيولوجيا' }, { id: 'biology', ar: 'الأحياء' },
].filter((d) => d.id in BYLAW);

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
    const find = React.useCallback((term: string) => {
        if (term.trim().length < 2) { setSRows(null); return; }
        setSBusy(true); setErr('');
        acadSearch(term).then(setSRows).catch(() => setErr(tr('adm.t.could_not_run_the_search_try_again'))).finally(() => setSBusy(false));
    }, []);
    const load = React.useCallback(() => { setRows(null); setErr(''); acadList(fac, dept, year).then(setRows).catch(() => setErr(tr('adm.t.could_not_load_the_courses_try_again'))); }, [fac, dept, year]);
    React.useEffect(() => { load(); setConfirm(null); setEdit(null); setAdd(null); setRen(null); }, [load]);
    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); await loadAcad(true); setOk(msg); setConfirm(null); setEdit(null); setAdd(null); setRen(null); load(); }
        catch { setErr(tr('adm.t.could_not_save_try_again')); load(); } finally { setBusy(false); }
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
        if (!name || !track) { setErr(tr('adm.t.enter_the_section_name_and_the_course_name')); return; }
        if (add.newTrack && tracks.some((t) => t.name === track)) { setErr(tr('adm.t.the_section_name_already_exists')); return; }
        if (!codeOk(code)) { setErr(tr('adm.t.the_code_format_does_not_match_the_bylaw_a_valid_example_151')); return; }
        if (isDup(add.track, add.term, name, code)) { setErr(tr('adm.t.the_course_already_exists_in_this_section_and_term')); return; }
        const tp = add.newTrack ? Math.max(-1, ...tracks.map((t) => t.pos)) + 1 : tracks.find((t) => t.name === track)?.pos ?? 0;
        void run(() => acadAdd({ faculty: fac, dept, year, track, track_pos: tp, term: add.term, pos: nextPos(track, add.term), code, name }), tr('adm.t.added'));
    };
    const moveTrack = (i: number, d: number) => {
        const a = tracks[i], b = tracks[i + d]; if (!a || !b) return;
        void run(async () => { await acadSetTrackPos(fac, dept, year, a.name, b.pos); await acadSetTrackPos(fac, dept, year, b.name, a.pos); }, tr('adm.t.the_order_was_changed'));
    };
    const moveCourse = (list: AcadAdminRow[], i: number, d: number) => { const a = list[i], b = list[i + d]; if (a && b) void run(() => acadSwapPos(a, b), tr('adm.t.the_order_was_changed')); };
    const sel = (v: string | number, on: (v: string) => void, opts: [string | number, string][]) =>
        <select className="azu-input" value={v} onChange={(e) => on(e.target.value)}>{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.tab.acad')}{rows ? ` (${rows.length})` : ''}</h3>
        <p className="azu-admin-note">{tr('adm.t.each_faculty_has_its_own_copy_editing_a_course_in_one_facult')}</p>
        <div className="azu-admin-search">
            <h4 className="azu-admin-h">{tr('adm.t.find_a_course_anywhere')}</h4>
            <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.find_a_course_anywhere_name_or_code_for_example_151')} value={q}
                onChange={(e) => { setQ(e.target.value); find(e.target.value); }} aria-label={tr('adm.t.search_every_course')} />
            {sBusy && <p className="azu-admin-note" dir="auto">{tr('adm.t.searching')}</p>}
            {!sBusy && sRows && sRows.length === 0 && <p className="azu-admin-note" dir="auto">No course matches "{q.trim()}".</p>}
            {!sBusy && !!sRows?.length && <p className="azu-admin-note" dir="auto">{sRows.length} match{sRows.length === 1 ? '' : 'es'} across every faculty, department and year</p>}
            {(sRows || []).map((c) => <div key={c.id} className="azu-admin-row">
                {sEdit && sEdit.id === c.id
                    ? <div className="azu-admin-row-main">
                        <input className="azu-input" dir="auto" maxLength={30} placeholder={tr('adm.t.code')} value={sEdit.code} onChange={(e) => setSEdit({ ...sEdit, code: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={200} placeholder={tr('adm.t.course_name')} value={sEdit.name} onChange={(e) => setSEdit({ ...sEdit, name: e.target.value })} />
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={sBusy || !sEdit.name.trim()} onClick={() => {
                                if (!codeOk(sEdit.code.trim())) { setErr(tr('adm.t.the_code_format_does_not_match_the_bylaw_a_valid_example_151')); return; }
                                setSBusy(true); setErr('');
                                acadEdit(c.id, { code: sEdit.code.trim(), name: sEdit.name.trim() })
                                    .then(async () => { await loadAcad(true); setOk(tr('adm.t.saved')); setSEdit(null); find(q); })
                                    .catch(() => setErr(tr('adm.t.could_not_save_try_again')))
                                    .finally(() => setSBusy(false));
                            }}>{tr('adm.t.save')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setSEdit(null)}>{tr('adm.t.cancel')}</button>
                        </div>
                    </div>
                    : <><div className="azu-admin-row-main">
                        <span className="azu-admin-row-title">{c.name}</span>
                        <span className="azu-admin-row-meta">{c.code || tr('adm.t.no_code')} · {FACULTIES.find((f) => f.id === c.faculty)?.ar || c.faculty} · {DEPTS.find((d) => d.id === c.dept)?.ar || c.dept} · {YEAR_NAMES[c.year] || c.year} · {c.track} · {tr('adm.t.term')} {c.term}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={sBusy} onClick={() => setSEdit({ id: c.id, code: c.code, name: c.name })}>{tr('adm.t.edit')}</button>
                    </div></>}
            </div>)}
        </div>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <datalist id="acad-course-names">{officialNames.map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="acad-track-names">{officialTracks.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="azu-admin-row-actions">
            {sel(fac, (v) => { setFac(v); if (dept === 'geology' && v.startsWith('girls')) setDept(DEPTS[0].id); }, FACULTIES.map((f) => [f.id, `${f.ar} - ${f.city}`]))}
            {sel(dept, setDept, DEPTS.filter((d) => !(d.id === 'geology' && fac.startsWith('girls'))).map((d) => [d.id, d.ar]))}
            {sel(year, (v) => setYear(Number(v)), [1, 2, 3, 4].map((y) => [y, YEAR_NAMES[y]]))}
        </div>
        {rows && !add && <div className="azu-admin-row-actions" style={{ margin: '4px 0 10px' }}>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => setAdd({ track: '', term: 1, code: '', name: '', newTrack: true })}>{tr('adm.t.add_a_new_section')}</button>
        </div>}
        {add && <div className="azu-admin-row" style={{ display: 'block' }}>
            <p className="azu-admin-note"><b>{add.newTrack ? tr('adm.t.new_section_first_course') : add.track}</b></p>
            {add.newTrack && (() => {
                const avail = officialTracks.filter((n) => !tracks.some((t) => t.name === n));
                const custom = add.track !== '' && !avail.includes(add.track);
                return <>
                    {sel(custom ? '__custom' : add.track, (v) => setAdd({ ...add, track: v === '__custom' ? ' ' : v }),
                        [['', tr('adm.t.choose_official_section')], ...avail.map((n): [string, string] => [n, n]), ['__custom', tr('adm.t.custom_section')]])}
                    {custom && <input className="azu-input" dir="auto" maxLength={120} placeholder={tr('adm.t.custom_section_name')} value={add.track.trim()} onChange={(e) => setAdd({ ...add, track: e.target.value || ' ' })} />}
                </>;
            })()}
            {add.newTrack && sel(add.term, (v) => setAdd({ ...add, term: Number(v) }), [[1, `${tr('adm.t.term')} 1`], [2, `${tr('adm.t.term')} 2`]])}
            <input className="azu-input" dir="auto" maxLength={30} placeholder={tr('adm.t.code_optional')} value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={200} placeholder={tr('adm.t.course_name')} list="acad-course-names" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={saveAdd}>{tr('adm.t.add')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAdd(null)}>{tr('adm.t.cancel')}</button></div>
        </div>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && tracks.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_sections_or_courses_for_this_year')}</p>}
        {tracks.map((t, i) => <div key={t.name} className="azu-admin-track">
            <div className="azu-admin-track-head">
                <span className="azu-admin-track-title">{t.name}</span>
                <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || i === 0} onClick={() => moveTrack(i, -1)} aria-label={tr('adm.t.move_the_section_up')}>{tr('adm.t.up')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || i === tracks.length - 1} onClick={() => moveTrack(i, 1)} aria-label={tr('adm.t.move_the_section_down')}>{tr('adm.t.down')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setRen({ from: t.name, to: t.name })}>{tr('adm.t.rename')}</button>
                {confirm === 'T' + t.name
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => acadDeleteTrack(fac, dept, year, t.name), tr('adm.t.the_section_was_deleted'))}>{tr('adm.t.confirm_deleting_the_section_and_its_courses')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm('T' + t.name)}>{tr('adm.t.delete_the_section')}</button>}
                </div>
            </div>
            {ren && ren.from === t.name && <div className="azu-admin-row-actions">
                <input className="azu-input" dir="auto" maxLength={120} list="acad-track-names" value={ren.to} onChange={(e) => setRen({ from: ren.from, to: e.target.value })} aria-label={tr('adm.t.new_section_name')} />
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !ren.to.trim() || (ren.to.trim() !== t.name && tracks.some((x) => x.name === ren.to.trim()))}
                    onClick={() => run(() => acadRenameTrack(fac, dept, year, ren.from, ren.to.trim()), tr('adm.t.renamed'))}>{tr('adm.t.save')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRen(null)}>{tr('adm.t.cancel')}</button>
            </div>}
            {[1, 2].map((term) => <div key={term} className="azu-admin-term">
                <p className="azu-admin-term-head">{tr('adm.t.term')} {term} ({t.terms[term].length})</p>
                {t.terms[term].map((c, ci, list) => <div key={c.id} className="azu-admin-row">
                    {edit && edit.id === c.id
                        ? <div className="azu-admin-row-main">
                            <input className="azu-input" dir="auto" maxLength={30} placeholder={tr('adm.t.code')} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
                            <input className="azu-input" dir="auto" maxLength={200} placeholder={tr('adm.t.course_name')} list="acad-course-names" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                            <div className="azu-admin-row-actions">
                                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !edit.name.trim()} onClick={() => {
                                if (!codeOk(edit.code.trim())) { setErr(tr('adm.t.the_code_format_does_not_match_the_bylaw_a_valid_example_151')); return; }
                                if (isDup(c.track, c.term, edit.name, edit.code.trim(), c.id)) { setErr(tr('adm.t.the_course_already_exists_in_this_section_and_term')); return; }
                                void run(() => acadEdit(c.id, { code: edit.code.trim(), name: edit.name.trim() }), tr('adm.t.saved_toast'));
                            }}>{tr('adm.t.save')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{tr('adm.t.cancel')}</button></div></div>
                        : <><div className="azu-admin-row-main"><span className="azu-admin-row-title">{c.name}</span><span className="azu-admin-row-meta">{c.code || tr('adm.t.no_code')}</span></div>
                            <div className="azu-admin-row-actions">
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || ci === 0} onClick={() => moveCourse(list, ci, -1)} aria-label={tr('adm.t.move_the_course_up')}>{tr('adm.t.up')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || ci === list.length - 1} onClick={() => moveCourse(list, ci, 1)} aria-label={tr('adm.t.move_the_course_down')}>{tr('adm.t.down')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: c.id, code: c.code, name: c.name })}>{tr('adm.t.edit')}</button>
                                {confirm === 'C' + c.id
                                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => run(() => acadDelete(c.id), tr('adm.t.the_course_was_deleted'))}>{tr('adm.t.confirm_deletion')}</button>
                                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{tr('adm.t.cancel')}</button></>
                                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm('C' + c.id)}>{tr('adm.t.delete')}</button>}
                            </div></>}
                </div>)}
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setAdd({ track: t.name, term, code: '', name: '', newTrack: false })}>Add a course to term {term === 1 ? '1' : '2'}</button>
            </div>)}
        </div>)}
    </div>;
}
