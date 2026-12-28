import { pickLang } from './labels';
import { plural } from './plural';

const L = (en: string, ar: string) => pickLang(en, ar);
import React from 'react';
import { Icon } from './Icon';
import { contentList, draftList, draftSave, draftDrop, contentPublish, faqListAdmin, faqSave, faqDelete, switchesList, switchSet, progList, progSave, histList, histUndo, type ContentRow, type ContentDraft, type FaqRow, type SwitchRow, type ProgRow, type HistRow, publishContentNow } from './admin';
import { SITE_TEXT, SITE_SWITCHES, loadSite, resetSite, type TextDef } from './siteStore';
import { PROGRAMS } from './data';
import { LabAdmin } from './LabAdmin';
import { ResAdmin } from './ResAdmin';
import { DictAdmin } from './DictAdmin';
import { humanErr } from './errs';
import { ConfirmDialog } from './ConfirmDialog';
import { dateLoc } from './i18n';
import { ConfirmDelete } from './ConfirmDelete';

/* Super admin: edit the site's own text, contacts, FAQ, section switches and
   program open/close. Text edits are saved as a draft first, then published.
   Every published change lands in the change log and can be undone. */

type Section = 'text' | 'faq' | 'switches' | 'programs' | 'lab' | 'research' | 'dict' | 'history';

const HOURS_MAX = 120;

function validate(t: TextDef, raw: string): string {
    const v = raw.trim();
    if (v.length > t.max) return pickLang(`Maximum ${t.max} characters.`, `أقصى ${t.max} حرف.`);
    if (t.url && v !== '' && !/^https:\/\/[^\s]{4,300}$/.test(v)) return pickLang('The link must start with https://', 'اللينك لازم يبدأ بـ https://');
    if (t.key === 'contact.email' && v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return pickLang('Enter a valid email.', 'اكتب إيميل صحيح.');
    if (t.key === 'contact.whatsapp' && v !== '' && !/^\d{8,15}$/.test(v)) return pickLang('Digits only in international format, 8 to 15 digits.', 'أرقام بس بالصيغة الدولية، من 8 لـ 15 رقم.');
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
    const [pubState, setPubState] = React.useState<'idle' | 'pending' | 'done' | 'queued'>('idle');
    const [askPub, setAskPub] = React.useState(false);
    const [askDrop, setAskDrop] = React.useState(false);

    const load = React.useCallback(() => {
        setErr('');
        Promise.all([contentList(), draftList(), faqListAdmin(), switchesList(), progList(), histList()])
            .then(([p, d, f, s, g, h]) => { setPub(p); setDrafts(d); setFaq(f); setSw(s); setProg(g); setHist(h); })
            .catch(() => setErr(L('Could not load the content. Try again.', 'مش قادرين نحمل المحتوى. جرّب تاني.')));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(humanErr(e, L('Could not save. Try again.', 'مش قادرين نحفظ. جرّب تاني.'))); load(); }
        finally { setBusy(false); }
    };

    const draftOf = (key: string) => drafts.find((d) => d.key === key);
    const pubOf = (key: string) => (pub || []).find((p) => p.key === key);
    const effective = (t: TextDef) => { const p = pubOf(t.key); return p ? p.value : t.def; };

    const tabs: [Section, string, string][] = [
        ['text', L('Site text', 'نصوص الموقع'), 'journal'],
        ['faq', L('FAQ', 'الأسئلة الشائعة'), 'brain'],
        ['switches', L('Site sections', 'أقسام الموقع'), 'globe'],
        ['programs', L('Programmes', 'البرامج'), 'cap'],
        ['lab', L('Simulation lab', 'معمل المحاكاة'), 'flask'],
        ['research', L('Research sources', 'المصادر البحثية'), 'microscope'],
        ['dict', L('Dictionary and periodic table', 'القاموس والجدول الدوري'), 'brain'],
        ['history', L('Edit history', 'سجل التعديلات'), 'clock'],
    ];

    const draftCount = drafts.length;
    /* Exactly what publishing will change: label, the live value and the new one. */
    const clip = (v: string) => { const t = v.replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 57)}…` : t; };
    const draftLines = drafts.map((d) => {
        const def = SITE_TEXT.find((t) => t.key === d.key);
        const live = pubOf(d.key)?.value ?? def?.def ?? '';
        return `${def ? L(def.label, def.ar || def.label) : d.key}: «${clip(live) || L('empty', 'فاضي')}» → «${clip(d.value) || L('empty', 'فاضي')}»`;
    });

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Site content', 'محتوى الموقع')}</h3>
        <p className="azu-admin-note">{L('Edit site text, contact details and the FAQ, show or hide sections, and open or close programmes and edit their hours. Changes are saved as a draft first and appear to students only after publishing.', 'عدّل نصوص الموقع وبيانات التواصل والأسئلة الشائعة، واظهر أو اخفي الأقسام، وافتح أو اقفل البرامج وعدّل ساعاتها. التغييرات بتتحفظ كمسودة الأول وبتظهر للطلبة بعد النشر بس.')}</p>

        <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            {tabs.map(([id, label, icon]) => <button key={id} type="button" className={`azu-btn azu-btn-sm ${sec === id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => { setSec(id); setOk(''); setErr(''); }}>
                <Icon name={icon} size={14} /> {label}
            </button>)}
        </div>

        {sec === 'text' && <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || draftCount === 0}
                onClick={() => setAskPub(true)}>{L('Publish changes', 'انشر التغييرات')}{draftCount ? ` (${draftCount})` : ''}</button>
            {draftCount > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                onClick={() => setAskDrop(true)}>{L('Discard all drafts', 'الغِ كل المسودات')}</button>}
        </div>}

        {askPub && <ConfirmDialog
            title={L('Publish the changes', 'نشر التغييرات')}
            text={plural(draftCount,
                { one: '{n} change will appear to every visitor at once. You can undo it from Edit history.',
                  other: '{n} changes will appear to every visitor at once. You can undo any of them from Edit history.' },
                { one: 'تغيير واحد هيظهر لكل الزوار مرة واحدة. تقدر ترجّعه من سجل التعديلات.',
                  two: 'تغييرين هيظهروا لكل الزوار مرة واحدة. تقدر ترجّع أي واحد منهم من سجل التعديلات.',
                  few: '{n} تغييرات هتظهر لكل الزوار مرة واحدة. تقدر ترجّع أي واحد منهم من سجل التعديلات.',
                  many: '{n} تغيير هيظهر لكل الزوار مرة واحدة. تقدر ترجّع أي واحد منهم من سجل التعديلات.' })}
            items={draftLines}
            moreLabel={(n) => plural(n,
                { one: 'and {n} more change', other: 'and {n} more changes' },
                { one: 'وتغيير واحد كمان', two: 'وتغييرين كمان', few: 'و{n} تغييرات كمان', many: 'و{n} تغيير كمان' })}
            confirmLabel={plural(draftCount,
                { one: 'Publish {n} change', other: 'Publish {n} changes' },
                { one: 'انشر تغيير واحد', two: 'انشر تغييرين', few: 'انشر {n} تغييرات', many: 'انشر {n} تغيير' })} busy={busy}
            onConfirm={() => { setAskPub(false); void run(async () => { await contentPublish(); setPubState('pending'); try { await publishContentNow(['site', 'site-bundle']); setPubState('done'); } catch { setPubState('queued'); } }, L('The changes were published to the site.', 'التغييرات اتنشرت على الموقع.')); }}
            onCancel={() => setAskPub(false)} />}
        {askDrop && <ConfirmDialog
            title={L('Discard all drafts', 'الغِ كل المسودات')}
            text={plural(draftCount,
                { one: '{n} draft will be deleted and the site stays exactly as it is now. This cannot be undone.',
                  other: '{n} drafts will be deleted and the site stays exactly as it is now. This cannot be undone.' },
                { one: 'مسودة واحدة هتتمسح والموقع هيفضل زي ما هو دلوقت. ده مش هينفع ترجعه.',
                  two: 'مسودتين هيتنمسحوا والموقع هيفضل زي ما هو دلوقت. ده مش هينفع ترجعه.',
                  few: '{n} مسودات هتتمسح والموقع هيفضل زي ما هو دلوقت. ده مش هينفع ترجعه.',
                  many: '{n} مسودة هتتمسح والموقع هيفضل زي ما هو دلوقت. ده مش هينفع ترجعه.' })}
            items={draftLines.map((x) => x.split(' → ')[0])}
            moreLabel={(n) => plural(n,
                { one: 'and {n} more draft', other: 'and {n} more drafts' },
                { one: 'ومسودة واحدة كمان', two: 'ومسودتين كمان', few: 'و{n} مسودات كمان', many: 'و{n} مسودة كمان' })}
            confirmLabel={plural(draftCount,
                { one: 'Discard {n} draft', other: 'Discard {n} drafts' },
                { one: 'الغِ مسودة واحدة', two: 'الغِ مسودتين', few: 'الغِ {n} مسودات', many: 'الغِ {n} مسودة' })} busy={busy}
            onConfirm={() => { setAskDrop(false); void run(async () => { for (const d of drafts) await draftDrop(d.key); }, L('The drafts were discarded.', 'المسودات اتلغت.')); }}
            onCancel={() => setAskDrop(false)} />}
        {pubState === 'pending' && <p className="azu-admin-row-meta" role="status">{L('Publishing to the shared files…', 'قيد النشر…')}</p>}
        {pubState === 'done' && <p className="azu-admin-row-meta" role="status">{L('Live now, no waiting.', 'اتنشر دلوقتي — من غير انتظار.')}</p>}
        {pubState === 'queued' && <p className="azu-admin-row-meta" role="status">{L('Queued: it appears within two minutes.', 'قيد النشر — هيظهر خلال دقيقتين.')}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        {sec === 'text' && (!pub ? <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p> : <div>
            {SITE_TEXT.map((t) => <TextRow key={t.key} t={t} live={effective(t)} draft={draftOf(t.key)}
                busy={busy} onSave={(v) => void run(() => draftSave(t.key, v), L('The draft was saved. Press publish for it to appear to students.', 'المسودة اتحفظت. دوس نشر عشان تظهر للطلبة.'))}
                onDrop={() => void run(() => draftDrop(t.key), L('Reverted to the published value.', 'رجعت للقيمة المنشورة.'))} />)}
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
        <p className="azu-admin-term-head" dir="auto">{pickLang(t.label, t.ar)}</p>
        <p className="azu-admin-row-meta" dir="auto">{L('Currently published:', 'المنشور حاليًا:')} {live === '' ? L('(empty)', '(فاضي)') : live}</p>
        {t.multi
            ? <textarea className="azu-input azu-textarea" dir="auto" rows={3} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />
            : <input className="azu-input" dir={t.url || t.key === 'contact.email' || t.key === 'contact.whatsapp' ? 'ltr' : 'rtl'} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />}
        {t.hint && <p className="azu-admin-row-meta" dir="auto">{pickLang(t.hint, t.hintAr)}</p>}
        {bad && <p className="azu-admin-err" dir="auto" role="alert">{bad}</p>}
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad || !changed} onClick={() => onSave(v.trim())}>{L('Save as draft', 'حفظ كمسودة')}</button>
            {draft && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={onDrop}>{L('Revert to published', 'رجوع للمنشور')}</button>}
            {draft && <span className="azu-admin-row-meta" dir="auto">{L('Unpublished draft', 'مسودة مش منشورة')}</span>}
        </div>
    </div>;
}

function FaqSection({ rows, busy, run }: { rows: FaqRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    const [edit, setEdit] = React.useState<{ id: number | null; q: string; a: string; pos: number; status: 'live' | 'hidden' } | null>(null);
    const [confirm, setConfirm] = React.useState<number | null>(null);
    if (!rows) return <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>;
    const bad = edit ? (edit.q.trim().length < 4 ? L('The question is too short.', 'السؤال قصير أوي.')
        : edit.a.trim().length < 4 ? L('The answer is too short.', 'الإجابة قصيرة أوي.')
        : edit.q.length > 300 ? L('The question is longer than 300 characters.', 'السؤال أطول من 300 حرف.')
        : edit.a.length > 4000 ? L('The answer is longer than 4000 characters.', 'الإجابة أطول من 4000 حرف.') : '') : '';
    const save = () => {
        if (!edit || bad) return;
        void run(() => faqSave(edit.id, { pos: edit.pos, q: edit.q.trim(), a: edit.a.trim(), status: edit.status }), edit.id === null ? L('The question was added.', 'تمت إضافة السؤال.') : L('The question was updated.', 'تم تحديث السؤال.'));
        setEdit(null);
    };
    return <div>
        <p className="azu-admin-note">{L('The questions shown on the FAQ page. If no question is published, the site falls back to the original built-in questions.', 'الأسئلة اللي بتظهر في صفحة الأسئلة الشائعة. لو مفيش سؤال منشور، الموقع بيرجع للأسئلة الأصلية المدمجة.')}</p>
        <p className="azu-admin-row-meta" dir="auto">{rows.length} questions in the panel · {rows.filter((r) => r.status === 'live').length} Published</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={300} placeholder={L('Question', 'السؤال')} value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                    <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder={L('Answer', 'الإجابة')} value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                    <div className="azu-admin-row-actions">
                        <select className="azu-input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as 'live' | 'hidden' })} aria-label={L('Status', 'الحالة')}>
                            <option value="live">{L('Published', 'منشور')}</option>
                            <option value="hidden">{L('Hidden', 'مخفي')}</option>
                        </select>
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>{L('Save', 'حفظ')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{L('Cancel', 'إلغاء')}</button>
                    </div>
                    {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
                </div>
                : <>
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title" dir="auto">{r.q}</span>
                        <span className="azu-admin-row-meta">{r.status === 'live' ? L('Published', 'منشور') : L('Hidden', 'مخفي')} · {L('order', 'ترتيب')} {r.pos}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, q: r.q, a: r.a, pos: r.pos, status: r.status })}>{L('Edit', 'تعديل')}</button>
                        {confirm === r.id
                            ? <>
                                <ConfirmDelete name={r.q} busy={busy} onConfirm={() => { setConfirm(null); void run(() => faqDelete(r.id), L('The question was deleted.', 'السؤال اتمسح.')); }} onCancel={() => setConfirm(null)} />
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>{L('Delete', 'مسح')}</button>}
                    </div>
                </>}
        </div>)}
        {edit && edit.id === null
            ? <div className="azu-admin-track">
                <p className="azu-admin-term-head">{L('New question', 'سؤال جديد')}</p>
                <input className="azu-input" dir="auto" maxLength={300} placeholder={L('Question', 'السؤال')} value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder={L('Answer', 'الإجابة')} value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>{L('Add', 'إضافة')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{L('Cancel', 'إلغاء')}</button>
                </div>
                {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
            </div>
            : <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                    onClick={() => setEdit({ id: null, q: '', a: '', pos: Math.max(-1, ...rows.map((r) => r.pos)) + 1, status: 'live' })}>{L('Add a question', 'إضافة سؤال')}</button>
            </div>}
    </div>;
}

function SwitchSection({ rows, busy, run }: { rows: SwitchRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>;
    return <div>
        <p className="azu-admin-note">{L('Show or hide site sections. A hidden section disappears from the menu, and its page says the section is temporarily paused.', 'اظهر أو اخفي أقسام الموقع. القسم المخفي بيختفي من القائمة، وصفحته بتقول إن القسم متوقف مؤقتًا.')}</p>
        {SITE_SWITCHES.map((d) => {
            const row = rows.find((r) => r.key === d.key);
            const on = row ? row.enabled : d.def;
            return <div key={d.key} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="auto">{pickLang(d.label, d.ar)}</span>
                    <span className="azu-admin-row-meta" dir="auto">{pickLang(d.where, d.whereAr)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className={`azu-btn azu-btn-sm ${on ? 'azu-btn-outline' : 'azu-btn-primary'}`} disabled={busy}
                        onClick={() => void run(() => switchSet(d.key, !on), on ? L(`${d.label} was hidden.`, `تم إخفاء ${pickLang(d.label, d.ar)}.`) : L(`${d.label} was shown.`, `تم إظهار ${pickLang(d.label, d.ar)}.`))}>
                        {on ? L('Hide the section', 'اخفي القسم') : L('Show the section', 'اظهر القسم')}
                    </button>
                    <span className="azu-admin-row-meta" dir="auto">{on ? L('Currently visible', 'ظاهر حاليًا') : L('Currently hidden', 'مخفي حاليًا')}</span>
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
        <p className="azu-admin-note">{L('Open or close each programme page, and edit its hours, study language, duration and page text. Any field you leave empty falls back to the original value.', 'افتح أو اقفل صفحة كل برنامج، وعدّل ساعاته ولغة الدراسة ومدته ونص الصفحة. أي حقل تسيبه فاضي بيرجع للقيمة الأصلية.')}</p>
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
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={HTEXT_MAX} placeholder={L('Featured box text', 'نص الصندوق المميز')} value={edit.hText} onChange={(e) => setEdit({ ...edit, hText: e.target.value })} />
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
                                    }), L('The programme data was saved.', 'تم حفظ بيانات البرنامج.'));
                                    setEdit(null);
                                }}>{L('Save', 'حفظ')}</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>{L('Cancel', 'إلغاء')}</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                            <span className="azu-admin-row-meta" dir="auto">{state === true ? L('Open', 'مفتوح') : state === false ? L('Closed (soon)', 'مقفول (قريبًا)') : L('Same as the general setting', 'زي الإعداد العام')} · {L('Hours', 'الساعات')}: {c?.hours || p.hours || L('empty', 'فاضي')} · {L('Language', 'اللغة')}: {c?.lang || p.lang || L('empty', 'فاضي')} · {L('Duration', 'المدة')}: {c?.duration || p.duration || L('empty', 'فاضي')} · {L('Texts', 'النصوص')}: {edited ? L('edited', 'معدّلة') : L('original', 'أصلية')}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            {state !== true && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: true }), L('The programme was opened.', 'البرنامج اتفتح.'))}>{L('Open', 'فتح')}</button>}
                            {state !== false && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: false }), L('The programme was closed.', 'البرنامج اتقفل.'))}>{L('Close', 'قفل')}</button>}
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => setEdit({
                                    id: p.id, hours: c?.hours || '', lang: c?.lang || '', duration: c?.duration || '',
                                    about: c?.about || '', hTitle: c?.highlight_title || '', hText: c?.highlight_text || '',
                                    why: (c?.why || []).join('\n'), gains: (c?.gains || []).join('\n'),
                                })}>{L('Edit data', 'تعديل البيانات')}</button>
                        </div>
                    </>}
            </div>;
        })}
    </div>;
}

const TBL_AR: Record<string, string> = { site_content: 'Site text', site_faq: 'FAQ item', site_switches: 'Section', program_settings: 'Programme',
    site_dict: 'Glossary term', alumni_profiles: 'Alumni profile', activities: 'Activity', lab_sims: 'Lab simulation',
    admin_grants: 'Supervisor permission', research_resources: 'Research resource', el_names: 'Element name' };
const TBL_LIVE_AR: Record<string, string> = { site_content: 'نص الموقع', site_faq: 'سؤال شائع', site_switches: 'قسم', program_settings: 'برنامج',
    site_dict: 'مصطلح في القاموس', alumni_profiles: 'ملف خريج', activities: 'نشاط', lab_sims: 'محاكاة معملية',
    admin_grants: 'صلاحية مشرف', research_resources: 'مصدر بحثي', el_names: 'اسم عنصر' };
const OP_AR: Record<string, string> = { insert: 'Add', update: 'Edit', delete: 'Delete' };
const OP_LIVE_AR: Record<string, string> = { insert: 'إضافة', update: 'تعديل', delete: 'مسح' };

function HistSection({ rows, busy, run }: { rows: HistRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    if (!rows.length) return <p className="azu-admin-note">{L('No edits recorded yet.', 'مفيش تعديلات مسجلة لسه.')}</p>;
    const when = (ts: string) => { const d = new Date(ts); return isNaN(d.getTime()) ? ts : d.toLocaleString(dateLoc(), { dateStyle: 'short', timeStyle: 'short' }); };
    const brief = (r: HistRow) => {
        const v = r.new_value || r.old_value || {};
        const s = v.value ?? v.q ?? v.hours ?? (typeof v.enabled === 'boolean' ? (v.enabled ? L('Visible', 'ظاهر') : L('Hidden', 'مخفي')) : (v.is_open === false ? L('Closed', 'مقفول') : v.is_open ? L('Open', 'مفتوح') : ''));
        return String(s ?? '').slice(0, 70);
    };
    return <div>
        <p className="azu-admin-note">{L('The last 100 edits. "Revert" restores the value from before the edit.', 'آخر 100 تعديل. «تراجع» بيرجّع القيمة اللي كانت قبل التعديل.')}</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{L(TBL_AR[r.tbl] || r.tbl, TBL_LIVE_AR[r.tbl] || r.tbl)} · {L(OP_AR[r.op] || r.op, OP_LIVE_AR[r.op] || r.op)} · {r.key || ''}</span>
                <span className="azu-admin-row-meta" dir="auto">{when(r.ts)} · {r.actor_email || L('System', 'النظام')} · {brief(r)}</span>
            </div>
            <div className="azu-admin-row-actions">
                {r.undone
                    ? <span className="azu-admin-row-meta" dir="auto">{L('Reverted', 'اترجّع')}</span>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => histUndo(r.id), L('Reverted to the previous value.', 'رجع للقيمة اللي قبل كده.'))}>{L('Revert', 'تراجع')}</button>}
            </div>
        </div>)}
    </div>;
}
