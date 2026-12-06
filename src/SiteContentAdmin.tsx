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

/* Super admin: edit the site's own text, contacts, FAQ, section switches and
   program open/close. Text edits are saved as a draft first, then published.
   Every published change lands in the change log and can be undone. */

type Section = 'text' | 'faq' | 'switches' | 'programs' | 'lab' | 'research' | 'dict' | 'history';

const HOURS_MAX = 120;

function validate(t: TextDef, raw: string): string {
    const v = raw.trim();
    if (v.length > t.max) return `الحد الأقصى ${t.max} حرف.`;
    if (t.url && v !== '' && !/^https:\/\/[^\s]{4,300}$/.test(v)) return 'The link must start with https://';
    if (t.key === 'contact.email' && v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'اكتب بريد صحيح.';
    if (t.key === 'contact.whatsapp' && v !== '' && !/^\d{8,15}$/.test(v)) return 'أرقام فقط بالصيغة الدولية، من 8 لـ 15 رقم.';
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

    const load = React.useCallback(() => {
        setErr('');
        Promise.all([contentList(), draftList(), faqListAdmin(), switchesList(), progList(), histList()])
            .then(([p, d, f, s, g, h]) => { setPub(p); setDrafts(d); setFaq(f); setSw(s); setProg(g); setHist(h); })
            .catch(() => setErr('تعذر تحميل المحتوى. أعد المحاولة.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Could not save. Try again.'); load(); }
        finally { setBusy(false); }
    };

    const draftOf = (key: string) => drafts.find((d) => d.key === key);
    const pubOf = (key: string) => (pub || []).find((p) => p.key === key);
    const effective = (t: TextDef) => { const p = pubOf(t.key); return p ? p.value : t.def; };

    const tabs: [Section, string, string][] = [
        ['text', 'نصوص الموقع', 'journal'],
        ['faq', 'الأسئلة الشائعة', 'brain'],
        ['switches', 'أقسام الموقع', 'globe'],
        ['programs', 'البرامج', 'cap'],
        ['lab', 'معمل المحاكاة', 'flask'],
        ['research', 'مصادر البحث', 'microscope'],
        ['dict', 'القاموس والجدول الدوري', 'brain'],
        ['history', 'سجل التعديلات', 'clock'],
    ];

    const draftCount = drafts.length;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">Site content</h3>
        <p className="azu-admin-note">تعديل نصوص الموقع وبيانات التواصل والأسئلة الشائعة، وإظهار أو إخفاء أقسام، وفتح أو غلق البرامج وتعديل ساعاتها. التعديلات بتتحفظ كمسودة الأول، وبتظهر للطلبة بعد النشر بس.</p>

        <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            {tabs.map(([id, label, icon]) => <button key={id} type="button" className={`azu-btn azu-btn-sm ${sec === id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => { setSec(id); setOk(''); setErr(''); }}>
                <Icon name={icon} size={14} /> {label}
            </button>)}
        </div>

        {sec === 'text' && <div className="azu-admin-row-actions" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || draftCount === 0}
                onClick={() => void run(async () => { await contentPublish(); }, 'تم نشر التعديلات على الموقع.')}>نشر التعديلات{draftCount ? ` (${draftCount})` : ''}</button>
            {draftCount > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                onClick={() => void run(async () => { for (const d of drafts) await draftDrop(d.key); }, 'تم إلغاء المسودات.')}>إلغاء كل المسودات</button>}
        </div>}

        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        {sec === 'text' && (!pub ? <p className="azu-admin-note">One moment…</p> : <div>
            {SITE_TEXT.map((t) => <TextRow key={t.key} t={t} live={effective(t)} draft={draftOf(t.key)}
                busy={busy} onSave={(v) => void run(() => draftSave(t.key, v), 'تم حفظ المسودة. اضغط نشر عشان تظهر للطلبة.')}
                onDrop={() => void run(() => draftDrop(t.key), 'تم الرجوع للقيمة المنشورة.')} />)}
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
        <p className="azu-admin-row-meta" dir="auto">المنشور الآن: {live === '' ? '(فاضي)' : live}</p>
        {t.multi
            ? <textarea className="azu-input azu-textarea" dir="auto" rows={3} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />
            : <input className="azu-input" dir={t.url || t.key === 'contact.email' || t.key === 'contact.whatsapp' ? 'ltr' : 'rtl'} maxLength={t.max} value={v} onChange={(e) => setV(e.target.value)} />}
        {t.hint && <p className="azu-admin-row-meta" dir="auto">{t.hint}</p>}
        {bad && <p className="azu-admin-err" dir="auto" role="alert">{bad}</p>}
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad || !changed} onClick={() => onSave(v.trim())}>حفظ كمسودة</button>
            {draft && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={onDrop}>رجوع للمنشور</button>}
            {draft && <span className="azu-admin-row-meta" dir="auto">مسودة غير منشورة</span>}
        </div>
    </div>;
}

function FaqSection({ rows, busy, run }: { rows: FaqRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    const [edit, setEdit] = React.useState<{ id: number | null; q: string; a: string; pos: number; status: 'live' | 'hidden' } | null>(null);
    const [confirm, setConfirm] = React.useState<number | null>(null);
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    const bad = edit ? (edit.q.trim().length < 4 ? 'السؤال قصير.' : edit.a.trim().length < 4 ? 'الجواب قصير.' : edit.q.length > 300 ? 'السؤال أطول من 300 حرف.' : edit.a.length > 4000 ? 'الجواب أطول من 4000 حرف.' : '') : '';
    const save = () => {
        if (!edit || bad) return;
        void run(() => faqSave(edit.id, { pos: edit.pos, q: edit.q.trim(), a: edit.a.trim(), status: edit.status }), edit.id === null ? 'تمت إضافة السؤال.' : 'تم تعديل السؤال.');
        setEdit(null);
    };
    return <div>
        <p className="azu-admin-note">الأسئلة اللي بتظهر في صفحة الأسئلة الشائعة. لو مفيش ولا سؤال منشور، الموقع بيرجع للأسئلة الأصلية المدمجة في الكود.</p>
        <p className="azu-admin-row-meta" dir="auto">{rows.length} سؤال في اللوحة · {rows.filter((r) => r.status === 'live').length} منشور</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            {edit && edit.id === r.id
                ? <div className="azu-admin-row-main">
                    <input className="azu-input" dir="auto" maxLength={300} placeholder="السؤال" value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                    <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder="الجواب" value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                    <div className="azu-admin-row-actions">
                        <select className="azu-input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as 'live' | 'hidden' })} aria-label="الحالة">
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
                        <span className="azu-admin-row-meta">{r.status === 'live' ? 'Published' : 'Hidden'} · ترتيب {r.pos}</span>
                    </div>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setEdit({ id: r.id, q: r.q, a: r.a, pos: r.pos, status: r.status })}>Edit</button>
                        {confirm === r.id
                            ? <>
                                <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => { setConfirm(null); void run(() => faqDelete(r.id), 'تم حذف السؤال.'); }}>Confirm deletion</button>
                                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
                            </>
                            : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>Delete</button>}
                    </div>
                </>}
        </div>)}
        {edit && edit.id === null
            ? <div className="azu-admin-track">
                <p className="azu-admin-term-head">سؤال جديد</p>
                <input className="azu-input" dir="auto" maxLength={300} placeholder="السؤال" value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                <textarea className="azu-input azu-textarea" dir="auto" rows={4} maxLength={4000} placeholder="الجواب" value={edit.a} onChange={(e) => setEdit({ ...edit, a: e.target.value })} />
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={save}>Add</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                </div>
                {bad && <p className="azu-admin-err" role="alert">{bad}</p>}
            </div>
            : <div className="azu-admin-row-actions" style={{ margin: '10px 0' }}>
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                    onClick={() => setEdit({ id: null, q: '', a: '', pos: Math.max(-1, ...rows.map((r) => r.pos)) + 1, status: 'live' })}>إضافة سؤال</button>
            </div>}
    </div>;
}

function SwitchSection({ rows, busy, run }: { rows: SwitchRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    return <div>
        <p className="azu-admin-note">إظهار أو إخفاء أقسام الموقع. القسم المخفي بيختفي لينكه من القائمة، وصفحته بتقول إن القسم متوقف مؤقتًا.</p>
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
                        onClick={() => void run(() => switchSet(d.key, !on), on ? `تم إخفاء ${d.label}.` : `تم إظهار ${d.label}.`)}>
                        {on ? 'إخفاء القسم' : 'إظهار القسم'}
                    </button>
                    <span className="azu-admin-row-meta" dir="auto">{on ? 'ظاهر حاليًا' : 'مخفي حاليًا'}</span>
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
        <p className="azu-admin-note">فتح أو غلق صفحة كل برنامج، وتعديل ساعاته ولغة الدراسة ومدته، ونصوص صفحته. أي خانة تسيبها فاضية بترجع للنص الأصلي.</p>
        {PROGRAMS.map((p) => {
            const c = cfgOf(p.id);
            const state: boolean | null = c ? c.is_open : null;
            const edited = !!(c && (c.about || c.highlight_title || c.highlight_text || (c.why && c.why.length) || (c.gains && c.gains.length)));
            return <div key={p.id} className="azu-admin-row">
                {edit && edit.id === p.id
                    ? <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`الساعات (الأصلي: ${p.hours || 'فاضي'})`} value={edit.hours} onChange={(e) => setEdit({ ...edit, hours: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`لغة الدراسة (الأصلي: ${p.lang || 'فاضي'})`} value={edit.lang} onChange={(e) => setEdit({ ...edit, lang: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HOURS_MAX} placeholder={`المدة (الأصلي: ${p.duration || 'فاضي'})`} value={edit.duration} onChange={(e) => setEdit({ ...edit, duration: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={3} maxLength={ABOUT_MAX} placeholder={`نبذة عن البرنامج (الأصلي: ${p.about || 'فاضي'})`} value={edit.about} onChange={(e) => setEdit({ ...edit, about: e.target.value })} />
                        <input className="azu-input" dir="auto" maxLength={HTITLE_MAX} placeholder={`عنوان المربع المميز (الأصلي: ${p.highlight?.title || 'فاضي'})`} value={edit.hTitle} onChange={(e) => setEdit({ ...edit, hTitle: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={2} maxLength={HTEXT_MAX} placeholder="نص المربع المميز" value={edit.hText} onChange={(e) => setEdit({ ...edit, hText: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={4} maxLength={ABOUT_MAX} placeholder={`لماذا تختار البرنامج؟ كل سطر نقطة (الأصلي: ${(p.why || []).length} نقطة)`} value={edit.why} onChange={(e) => setEdit({ ...edit, why: e.target.value })} />
                        <textarea className="azu-input" dir="auto" rows={4} maxLength={ABOUT_MAX} placeholder={`ماذا تكتسب؟ كل سطر نقطة (الأصلي: ${(p.gains || []).length} نقطة)`} value={edit.gains} onChange={(e) => setEdit({ ...edit, gains: e.target.value })} />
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
                                    }), 'تم حفظ بيانات البرنامج.');
                                    setEdit(null);
                                }}>Save</button>
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEdit(null)}>Cancel</button>
                        </div>
                    </div>
                    : <>
                        <div className="azu-admin-row-main">
                            <span className="azu-admin-row-title" dir="auto">{p.ar}</span>
                            <span className="azu-admin-row-meta" dir="auto">{state === true ? 'مفتوح' : state === false ? 'مغلق (قريبًا)' : 'زي الإعداد العام'} · الساعات: {c?.hours || p.hours || 'فاضي'} · اللغة: {c?.lang || p.lang || 'فاضي'} · المدة: {c?.duration || p.duration || 'فاضي'} · النصوص: {edited ? 'معدّلة' : 'الأصلية'}</span>
                        </div>
                        <div className="azu-admin-row-actions">
                            {state !== true && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: true }), 'تم فتح البرنامج.')}>Open</button>}
                            {state !== false && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => void run(() => progSave(p.id, { is_open: false }), 'تم غلق البرنامج.')}>غلق</button>}
                            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                                onClick={() => setEdit({
                                    id: p.id, hours: c?.hours || '', lang: c?.lang || '', duration: c?.duration || '',
                                    about: c?.about || '', hTitle: c?.highlight_title || '', hText: c?.highlight_text || '',
                                    why: (c?.why || []).join('\n'), gains: (c?.gains || []).join('\n'),
                                })}>تعديل البيانات</button>
                        </div>
                    </>}
            </div>;
        })}
    </div>;
}

const TBL_AR: Record<string, string> = { site_content: 'نص الموقع', site_faq: 'سؤال شائع', site_switches: 'قسم', program_settings: 'برنامج' };
const OP_AR: Record<string, string> = { insert: 'Add', update: 'Edit', delete: 'Delete' };

function HistSection({ rows, busy, run }: { rows: HistRow[] | null; busy: boolean; run: (f: () => Promise<void>, m: string) => Promise<void> }) {
    if (!rows) return <p className="azu-admin-note">One moment…</p>;
    if (!rows.length) return <p className="azu-admin-note">مفيش تعديلات مسجلة لسه.</p>;
    const when = (ts: string) => { const d = new Date(ts); return isNaN(d.getTime()) ? ts : d.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }); };
    const brief = (r: HistRow) => {
        const v = r.new_value || r.old_value || {};
        const s = v.value ?? v.q ?? v.hours ?? (typeof v.enabled === 'boolean' ? (v.enabled ? 'Visible' : 'Hidden') : (v.is_open === false ? 'مغلق' : v.is_open ? 'مفتوح' : ''));
        return String(s ?? '').slice(0, 70);
    };
    return <div>
        <p className="azu-admin-note">آخر 100 تعديل. «رجوع» بيرجّع القيمة اللي كانت قبل التعديل.</p>
        {rows.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{TBL_AR[r.tbl] || r.tbl} · {OP_AR[r.op] || r.op} · {r.key || ''}</span>
                <span className="azu-admin-row-meta" dir="auto">{when(r.ts)} · {r.actor_email || 'Unknown'} · {brief(r)}</span>
            </div>
            <div className="azu-admin-row-actions">
                {r.undone
                    ? <span className="azu-admin-row-meta" dir="auto">تم الرجوع</span>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => void run(() => histUndo(r.id), 'تم الرجوع للتعديل السابق.')}>رجوع</button>}
            </div>
        </div>)}
    </div>;
}
