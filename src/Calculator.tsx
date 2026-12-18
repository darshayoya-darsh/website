import React from 'react';
import { t, useLang, readLang } from './i18n';
import { Icon } from './Icon';
import { pickLang } from './labels';
import { Crumb, Reveal } from './ui';
import { createPortal } from 'react-dom';
import { ACTIVE_GRADES, setActiveGrades, gradeFromPercent, gradeFromGPA, CALC_NOTE } from './data';
import { listGradeScale } from './admin';
import { useAuth } from './auth';
import { call } from './api';
import { humanErr } from './errs';
const GRADE_KEY: Record<string, string> = { Excellent: 'calc.g_excellent', 'Very good': 'calc.g_verygood', Good: 'calc.g_good', Pass: 'calc.g_pass', Fail: 'calc.g_fail' };

/* --- Academic Calculator --- */

type CourseRow = { name: string; hours: string; letter: string };

function gradeOf(letter: string) { const sc = ACTIVE_GRADES; return sc.find(g => g.letter === letter) || sc[sc.length - 1]; }

export function Calculator() {
    useLang();
    /* المقياس بيتقري من جدول grade_scale (اللي بيتعدل من لوحة الإشراف). لو الجدول
       مش موجود أو الشبكة وقعت، ACTIVE_GRADES بيرجع للقائمة المثبتة في الكود. */
    const [, forceScale] = React.useReducer((n: number) => n + 1, 0);
    React.useEffect(() => {
        let alive = true;
        listGradeScale()
            .then((rows) => { if (!alive) return; setActiveGrades(rows.map((r) => ({ en: r.label_en || '', letter: r.letter, pts: Number(r.pts), min: Number(r.min_pct) }))); forceScale(); })
            .catch(() => { /* الجدول مش موجود: القائمة المثبتة شغالة */ });
        return () => { alive = false; };
    }, []);
    const [tab, setTab] = React.useState<'gpa' | 'target'>('gpa');
    const [rows, setRows] = React.useState<CourseRow[]>([
        { name: '', hours: '3', letter: 'B' },
        { name: '', hours: '3', letter: 'B' },
        { name: '', hours: '2', letter: 'C+' },
    ]);
    const [priorHours, setPriorHours] = React.useState('');
    const [priorGpa, setPriorGpa] = React.useState('');
    const [tCgpa, setTCgpa] = React.useState('');
    const [tDone, setTDone] = React.useState('');
    const [tPlanned, setTPlanned] = React.useState('18');
    const [tTarget, setTTarget] = React.useState('3.7');
    const session = useAuth();
    const [savedRows, setSavedRows] = React.useState<{ id: number; kind: string; summary: string; created_at: string }[]>([]);
    const [saveMsg, setSaveMsg] = React.useState('');
    const [saving, setSaving] = React.useState(false);
    const loadSaved = React.useCallback(() => {
        if (!session) { setSavedRows([]); return; }
        call('/calc_saves?select=id,kind,summary,created_at&order=created_at.desc&limit=20', {}, true)
            .then((r) => r.json()).then(setSavedRows).catch(() => setSavedRows([]));
    }, [session?.user.id]);
    React.useEffect(() => { loadSaved(); }, [loadSaved]);

    const setRow = (i: number, patch: Partial<CourseRow>) => setRows(rs => rs.map((r, j) => j === i ? { ...r, ...patch } : r));

    const valid = rows.filter(r => parseFloat(r.hours) > 0);
    const semHours = valid.reduce((s, r) => s + parseFloat(r.hours), 0);
    const semPoints = valid.reduce((s, r) => s + parseFloat(r.hours) * gradeOf(r.letter).pts, 0);
    const gpa = semHours > 0 ? semPoints / semHours : 0;
    const ph = parseFloat(priorHours) || 0;
    const pg = parseFloat(priorGpa) || 0;
    const hasPrior = ph > 0 && pg > 0;
    const cgpa = hasPrior && semHours > 0 ? (semPoints + pg * ph) / (semHours + ph) : hasPrior ? pg : gpa;

    const d = parseFloat(tDone) || 0;
    const g = parseFloat(tCgpa) || 0;
    const p = parseFloat(tPlanned) || 0;
    /* named tgt, not t: a local `t` shadows the translation function and the
       page threw "not a function" the moment it was rendered. */
    const tgt = parseFloat(tTarget) || 0;
    const needed = d >= 0 && g >= 0 && p > 0 ? (tgt * (d + p) - g * d) / p : NaN;
    /* لو الطالب وصل الهدف، المعادلة بترجع رقم سالب، والرقم السالب مش GPA مطلوب:
       بنعرض صفر بدل ما نقول «-2.50». الرسالة نفسها بتقول إنه وصل الهدف. */
    const neededShown = isFinite(needed) ? Math.max(0, needed) : NaN;

    const saveCalc = async () => {
        if (!session) return;
        setSaving(true); setSaveMsg('');
        try {
            const body = tab === 'gpa'
                ? {
                    kind: 'gpa',
                    summary: `${t('calc.sem_gpa')}: ${semHours ? gpa.toFixed(2) : '—'} · ${t('calc.cgpa')}: ${(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}`,
                    detail: { rows: rows.filter((r) => parseFloat(r.hours) > 0), priorHours, priorGpa, gpa: semHours ? Number(gpa.toFixed(2)) : null, cgpa: (hasPrior || semHours) ? Number(cgpa.toFixed(2)) : null, semHours },
                }
                : {
                    kind: 'target',
                    summary: `${t('calc.required')}: ${isFinite(neededShown) ? neededShown.toFixed(2) : '—'} · ${t('calc.upcoming_hours')}: ${p}`,
                    detail: { tCgpa, tDone, tPlanned, tTarget, needed: isFinite(neededShown) ? Number(neededShown.toFixed(2)) : null },
                };
            await call('/calc_saves', { method: 'POST', body: JSON.stringify(body), headers: { Prefer: 'return=minimal' } }, true);
            setSaveMsg(t('calc.saved'));
            loadSaved();
        } catch (e) { setSaveMsg(humanErr(e, t('calc.save_err'))); }
        setSaving(false);
    };
    const delSaved = async (id: number) => {
        try { await call(`/calc_saves?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, true); loadSaved(); }
        catch (e) { setSaveMsg(humanErr(e, t('calc.save_err'))); }
    };
    /* A real PDF file would need an Arabic font embedded inside it. The browser's own
       print-to-PDF already has the font and shapes the Arabic correctly, so the export
       fills a hidden print sheet with the current result and opens the print dialog,
       where "Save as PDF" gives a clean one-page file. */
    const [printHtml, setPrintHtml] = React.useState('');
    const exportPdf = () => {
        const esc = (v: string) => v.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
        const body = tab === 'gpa'
            ? `<h2>${esc(t('calc.sem_gpa'))}: ${semHours ? gpa.toFixed(2) : '—'}</h2>
               <p>${esc(t('calc.sem_hours'))}: ${semHours || '—'} · ${esc(t('calc.cgpa'))}: ${(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}</p>
               <table><thead><tr><th>${esc(t('calc.course_ph', { n: 1 }).replace('1', '').trim() || 'Course')}</th><th>${esc(t('calc.hours'))}</th><th>${esc(t('calc.grade'))}</th></tr></thead><tbody>
               ${rows.filter((r) => parseFloat(r.hours) > 0).map((r) => `<tr><td>${esc(r.name || '—')}</td><td>${esc(r.hours)}</td><td>${esc(r.letter)}</td></tr>`).join('')}
               </tbody></table>`
            : `<h2>${esc(t('calc.required'))}: ${isFinite(neededShown) ? neededShown.toFixed(2) : '—'}</h2>
               <p>${esc(t('calc.cur_cgpa'))}: ${esc(tCgpa || '—')} · ${esc(t('calc.done_hours'))}: ${esc(tDone || '—')} · ${esc(t('calc.upcoming_hours'))}: ${esc(tPlanned || '—')}</p>`;
        setPrintHtml(`<h1>AZU Science — ${esc(t('nav.calc'))}</h1><p dir="${readLang() === 'ar' ? 'rtl' : 'ltr'}" style="text-align:right;font-size:11px;color:#6a7d7e">${new Date().toLocaleString(readLang() === 'ar' ? 'ar-EG' : 'en-GB')}</p>${body}<p style="margin-top:18px;font-size:11px;color:#6a7d7e">${esc(t('calc.note'))}</p>`);
        setTimeout(() => window.print(), 250);
    };
    const tabBtn = (id: 'gpa' | 'target', label: string, icon: string) =>
        <button type="button" className={`azu-tab${tab === id ? ' is-on' : ''}`} onClick={() => setTab(id)}>
            <Icon name={icon} size={16} /> {label}
        </button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.calc') }]} />
        <div className="azu-kicker">{t('calc.kicker')}</div>
        <h1 className="azu-title">{t('calc.title')}</h1>
        <p className="azu-lead">{t('calc.lead')}</p>

        <div className="azu-tabs">{tabBtn('gpa', t('calc.tab_gpa'), 'calc')}{tabBtn('target', t('calc.tab_target'), 'target')}</div>

        {tab === 'gpa' && <>
            <div className="azu-calc-card">
                <h3>{t('calc.sem_courses')}</h3>
                <div className="azu-calc-rows">
                    {rows.map((r, i) => <div key={i} className="azu-calc-row">
                        <input className="azu-input" placeholder={t('calc.course_ph', { n: i + 1 })} value={r.name} onChange={e => setRow(i, { name: e.target.value })} />
                        <input className="azu-input azu-input-num" type="number" min="1" max="12" step="1" value={r.hours} title={t('calc.hours')} onChange={e => setRow(i, { hours: e.target.value })} />
                        <select className="azu-input" value={r.letter} title={t('calc.grade')} onChange={e => setRow(i, { letter: e.target.value })}>
                            {ACTIVE_GRADES.map(gr => <option key={gr.letter} value={gr.letter}>{gr.letter} — {pickLang(gr.en, t(GRADE_KEY[gr.en]))}</option>)}
                        </select>
                        <button type="button" className="azu-calc-del" aria-label={t('calc.delete')} onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>×</button>
                    </div>)}
                </div>
                <button type="button" className="azu-btn-ghost" onClick={() => setRows(rs => [...rs, { name: '', hours: '3', letter: 'B' }])}>{t('calc.add_course')}</button>
            </div>

            <div className="azu-calc-card">
                <h3>{t('calc.prior')} <small>{t('calc.optional')}</small></h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">{t('calc.done_hours')}<input className="azu-input" type="number" min="0" value={priorHours} onChange={e => setPriorHours(e.target.value)} placeholder={t('calc.ph_60')} /></label>
                    <label className="azu-field">{t('calc.cur_cgpa')}<input className="azu-input" type="number" min="0" max="4" step="0.01" value={priorGpa} onChange={e => setPriorGpa(e.target.value)} placeholder={t('calc.ph_285')} /></label>
                </div>
            </div>

            <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>{t('calc.sem_gpa')}</span><strong>{semHours ? gpa.toFixed(2) : '—'}</strong><small>{semHours ? pickLang(gradeFromGPA(gpa), t(GRADE_KEY[gradeFromGPA(gpa)] || 'calc.g_pass')) : ''}</small></div>
                <div className="azu-calc-stat"><span>{t('calc.sem_hours')}</span><strong>{semHours || '—'}</strong><small>{t('calc.credit_hours')}</small></div>
                <div className="azu-calc-stat"><span>{t('calc.cgpa')}</span><strong>{(hasPrior || semHours) ? cgpa.toFixed(2) : '—'}</strong><small>{(hasPrior || semHours) ? pickLang(gradeFromGPA(cgpa), t(GRADE_KEY[gradeFromGPA(cgpa)] || 'calc.g_pass')) : ''}</small></div>
            </div>
        </>}

        {tab === 'target' && <>
            <div className="azu-calc-card">
                <h3>{t('calc.target_h')}</h3>
                <div className="azu-calc-grid2">
                    <label className="azu-field">{t('calc.cur_cgpa')}<input className="azu-input" type="number" min="0" max="4" step="0.01" value={tCgpa} onChange={e => setTCgpa(e.target.value)} placeholder={t('calc.ph_250')} /></label>
                    <label className="azu-field">{t('calc.done_hours')}<input className="azu-input" type="number" min="0" value={tDone} onChange={e => setTDone(e.target.value)} placeholder={t('calc.ph_60')} /></label>
                    <label className="azu-field">{t('calc.upcoming_hours')}<input className="azu-input" type="number" min="1" value={tPlanned} onChange={e => setTPlanned(e.target.value)} placeholder={t('calc.ph_18')} /></label>
                    <label className="azu-field">{t('calc.target_grade')}
                        <select className="azu-input" value={tTarget} onChange={e => setTTarget(e.target.value)}>
                            <option value="4">{t('calc.opt_aplus')}</option>
                            <option value="3.7">{t('calc.opt_a')}</option>
                            <option value="2.7">{t('calc.opt_b')}</option>
                            <option value="2">{t('calc.opt_c')}</option>
                        </select>
                    </label>
                </div>
            </div>
            {p > 0 && g >= 0 && (tCgpa !== '' || tDone !== '') && <div className="azu-calc-result">
                <div className="azu-calc-stat"><span>{t('calc.required')}</span><strong>{isFinite(neededShown) ? neededShown.toFixed(2) : '—'}</strong><small>{isFinite(needed) && needed <= 4 && needed >= 0 ? pickLang(gradeFromGPA(needed), t(GRADE_KEY[gradeFromGPA(needed)] || 'calc.g_pass')) : ''}</small></div>
                <div className="azu-calc-msg">
                    {!isFinite(needed) ? t('calc.msg_enter') :
                        needed > 4 ? t('calc.msg_impossible') :
                        needed <= 0 ? t('calc.msg_done') :
                        needed > 3.3 ? t('calc.msg_hard') :
                        t('calc.msg_ok')}
                </div>
            </div>}
        </>}

        <div className="azu-calc-card azu-calc-save">
            <h3>{t('calc.saved_h')}</h3>
            {!session && <p className="azu-admin-note">{t('calc.save_signin')}</p>}
            {session && <>
                <p>
                    <button type="button" className="azu-btn azu-btn-primary" disabled={saving} onClick={saveCalc}>{t('calc.save')}</button>{' '}
                    <button type="button" className="azu-btn azu-btn-outline" onClick={exportPdf}>{t('calc.export_pdf')}</button>
                </p>
                <p className="azu-admin-note">{t('calc.pdf_hint')}</p>
                {saveMsg && <p className="azu-admin-note" role="status">{saveMsg}</p>}
                <p className="azu-admin-note">{t('calc.saved_note')}</p>
                {savedRows.length === 0 ? <p className="azu-sched-empty">{t('calc.saved_empty')}</p> :
                    <ul className="azu-ticks">
                        {savedRows.map((r) => <li key={r.id}>
                            <bdi>{r.summary}</bdi> · <span dir="ltr">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>{' '}
                            <button type="button" className="azu-dict-relbtn" onClick={() => delSaved(r.id)}>{t('calc.saved_del')}</button>
                        </li>)}
                    </ul>}
            </>}
        </div>

        <Reveal className="azu-speccard">
            <h3>{t('calc.scale')}</h3>
            <div className="azu-calc-table-wrap">
                <table className="azu-calc-table">
                    <thead><tr><th>{t('calc.th_letter')}</th><th>{t('calc.th_points')}</th><th>{t('calc.th_pct')}</th><th>{t('calc.th_grade')}</th></tr></thead>
                    <tbody>
                        {ACTIVE_GRADES.map(gr => <tr key={gr.letter}>
                            <td><strong>{gr.letter}</strong></td>
                            <td>{gr.pts.toFixed(1)}</td>
                            <td>{gr.letter === 'F' ? t('calc.below50') : gr.min === 90 ? '90 – 100%' : `${gr.min}% – < ${ACTIVE_GRADES[ACTIVE_GRADES.indexOf(gr) - 1].min}%`}</td>
                            <td>{pickLang(gr.en, t(GRADE_KEY[gr.en]))}</td>
                        </tr>)}
                    </tbody>
                </table>
            </div>
        </Reveal>

        <div className="azu-notice">
            <span className="azu-tag">{t('calc.note_tag')}</span>
            <p>{pickLang(CALC_NOTE, t('calc.note'))}</p>
        </div>
        {printHtml && createPortal(<div className="azu-print-sheet" dir="rtl" dangerouslySetInnerHTML={{ __html: printHtml }} />, document.body)}
    </section>;
}
