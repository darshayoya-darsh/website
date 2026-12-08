import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { Icon } from './Icon';
import {
    contentList, draftList, draftSave, draftDrop, contentPublish, faqListAdmin, faqSave, faqDelete,
    switchesList, switchSet, progList, progSave, histList, histUndo,
    type ContentRow, type ContentDraft, type FaqRow, type SwitchRow, type ProgRow, type HistRow,
} from './admin';
import { SITE_TEXT, SITE_SWITCHES, loadSite, resetSite, type TextDef } from './siteStore';
import { PROGRAMS } from './data';
import { LabAdmin } from './LabAdmin';
import { ResAdmin } from './ResAdmin';
import { DictAdmin } from './DictAdmin';
import { humanErr } from './errs';
import { ConfirmDialog } from './ConfirmDialog';

/* Super admin: edit the site's own text, contacts, FAQ, section switches and
   program open/close. Text edits are saved as a draft first, then published.
   Every published change lands in the change log and can be undone. */

type Section = 'text' | 'faq' | 'switches' | 'programs' | 'lab' | 'research' | 'dict' | 'history';

const HOURS_MAX = 120;

function validate(t: TextDef, raw: string): string {
    const v = raw.trim();
    if (v.length > t.max) return `Maximum ${t.max} characters.`;
    if (t.url && v !== '' && !/^https:\/\/[^\s]{4,300}$/.test(v)) return 'The link must start with https://';
    if (t.key === 'contact.email' && v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email.';
    if (t.key === 'contact.whatsapp' && v !== '' && !/^\d{8,15}$/.test(v)) return 'Digits only in international format, 8 to 15 digits.';
    return '';
}

export function SiteContentAdmin() {
    const [sec, setSec] = React.useState<Section>('text');
    const [pub, setPub] = React.useState<ContentRow[] | null>(null);
    const [drafts, setDrafts] = React.useState<ContentDraft[]>([]);
    const [faq, setFaq] = React.useState<FaqRow[] | null>(null);
    const [sw, setSw] = React.useState<SwitchRow[] | null>(null);
    const [prog, setProg] = React.useState<ProgRow[] | null>(null);
    const [hist, setHist] = React.useState<HistRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [askPub, setAskPub] = React.useState(false);
    const [askDrop, setAskDrop] = React.useState(false);

    const load = React.useCallback(() => {
        setErr('');
        Promise.all([contentList(), draftList(), faqListAdmin(), switchesList(), progList(), histList()])
            .then(([p, d, f, s, g, h]) => { setPub(p); setDrafts(d); setFaq(f); setSw(s); setProg(g); setHist(h); })
            .catch(() => setErr(tr('adm.t.could_not_load_the_content_try_again')));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(humanErr(e, tr('adm.t.could_not_save_try_again'))); load(); }
        finally { setBusy(false); }
    };

    const draftOf = (key: string) => drafts.find((d) => d.key === key);
    const pubOf = (key: string) => (pub || []).find((p) => p.key === key);
    const effective = (t: TextDef) => { const p = pubOf(t.key); return p ? p.value : t.def; };

    const tabs: [Section, string, string][] = [
        ['text', 'Site text', 'journal'],
        ['faq', 'FAQ', 'brain'],
        ['switches', 'Site sections', 'globe'],
        ['programs', 'Programmes', 'cap'],
        ['lab', 'Simulation lab', 'flask'],
        ['research', 'Research sources', 'microscope'],
        ['dict', 'Dictionary and periodic table', 'brain'],
        ['history', 'Edit history', 'clock'],
    ];

    const draftCount = drafts.length;
    /* Exactly what publishing will change: label, the live value and the new one. */
    const clip = (v: string) => { const t = v.replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 57)}…` : t; };
    const draftLines = drafts.map((d) => {
        const def = SITE_TEXT.find((t) => t.key === d.key);
        const live = pubOf(d.key)?.value ?? def?.def ?? '';
        return `${def?.label ?? d.key}: «${clip(live) || 'empty'}» → «${clip(d.value) || 'empty'}»`;
    });

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.site_content')}</h3>
        <p className="azu-admin-note">{tr('adm.t.edit_site_text_contact_details_and_the_faq_show_or_hide_sect')}</p>

        <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            {tabs.map(([id, label, icon]) => <button key={id} type="button" className={`azu-btn azu-btn-sm ${sec === id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => { setSec(id); setOk(''); setErr(''); }}>
                <Icon name={icon} size={14} /> {label}
            </button>)}
        </div>

        {sec === 'text' && <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || draftCount === 0}
                onClick={() => setAskPub(true)}>Publish changes{draftCount ? ` (${draftCount})` : ''}</button>
            {draftCount > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                onClick={() => setAskDrop(true)}>{tr('adm.t.discard_all_drafts')}</button>}
        </div>}

        {askPub && <ConfirmDialog
            title={tr('adm.t.publish_the_changes')}
            text={`${draftCount} change(s) will appear to every visitor at once. You can undo any of them from Edit history.`}
            items={draftLines}
            moreLabel={(n) => `and ${n} more change(s)`}
            confirmLabel={`Publish ${draftCount} change(s)`} busy={busy}
            onConfirm={() => { setAskPub(false); void run(async () => { await contentPublish(); }, 'The changes were published to the site.'); }}
            onCancel={() => setAskPub(false)} />}
        {askDrop && <ConfirmDialog
            title={tr('adm.t.discard_all_drafts')}
            text={`${draftCount} draft(s) will be deleted and the site stays exactly as it is now. This cannot be undone.`}
            items={draftLines.map((x) => x.split(' → ')[0])}
            moreLabel={(n) => `and ${n} more draft(s)`}
            confirmLabel={`Discard ${draftCount} draft(s)`} busy={busy}
            onConfirm={() => { setAskDrop(false); void run(async () => { for (const d of drafts) await draftDrop(d.key); }, 'The drafts were discarded.'); }}
            onCancel={() => setAskDrop(false)} />}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        {sec === 'text' && (!pub ? <p className="azu-admin-note">{tr('adm.t.one_moment')}</p> : <div>
            {SITE_TEXT.map((t) => <TextRow key={t.key} t={t} live={effective(t)} draft={draftOf(t.key)}
                busy={busy} onSave={(v) => void run(() => draftSave(t.key, v), 'The draft was saved. Press publish for it to appear to students.')}
                onDrop={() => void run(() => draftDrop(t.key), 'Reverted to the published value.')} />)}
        </div>)}

        {sec === 'faq' && <FaqSection rows={faq} busy={busy} run={run} />}
        {sec === 'switches' && <SwitchSection rows={sw} busy={busy} run={run} />}
        {sec === 'programs' && <ProgSection rows={prog} busy={busy} run={run} />}
        {sec === 'lab' && <LabAdmin />}
        {sec === 'research' && <ResAdmin />}
        {sec === 'dict' && <DictAdmin />}
        {sec === 'history' && <HistSection rows={hist} busy={busy} run={run} />}
    </div>;
}

function TextRow({ t, live, draft, busy, onSave, onDrop }: {
    t: TextDef; live: string; draft?: ContentDraft; busy: boolean; onSave: (v: string) => void; onDrop: () => void;
}) {
    const [v, setV] = React.useState(draft ? draft.value : live);
    React.useEffect(() => { setV(draft ? draft.value : live); }, [draft?.value, live, draft]);
    const bad = validate(t, v);
    const changed = v.trim() !== live;
    return <div className="azu-admin-track" style={{ marginBottom: 12 }}>
        <p className="azu-admin-term-head" dir="auto">{t.label}</p>
        <p className="azu-admin-row-meta" dir="auto">Currently published: {live === '' ? '(empty)' : live}</p>
        {t.multi
            ? <textarea className="azu-input azu-textarea" dir="auto" rows={3} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />
            : <input className="azu-input" dir={t.url || t.key === 'contact.email' || t.key === 'contact.whatsapp' ? 'ltr' : 'rtl'} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />}
        {t.hint && <p className="azu-admin-row-meta" dir="auto">{t.hint}</p>}
        {bad && <p className="azu-admin-err" dir="auto" role="alert">{bad}</p>}
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad || !changed} onClick={() => onSave(v.trim())}>{tr('adm.t.save_as_draft')}</button>
            {draft && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={onDrop}>{tr('adm.t.revert_to_published')}</button>}
            {draft && <span className="azu-admin-row-meta" dir="auto">{tr('adm.t.unpublished_draft')}</span>}
        </div>
    </div>;
}

function FaqSection({ rows, busy, run }: { rows: FaqRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    const [edit, setEdit] = React.useState<{ id: number | null; q: string; a: string; pos: number; status: 'live' | 'hidden' } | null>(null);
    const [confirm, setConfirm] = React.useState<number | null>(null);
    if (!rows) return <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>;
    const bad = edit ? (edit.q.trim().length < 4 ? 'The question is too short.' : edit.a.trim().length < 4 ? 'The answer is too short.' : edit.q.length > 300 ? 'The question is longer than 300 characters.' : edit.a.length > 4000 ? 'The answer is longer than 4000 characters.' : '') : '';
    const save = () => {
        if (!edit || bad) return;
        void run(() => faqSave(edit.id, { pos: edit.pos, q: edit.q.trim(), a: edit.a.trim(), status: edit.status }), edit.id === null ? 'The question was added.' : 'The question was updated.');
        setEdit(null);
    };
    return <div>
        <p className="azu-admin-note">{tr('adm.t.the_questions_shown_on_the_faq_page_if_no_question_is_publis')}</p>
        <p className="azu-admin-row-meta" dir="auto">{tr('adm.t.questions_in_panel', { n: rows.length, p: rows.filter((r) => r.status === 'live').length })}</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={300} placeholder={tr('adm.t.question_2')} value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                    <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder={tr('adm.t.answer')} value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                    <div className="azu-admin-row-actions">
                        <select className="azu-input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as 'live' | 'hidden' })} aria-label={tr('adm.t.status_3')}>
                            <option value="live">{tr('adm.t.published')}</option>
                            <option value="hidden">{tr('adm.t.hidden')}</option>
                        </select>
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>{tr('adm.t.save')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{tr('adm.t.cancel')}</button>
                    </div>
                    {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title" dir="auto">{r.q}</span>
                        <span className="azu-admin-row-meta">{r.status === 'live' ? tr('adm.t.published') : tr('adm.t.hidden')} · {tr('adm.t.order_n', { n: r.pos })}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, q: r.q, a: r.a, pos: r.pos, status: r.status })}>{tr('adm.t.edit')}</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => { setConfirm(null); void run(() => faqDelete(r.id), 'The question was deleted.'); }}>{tr('adm.t.confirm_deletion')}</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>{tr('adm.t.cancel')}</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>{tr('adm.t.delete')}</button>}
                    </div>
                </>}
        </div>)}
        {edit && edit.id === null
            ? <div className="azu-admin-track">
                <p className="azu-admin-term-head">{tr('adm.t.new_question')}</p>
                <input className="azu-input" dir="auto" maxLength={300} placeholder={tr('adm.t.question_2')} value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder={tr('adm.t.answer')} value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>{tr('adm.t.add')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{tr('adm.t.cancel')}</button>
                </div>
                {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
            </div>
            : <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                    onClick={() => setEdit({ id: null, q: '', a: '', pos: Math.max(-1, ...rows.map((r) => r.pos)) + 1, status: 'live' })}>{tr('adm.t.add_a_question')}</button>
            </div>}
    </div>;
}

function SwitchSection({ rows, busy, run }: { rows: SwitchRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>;
    return <div>
        <p className="azu-admin-note">{tr('adm.t.show_or_hide_site_sections_a_hidden_section_disappears_from_')}</p>
        {SITE_SWITCHES.map((d) => {
            const row = rows.find((r) => r.key === d.key);
            const on = row ? row.enabled : d.def;
            return <div key={d.key} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="auto">{d.label}</span>
                    <span className="azu-admin-row-meta" dir="auto">{d.where}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className={`azu-btn azu-btn-sm ${on ? 'azu-btn-outline' : 'azu-btn-primary'}`} disabled={busy}
                        onClick={() => void run(() => switchSet(d.key, !on), on ? `${d.label} was hidden.` : `${d.label} was shown.`)}>
                        {on ? 'Hide the section' : 'Show the section'}
                    </button>
                    <span className="azu-admin-row-meta" dir="auto">{on ? 'Currently visible' : 'Currently hidden'}</span>
                </div>
            </div>;
        })}
    </div>;
}

const ABOUT_MAX = 2000, HTITLE_MAX = 160, HTEXT_MAX = 1000, LIST_MAX = 10;

type ProgEdit = { id: string; hours: string; lang: string; duration: string; about: string; hTitle: string; hText: string; why: string; gains: string };

function ProgSection({ rows, busy, run }: { rows: ProgRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    const [edit, setEdit] = React.useState<ProgEdit | null>(null);
    if (!rows) return <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>;
    const cfgOf = (id: string) => rows.find((r) => r.program_id === id);
    const toLines = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, LIST_MAX);
    const bad = edit
        ? edit.hours.length > HOURS_MAX || edit.lang.length > HOURS_MAX || edit.duration.length > HOURS_MAX
            || edit.about.length > ABOUT_MAX || edit.hTitle.length > HTITLE_MAX || edit.hText.length > HTEXT_MAX
            || toLines(edit.why).length > LIST_MAX || toLines(edit.gains).length > LIST_MAX
        : false;
    return <div>
        <p className="azu-admin-note">{tr('adm.t.open_or_close_each_programme_page_and_edit_its_hours_study_l')}</p>
        {PROGRAMS.map((p) => {
            const c = cfgOf(p.id);
            const state: boolean | null = c ? c.is_open : null;
            const edited = !!(c && (c.about || c.highlight_title || c.highlight_text || (c.why && c.why.length) || (c.gains && c.gains.length)));
            return <div key={p.id} className="azu-admin-row">
                {edit && edit.id === p.id
                    ? <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`Hours (original: ${p.hours || 'empty'})`} value={edit.hours} onChange={(e) => setEdit({ ...edit, hours: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`Study language (original: ${p.lang || 'empty'})`} value={edit.lang} onChange={(e) => setEdit({ ...edit, lang: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`Duration (original: ${p.duration || 'empty'})`} value={edit.duration} onChange={(e) => setEdit({ ...edit, duration: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={3} maxLength={ABOUT_MAX} placeholder={`About the programme (original: ${p.about || 'empty'})`} value={edit.about} onChange={(e) => setEdit({ ...edit, about: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HTITLE_MAX} placeholder={`Featured box title (original: ${p.highlight?.title || 'empty'})`} value={edit.hTitle} onChange={(e) => setEdit({ ...edit, hTitle: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={HTEXT_MAX} placeholder={tr('adm.t.featured_box_text')} value={edit.hText} onChange={(e) => setEdit({ ...edit, hText: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={4} maxLength={ABOUT_MAX} placeholder={`Why choose the programme? One point per line (original: ${(p.why || []).length} point)`} value={edit.why} onChange={(e) => setEdit({ ...edit, why: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={4} maxLength={ABOUT_MAX} placeholder={`What you gain? One point per line (original: ${(p.gains || []).length} point)`} value={edit.gains} onChange={(e) => setEdit({ ...edit, gains: e.target.value })} />
                        <div className="azu-admin-row-actions">
                            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || bad}
                                onClick={() => {
                                    const why = toLines(edit.why), gains = toLines(edit.gains);
                                    void run(() => progSave(p.id, {
                                        hours: edit.hours.trim() || null, lang: edit.lang.trim() || null, duration: edit.duration.trim() || null,
                                        about: edit.about.trim() || null,
                                        highlight_title: edit.hTitle.trim() || null,
                                        highlight_text: edit.hText.trim() || null,
                                        why: why.length ? why : null,
                                        gains: gains.length ? gains : null,
                                    }), 'The programme data was saved.');
                                    setEdit(null);
                                }}>{tr('adm.t.save')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{tr('adm.t.cancel')}</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                            <span className="azu-admin-row-meta" dir="auto">{state === true ? 'Open' : state === false ? 'Closed (soon)' : 'Same as the general setting'} · Hours: {c?.hours || p.hours || 'empty'} · Language: {c?.lang || p.lang || 'empty'} · Duration: {c?.duration || p.duration || 'empty'} · Texts: {edited ? 'edited' : 'original'}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            {state !== true && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: true }), 'The programme was opened.')}>{tr('adm.t.open')}</button>}
                            {state !== false && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: false }), 'The programme was closed.')}>{tr('adm.t.close')}</button>}
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => setEdit({
                                    id: p.id, hours: c?.hours || '', lang: c?.lang || '', duration: c?.duration || '',
                                    about: c?.about || '', hTitle: c?.highlight_title || '', hText: c?.highlight_text || '',
                                    why: (c?.why || []).join('\n'), gains: (c?.gains || []).join('\n'),
                                })}>{tr('adm.t.edit_data')}</button>
                        </div>
                    </>}
            </div>;
        })}
    </div>;
}

const TBL_AR: Record<string, string> = { site_content: 'Site text', site_faq: 'FAQ item', site_switches: 'Section', program_settings: 'Programme' };
const OP_AR: Record<string, string> = { insert: 'Add', update: 'Edit', delete: 'Delete' };

function HistSection({ rows, busy, run }: { rows: HistRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>;
    if (!rows.length) return <p className="azu-admin-note">{tr('adm.t.no_edits_recorded_yet')}</p>;
    const when = (ts: string) => { const d = new Date(ts); return isNaN(d.getTime()) ? ts : d.toLocaleString(dateLoc(), { dateStyle: 'short', timeStyle: 'short' }); };
    const brief = (r: HistRow) => {
        const v = r.new_value || r.old_value || {};
        const s = v.value ?? v.q ?? v.hours ?? (typeof v.enabled === 'boolean' ? (v.enabled ? 'Visible' : 'Hidden') : (v.is_open === false ? 'Closed' : v.is_open ? 'Open' : ''));
        return String(s ?? '').slice(0, 70);
    };
    return <div>
        <p className="azu-admin-note">{tr('adm.t.the_last_100_edits_revert_restores_the_value_from_before_the')}</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{TBL_AR[r.tbl] || r.tbl} · {OP_AR[r.op] || r.op} · {r.key || ''}</span>
                <span className="azu-admin-row-meta" dir="auto">{when(r.ts)} · {r.actor_email || 'Unknown'} · {brief(r)}</span>
            </div>
            <div className="azu-admin-row-actions">
                {r.undone
                    ? <span className="azu-admin-row-meta" dir="auto">{tr('adm.t.reverted')}</span>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => histUndo(r.id), 'Reverted to the previous value.')}>{tr('adm.t.revert')}</button>}
            </div>
        </div>)}
    </div>;
}
