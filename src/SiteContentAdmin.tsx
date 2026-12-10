import React from 'react';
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
import { dateLoc } from './i18n';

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
            .catch(() => setErr('Could not load the content. Try again.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(humanErr(e, 'Could not save. Try again.')); load(); }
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
        <h3 className="azu-admin-h">Site content</h3>
        <p className="azu-admin-note">Edit site text, contact details and the FAQ, show or hide sections, and open or close programmes and edit their hours. Changes are saved as a draft first and appear to students only after publishing.</p>

        <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            {tabs.map(([id, label, icon]) => <button key={id} type="button" className={`azu-btn azu-btn-sm ${sec === id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => { setSec(id); setOk(''); setErr(''); }}>
                <Icon name={icon} size={14} /> {label}
            </button>)}
        </div>

        {sec === 'text' && <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || draftCount === 0}
                onClick={() => setAskPub(true)}>Publish changes{draftCount ? ` (${draftCount})` : ''}</button>
            {draftCount > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                onClick={() => setAskDrop(true)}>Discard all drafts</button>}
        </div>}

        {askPub && <ConfirmDialog
            title="Publish the changes"
            text={`${draftCount} change(s) will appear to every visitor at once. You can undo any of them from Edit history.`}
            items={draftLines}
            moreLabel={(n) => `and ${n} more change(s)`}
            confirmLabel={`Publish ${draftCount} change(s)`} busy={busy}
            onConfirm={() => { setAskPub(false); void run(async () => { await contentPublish(); }, 'The changes were published to the site.'); }}
            onCancel={() => setAskPub(false)} />}
        {askDrop && <ConfirmDialog
            title="Discard all drafts"
            text={`${draftCount} draft(s) will be deleted and the site stays exactly as it is now. This cannot be undone.`}
            items={draftLines.map((x) => x.split(' → ')[0])}
            moreLabel={(n) => `and ${n} more draft(s)`}
            confirmLabel={`Discard ${draftCount} draft(s)`} busy={busy}
            onConfirm={() => { setAskDrop(false); void run(async () => { for (const d of drafts) await draftDrop(d.key); }, 'The drafts were discarded.'); }}
            onCancel={() => setAskDrop(false)} />}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        {sec === 'text' && (!pub ? <p className="azu-admin-note">One moment…</p> : <div>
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
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad || !changed} onClick={() => onSave(v.trim())}>Save as draft</button>
            {draft && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={onDrop}>Revert to published</button>}
            {draft && <span className="azu-admin-row-meta" dir="auto">Unpublished draft</span>}
        </div>
    </div>;
}

function FaqSection({ rows, busy, run }: { rows: FaqRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    const [edit, setEdit] = React.useState<{ id: number | null; q: string; a: string; pos: number; status: 'live' | 'hidden' } | null>(null);
    const [confirm, setConfirm] = React.useState<number | null>(null);
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    const bad = edit ? (edit.q.trim().length < 4 ? 'The question is too short.' : edit.a.trim().length < 4 ? 'The answer is too short.' : edit.q.length > 300 ? 'The question is longer than 300 characters.' : edit.a.length > 4000 ? 'The answer is longer than 4000 characters.' : '') : '';
    const save = () => {
        if (!edit || bad) return;
        void run(() => faqSave(edit.id, { pos: edit.pos, q: edit.q.trim(), a: edit.a.trim(), status: edit.status }), edit.id === null ? 'The question was added.' : 'The question was updated.');
        setEdit(null);
    };
    return <div>
        <p className="azu-admin-note">The questions shown on the FAQ page. If no question is published, the site falls back to the original built-in questions.</p>
        <p className="azu-admin-row-meta" dir="auto">{rows.length} questions in the panel · {rows.filter((r) => r.status === 'live').length} Published</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={300} placeholder="Question" value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                    <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder="Answer" value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                    <div className="azu-admin-row-actions">
                        <select className="azu-input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as 'live' | 'hidden' })} aria-label="Status">
                            <option value="live">Published</option>
                            <option value="hidden">Hidden</option>
                        </select>
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>Save</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                    </div>
                    {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title" dir="auto">{r.q}</span>
                        <span className="azu-admin-row-meta">{r.status === 'live' ? 'Published' : 'Hidden'} · order {r.pos}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, q: r.q, a: r.a, pos: r.pos, status: r.status })}>Edit</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => { setConfirm(null); void run(() => faqDelete(r.id), 'The question was deleted.'); }}>Confirm deletion</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>Delete</button>}
                    </div>
                </>}
        </div>)}
        {edit && edit.id === null
            ? <div className="azu-admin-track">
                <p className="azu-admin-term-head">New question</p>
                <input className="azu-input" dir="auto" maxLength={300} placeholder="Question" value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder="Answer" value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>Add</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                </div>
                {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
            </div>
            : <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                    onClick={() => setEdit({ id: null, q: '', a: '', pos: Math.max(-1, ...rows.map((r) => r.pos)) + 1, status: 'live' })}>Add a question</button>
            </div>}
    </div>;
}

function SwitchSection({ rows, busy, run }: { rows: SwitchRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    return <div>
        <p className="azu-admin-note">Show or hide site sections. A hidden section disappears from the menu, and its page says the section is temporarily paused.</p>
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
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    const cfgOf = (id: string) => rows.find((r) => r.program_id === id);
    const toLines = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, LIST_MAX);
    const bad = edit
        ? edit.hours.length > HOURS_MAX || edit.lang.length > HOURS_MAX || edit.duration.length > HOURS_MAX
            || edit.about.length > ABOUT_MAX || edit.hTitle.length > HTITLE_MAX || edit.hText.length > HTEXT_MAX
            || toLines(edit.why).length > LIST_MAX || toLines(edit.gains).length > LIST_MAX
        : false;
    return <div>
        <p className="azu-admin-note">Open or close each programme page, and edit its hours, study language, duration and page text. Any field you leave empty falls back to the original value.</p>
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
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={HTEXT_MAX} placeholder="Featured box text" value={edit.hText} onChange={(e) => setEdit({ ...edit, hText: e.target.value })} />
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
                                }}>Save</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                            <span className="azu-admin-row-meta" dir="auto">{state === true ? 'Open' : state === false ? 'Closed (soon)' : 'Same as the general setting'} · Hours: {c?.hours || p.hours || 'empty'} · Language: {c?.lang || p.lang || 'empty'} · Duration: {c?.duration || p.duration || 'empty'} · Texts: {edited ? 'edited' : 'original'}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            {state !== true && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: true }), 'The programme was opened.')}>Open</button>}
                            {state !== false && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: false }), 'The programme was closed.')}>Close</button>}
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => setEdit({
                                    id: p.id, hours: c?.hours || '', lang: c?.lang || '', duration: c?.duration || '',
                                    about: c?.about || '', hTitle: c?.highlight_title || '', hText: c?.highlight_text || '',
                                    why: (c?.why || []).join('\n'), gains: (c?.gains || []).join('\n'),
                                })}>Edit data</button>
                        </div>
                    </>}
            </div>;
        })}
    </div>;
}

const TBL_AR: Record<string, string> = { site_content: 'Site text', site_faq: 'FAQ item', site_switches: 'Section', program_settings: 'Programme' };
const OP_AR: Record<string, string> = { insert: 'Add', update: 'Edit', delete: 'Delete' };

function HistSection({ rows, busy, run }: { rows: HistRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    if (!rows.length) return <p className="azu-admin-note">No edits recorded yet.</p>;
    const when = (ts: string) => { const d = new Date(ts); return isNaN(d.getTime()) ? ts : d.toLocaleString(dateLoc(), { dateStyle: 'short', timeStyle: 'short' }); };
    const brief = (r: HistRow) => {
        const v = r.new_value || r.old_value || {};
        const s = v.value ?? v.q ?? v.hours ?? (typeof v.enabled === 'boolean' ? (v.enabled ? 'Visible' : 'Hidden') : (v.is_open === false ? 'Closed' : v.is_open ? 'Open' : ''));
        return String(s ?? '').slice(0, 70);
    };
    return <div>
        <p className="azu-admin-note">The last 100 edits. "Revert" restores the value from before the edit.</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{TBL_AR[r.tbl] || r.tbl} · {OP_AR[r.op] || r.op} · {r.key || ''}</span>
                <span className="azu-admin-row-meta" dir="auto">{when(r.ts)} · {r.actor_email || 'Unknown'} · {brief(r)}</span>
            </div>
            <div className="azu-admin-row-actions">
                {r.undone
                    ? <span className="azu-admin-row-meta" dir="auto">Reverted</span>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => histUndo(r.id), 'Reverted to the previous value.')}>Revert</button>}
            </div>
        </div>)}
    </div>;
}
