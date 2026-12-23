import React from 'react';
import { Link } from '@app/router';
import { Crumb } from './ui';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { staleReload } from './reload';
import { useSite } from './siteStore';
import { SUBJECTS, AREAS, verifyFor, loadSubject } from './dictData';
import { bylawTracksFor } from './bylaw';
import { useAcad } from './acadStore';
import { areasForCourses } from './dictCourses';
import type { Term, Subject } from './dictData';
import { humanErr } from './errs';
import { GlossText } from './gloss';
import { t, readLang } from './i18n';
import { pickLang } from './labels';
import { call } from './api';
import './strings_dict';
import { UnifiedSearch } from './UnifiedSearch';

const SUB_EN: Record<string, string> = { physics: 'Physics', chemistry: 'Chemistry', astromet: 'Astronomy and meteorology', botany: 'Botany', micro: 'Microbiology', math: 'Mathematics', cs: 'Computer science', geology: 'Geology', zoology: 'Zoology' };
const subName = (id: string, ar?: string) => pickLang(SUB_EN[id] || id, ar || id);

/* "Science dictionary": bilingual term cards. Built-in terms are written for this site.
   Student suggestions are reviewed before they appear (table term_suggestions). */

type Row = { id: number; subject: Subject; area: string; en: string; ar: string; def: string; status: 'pending' | 'accepted' | 'rejected' };

/* Arabic search has to survive what students actually type: diacritics, tatweel,
   hamza forms and the ta-marbuta/ha and ya/alef-maqsura swaps. */
const normAr = (s: string) => s
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();

/* One or two letters apart still counts as the same word, so "كيمياء" finds "كمياء"
   and "physis" finds "physics". Short words stay exact to avoid noise. A word inside a
   longer one counts too, because Arabic names carry the article and prefixes: "كيمياء"
   has to reach "الجيوكيمياء". */
function lev(a: string, b: string, lim: number): boolean {
    if (Math.abs(a.length - b.length) > lim) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        let best = i;
        for (let j = 1; j <= b.length; j++) {
            const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            cur.push(v);
            if (v < best) best = v;
        }
        if (best > lim) return false;
        prev = cur;
    }
    return prev[b.length] <= lim;
}

function near(a: string, b: string): boolean {
    if (!a || !b) return false;
    if (a === b) return true;
    const lim = b.length >= 8 ? 2 : b.length >= 4 ? 1 : 0;
    if (lim === 0) return false;
    if (lev(a, b, lim)) return true;
    if (a.length <= b.length + lim) return false;
    for (let len = Math.max(2, b.length - lim); len <= b.length + lim; len++) {
        for (let i = 0; i + len <= a.length; i++) if (lev(a.slice(i, i + len), b, lim)) return true;
    }
    return false;
}

function hit(field: string, needle: string): boolean {
    if (!needle) return true;
    if (field.includes(needle)) return true;
    const words = field.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const parts = needle.split(' ').filter(Boolean);
    return parts.every((p) => words.some((w) => near(w, p)));
}
const PAGE = 40;

function Card({ term, all, gloss, onRel, tag, signedIn }: { term: Term; all: Term[]; gloss: Term[]; onRel: (en: string) => void; tag?: string; signedIn: boolean }) {
    const [open, setOpen] = React.useState(false);
    const [note, setNote] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const v = verifyFor(term);
    const report = async () => {
        setMsg('');
        if (note.trim().length < 5) { setMsg(t('dict.note_short')); return; }
        setBusy(true);
        try {
            await call('/term_reports', { method: 'POST', body: JSON.stringify({ subject: term.subject, en: term.en, note: note.trim() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(t('dict.report_ok')); setNote(''); setOpen(false);
        } catch (e) { setMsg(humanErr(e, t('dict.something'))); }
        setBusy(false);
    };
    return <article className="azu-dict-card">
        <div className="azu-dict-head">
            <bdi dir="ltr" className="azu-dict-en">
                <button type="button" className="azu-dict-linkterm" title={t('dict.search_this')} onClick={() => onRel(term.en)}>{term.en}</button>
            </bdi>
            <span className="azu-dict-ar">
                <button type="button" className="azu-dict-linkterm" title={t('dict.search_this')} onClick={() => onRel(term.ar)}>{term.ar}</button>
            </span>
        </div>
        {term.lat && <div className="azu-dict-lat"><span>{t('dict.sci_name')} </span><bdi dir="ltr"><i>{term.lat}</i></bdi></div>}
        <p className="azu-dict-def"><GlossText text={term.def} all={gloss} onTerm={onRel} title={t('dict.search_this')} /></p>
        {term.ex && <p className="azu-dict-ex"><strong>{t('dict.example')} </strong><GlossText text={term.ex} all={gloss} onTerm={onRel} title={t('dict.search_this')} /></p>}
        <div className="azu-dict-meta">
            <span className="azu-tag">{subName(term.subject, SUBJECTS.find((s) => s.id === term.subject)?.ar)}</span>
            <span className="azu-tag">{term.area}</span>
            {tag && <span className="azu-tag">{tag}</span>}
        </div>
        {term.rel && term.rel.length > 0 && <div className="azu-dict-rel">
            <span>{t('dict.related')}</span>
            {term.rel.map((r) => all.some((x) => x.en === r)
                ? <button key={r} type="button" className="azu-dict-relbtn" onClick={() => onRel(r)}><bdi dir="ltr">{r}</bdi></button>
                : <bdi key={r} dir="ltr" className="azu-dict-relplain">{r}</bdi>)}
        </div>}
        <div className="azu-dict-src">
            <span>{t('dict.source')} {tag === t('dict.tag_panel') ? t('dict.src_panel') : tag ? t('dict.src_student') : t('dict.src_site')}.</span>
            {v && <span> {t('dict.verify')} <a href={v.url} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">{v.name}</bdi></a></span>}
        </div>
        <div className="azu-dict-actions">
            {signedIn
                ? <button type="button" className="azu-dict-reportbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{t('dict.report_err')}</button>
                : <Link to="/signin" className="azu-dict-reportbtn">{t('dict.report_signin')}</Link>}
        </div>
        {open && <div>
            <label className="azu-field">{t('dict.err_desc')}<textarea className="azu-input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={report}>{t('dict.send_report')}</button></p>
        </div>}
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
    </article>;
}

function Suggest({ onDone }: { onDone: () => void }) {
    const [subject, setSubject] = React.useState<Subject>('physics');
    const [area, setArea] = React.useState(AREAS.physics[0]);
    const [en, setEn] = React.useState('');
    const [ar, setAr] = React.useState('');
    const [def, setDef] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const send = async () => {
        setErr(''); setOk('');
        if (en.trim().length < 2 || ar.trim().length < 2) { setErr(t('dict.sg_err_terms')); return; }
        if (def.trim().length < 10) { setErr(t('dict.sg_err_def')); return; }
        setBusy(true);
        try {
            await call('/term_suggestions', { method: 'POST', body: JSON.stringify({ subject, area, en: en.trim(), ar: ar.trim(), def: def.trim() }), headers: { Prefer: 'return=minimal' } }, true);
            setOk(t('dict.sg_ok'));
            setEn(''); setAr(''); setDef(''); onDone();
        } catch (e) { setErr(humanErr(e, pickLang('Something went wrong.', 'حصلت مشكلة.'))); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{t('dict.sg_h')}</h3>
        <div className="azu-admin-grid">
            <label className="azu-field">{t('dict.sg_specialty')}
                <select className="azu-input" value={subject} onChange={(e) => { const s = e.target.value as Subject; setSubject(s); setArea(AREAS[s][0]); }}>
                    {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{subName(s.id, s.ar)}</option>)}
                </select>
            </label>
            <label className="azu-field">{t('dict.sg_field')}
                <select className="azu-input" value={area} onChange={(e) => setArea(e.target.value)}>{AREAS[subject].map((a) => <option key={a} value={a}>{a}</option>)}</select>
            </label>
            <label className="azu-field">{t('dict.sg_en')}<input className="azu-input" dir="ltr" maxLength={80} value={en} onChange={(e) => setEn(e.target.value)} /></label>
            <label className="azu-field">{t('dict.sg_ar')}<input className="azu-input" maxLength={80} value={ar} onChange={(e) => setAr(e.target.value)} /></label>
        </div>
        <label className="azu-field">{t('dict.sg_def')}
            <textarea className="azu-input" rows={3} maxLength={600} value={def} onChange={(e) => setDef(e.target.value)} />
        </label>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={send}>{t('dict.sg_send')}</button></p>
    </div>;
}

function Review({ onChange }: { onChange: () => void }) {
    const [rows, setRows] = React.useState<Row[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try { const r = await call('/term_suggestions?select=id,subject,area,en,ar,def,status&status=eq.pending&order=created_at.asc&limit=100', {}, true); setRows(await r.json()); }
        catch (e) { setMsg(humanErr(e, pickLang('Could not load.', 'مش قادرين نحمل. جرّب تاني.'))); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const edit = (id: number, k: 'en' | 'ar' | 'def', v: string) => setRows((rs) => rs.map((r) => r.id === id ? { ...r, [k]: v } : r));
    const act = async (r: Row, accept: boolean) => {
        setMsg('');
        try {
            if (accept) await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ en: r.en.trim(), ar: r.ar.trim(), def: r.def.trim(), status: 'accepted', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            else await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(accept ? pickLang('The term was published.', 'المصطلح اتنشر.') : pickLang('It was rejected.', 'الاقتراح اترفض.')); await load(); onChange();
        } catch (e) { setMsg(humanErr(e, t('dict.something'))); }
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang(`Review suggestions (${rows.length})`, `مراجعة الاقتراحات (${rows.length})`)}</h3>
        <p className="azu-admin-note">{pickLang('Check the definition scientifically and edit it if needed before publishing. Approving publishes it to every visitor at once.', 'راجع التعريف علميًا وعدّله لو محتاج قبل النشر. الموافقة بتنشره لكل الزوار مرة واحدة.')}</p>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {rows.length === 0 && <p className="azu-sched-empty">{pickLang('No pending suggestions.', 'مفيش اقتراحات مستنية.')}</p>}
        {rows.map((r) => <div key={r.id} className="azu-dict-review">
            <div className="azu-admin-grid">
                <label className="azu-field">English<input className="azu-input" dir="ltr" value={r.en} onChange={(e) => edit(r.id, 'en', e.target.value)} /></label>
                <label className="azu-field">Arabic<input className="azu-input" value={r.ar} onChange={(e) => edit(r.id, 'ar', e.target.value)} /></label>
            </div>
            <label className="azu-field">Definition<textarea className="azu-input" rows={3} value={r.def} onChange={(e) => edit(r.id, 'def', e.target.value)} /></label>
            <p className="azu-admin-note">{SUBJECTS.find((s) => s.id === r.subject)?.ar} · {r.area}</p>
            <p><button type="button" className="azu-btn azu-btn-primary" onClick={() => act(r, true)}>Approve and publish</button> <button type="button" className="azu-btn azu-btn-outline" onClick={() => act(r, false)}>Reject</button></p>
        </div>)}
    </div>;
}

function Inbox() {
    const [reports, setReports] = React.useState<{ id: number; subject: string; en: string; note: string }[]>([]);
    const [misses, setMisses] = React.useState<{ q: string; n: number }[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try {
            const a = await call('/term_reports?select=id,subject,en,note&status=eq.open&order=created_at.asc&limit=100', {}, true); setReports(await a.json());
            const b = await call('/term_misses?select=q,n&order=n.desc,last_at.desc&limit=40', {}, true); setMisses(await b.json());
        } catch (e) { setMsg(humanErr(e, pickLang('Could not load.', 'مش قادرين نحمل. جرّب تاني.'))); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const done = async (id: number) => { try { await call(`/term_reports?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }), headers: { Prefer: 'return=minimal' } }, true); await load(); } catch (e) { setMsg(humanErr(e, pickLang('Something went wrong', 'حصلت مشكلة'))); } };
    const drop = async (q: string) => { try { await call(`/term_misses?q=eq.${encodeURIComponent(q)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, true); await load(); } catch (e) { setMsg(humanErr(e, pickLang('Something went wrong', 'حصلت مشكلة'))); } };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang(`Error reports (${reports.length})`, `بلاغات الأخطاء (${reports.length})`)}</h3>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {reports.length === 0 && <p className="azu-sched-empty">{pickLang('No open reports.', 'مفيش بلاغات مفتوحة.')}</p>}
        {reports.map((r) => <div key={r.id} className="azu-dict-review">
            <p><bdi dir="ltr"><strong>{r.en}</strong></bdi> · {SUBJECTS.find((s) => s.id === r.subject)?.ar}</p>
            <p>{r.note}</p>
            <p><button type="button" className="azu-btn azu-btn-outline" onClick={() => done(r.id)}>{pickLang('Handled', 'اتعالج')}</button></p>
        </div>)}
        <h3 className="azu-admin-h">{pickLang('Searches for terms that do not exist', 'بحث عن مصطلحات مش موجودة')}</h3>
        {misses.length === 0 && <p className="azu-sched-empty">{pickLang('No failed searches yet.', 'مفيش عمليات بحث فاشلة لسه.')}</p>}
        <ul className="azu-ticks">
            {misses.map((m) => <li key={m.q}><bdi>{m.q}</bdi> · {m.n} {pickLang('times', 'مرة')} <button type="button" className="azu-dict-relbtn" onClick={() => drop(m.q)}>{pickLang('Delete', 'احذف')}</button></li>)}
        </ul>
    </div>;
}

export function DictionaryPage() {
    const session = useAuth();
    const acadV = useAcad();
    const [mine, setMine] = React.useState(false);
    const [q, setQ] = React.useState('');
    const [subject, setSubject] = React.useState<'all' | Subject>('all');
    const [area, setArea] = React.useState('all');
    const [letter, setLetter] = React.useState('all');
    const [limit, setLimit] = React.useState(PAGE);
    const [extra, setExtra] = React.useState<Row[]>([]);
    const [showSuggest, setShowSuggest] = React.useState(false);
    const [reviewer, setReviewer] = React.useState(false);
    const loadExtra = React.useCallback(() => {
        call('/term_suggestions?select=id,subject,area,en,ar,def,status&status=eq.accepted&order=en.asc&limit=500')
            .then((r) => r.json()).then(setExtra).catch(() => setExtra([]));
    }, []);
    React.useEffect(() => { loadExtra(); }, [loadExtra]);
    React.useEffect(() => {
        setReviewer(false);
        if (!session) return;
        call('/rpc/can_review_terms', { method: 'POST', body: '{}' }, true).then((r) => r.json()).then((v) => setReviewer(v === true)).catch(() => setReviewer(false));
    }, [session?.user.id]);

    const [base, setBase] = React.useState<Term[]>([]);
    const [loadErr, setLoadErr] = React.useState(false);
    const [partial, setPartial] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [attempt, setAttempt] = React.useState(0);
    React.useEffect(() => {
        let dead = false;
        setLoading(true); setLoadErr(false); setPartial(false);
        const ids = subject === 'all' ? SUBJECTS.map((s) => s.id) : [subject];
        Promise.allSettled(ids.map(loadSubject)).then((res) => {
            if (dead) return;
            const ok = res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
            const failed = res.filter((r) => r.status === 'rejected').length;
            if (failed === res.length) { if (!staleReload()) { setLoadErr(true); } setLoading(false); return; }
            setBase((prev) => { const keep = prev.filter((t) => !ids.includes(t.subject)); return [...keep, ...ok]; });
            setPartial(failed > 0);
            setLoading(false);
        });
        return () => { dead = true; };
    }, [subject, attempt]);
    const loggedRef = React.useRef<Set<string>>(new Set());
    const site = useSite();
    const panelTerms: Term[] = site.dict.map((r) => ({ en: r.en, ar: r.ar, def: r.def, subject: r.subject as Subject, area: r.area }));
    /* مصطلحات اللوحة اللي الأدمن شال علامة «تتحوّل لزرار» بتفضل في المعجم لكن مش
       بتتحوّل لزرار جوه تعريفات تانية. */
    const unlinkable = new Set(site.dict.filter((r) => r.linkable === false).map((r) => r.en));
    const extraTerms: Term[] = [...extra.map((r) => ({ en: r.en, ar: r.ar, def: r.def, subject: r.subject, area: r.area })), ...panelTerms];
    const extraEn = new Set(extra.map((r) => r.en));
    const panelEn = new Set(panelTerms.map((t) => t.en));
    const all = [...base, ...extraTerms].sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
    const glossAll = React.useMemo(() => all.filter((t) => !unlinkable.has(t.en)), [all, unlinkable]);
    /* مصطلحات المقررات: من لائحة الكلية حسب قسم الطالب وفرقته. */
    const myAreas = React.useMemo(() => {
        const u = session?.user;
        if (!u?.faculty || !u?.department || !u?.year) return null;
        const names = bylawTracksFor(u.faculty, u.department, u.year).flatMap((t) => [...t.t1, ...t.t2].map((c) => c[1]));
        return areasForCourses(names, u.department);
    }, [session?.user.faculty, session?.user.department, session?.user.year, acadV]);
    const mineOn = mine && !!myAreas && myAreas.size > 0;
    const nq = normAr(q.trim());
    /* Relevance first: the term itself, then names that start with what was typed,
       then names that contain it, then a near spelling, and only then the definition.
       Without this, a near-spelling search buried the obvious answer in the alphabet. */
    const rank = (t: Term): number => {
        if (!nq) return 0;
        const en = normAr(t.en), ar = normAr(t.ar);
        if (en === nq || ar === nq) return 0;
        if (en.startsWith(nq) || ar.startsWith(nq)) return 1;
        if (en.includes(nq) || ar.includes(nq)) return 2;
        if (hit(en, nq) || hit(ar, nq)) return 3;
        if (hit(normAr(t.def), nq)) return 4;
        return 99;
    };
    const list = all
        .filter((t) =>
            (subject === 'all' || t.subject === subject) && (area === 'all' || t.area === area) &&
            (!mineOn || myAreas!.has(t.subject + '|' + t.area)) &&
            (letter === 'all' || t.en[0].toUpperCase() === letter))
        .map((t) => ({ t, r: rank(t) }))
        .filter((x) => x.r < 99)
        .sort((a, b) => a.r - b.r || a.t.en.localeCompare(b.t.en, 'en', { sensitivity: 'base' }))
        .map((x) => x.t);
    React.useEffect(() => {
        const k = q.trim().toLowerCase();
        if (loading || loadErr || k.length < 2 || list.length > 0 || loggedRef.current.has(k)) return;
        const h = setTimeout(() => {
            loggedRef.current.add(k);
            fetch(`${SUPA_URL}/rest/v1/rpc/log_term_miss`, { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_q: k }) }).catch(() => { /* best effort */ });
        }, 1500);
        return () => clearTimeout(h);
    }, [q, list.length, loading, loadErr]);
    const letters = [...new Set(all.filter((t) => subject === 'all' || t.subject === subject).map((t) => t.en[0].toUpperCase()))].sort();
    const areas = subject === 'all' ? [] : (mineOn ? AREAS[subject].filter((a) => myAreas!.has(subject + '|' + a)) : AREAS[subject]);
    const chip = (on: boolean, label: React.ReactNode, onClick: () => void, key: string) =>
        <button key={key} type="button" className={`azu-admin-tab${on ? ' is-on' : ''}`} onClick={onClick}>{label}</button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('dict.crumb') }]} />
        <div className="azu-kicker">{t('dict.kicker')}</div>
        <h1 className="azu-title">{t('dict.title')}</h1>
        <p className="azu-lead" dir="auto">{t('dict.lead')}</p>
        {/* التعريفات مكتوبة بالعربي في المحتوى، فبنقولها للقارئ الإنجليزي بدل ما يتفاجئ. */}
        {readLang() !== 'ar' && <p className="azu-admin-note" dir="auto">{pickLang('The definitions are written in Arabic.', 'التعريفات مكتوبة بالعربي.')}</p>}
        {/* مدخل تدريب المصطلحات: نفس المعجم، بس سؤال ونقط. */}
        <p className="azu-tq-entry" dir="auto"><Link to="/review" className="azu-btn azu-btn-outline">{t('tq.entry')}</Link></p>

        <div dir="auto">
            <label className="azu-field">{t('dict.search_label')}
                <input className="azu-input" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder={t('dict.search_ph')} />
            </label>
            <p className="azu-admin-note" dir="auto">{t('dict.fuzzy_note')}</p>
            <div className="azu-lab-tabs" role="tablist">
                {chip(mineOn, t('dict.my_courses'), () => { setMine(!mine); setArea('all'); setLetter('all'); setLimit(PAGE); }, 's-mine')}
                {chip(subject === 'all' && !mineOn, t('dict.all'), () => { setMine(false); setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); }, 's-all')}
                {SUBJECTS.map((s) => chip(subject === s.id, subName(s.id, s.ar), () => { setSubject(s.id); setArea('all'); setLetter('all'); setLimit(PAGE); }, s.id))}
            </div>
            {mineOn && <p className="azu-admin-note" role="status">{t('dict.mine_note')}</p>}
            {areas.length > 0 && <div className="azu-lab-tabs azu-lab-subs">
                {chip(area === 'all', t('dict.all_fields'), () => { setArea('all'); setLimit(PAGE); }, 'a-all')}
                {areas.map((a) => chip(area === a, a, () => { setArea(a); setLimit(PAGE); }, a))}
            </div>}
            <div className="azu-dict-letters" dir="ltr" aria-label={t('dict.letters')}>
                <button type="button" className={`azu-dict-letter${letter === 'all' ? ' is-on' : ''}`} onClick={() => { setLetter('all'); setLimit(PAGE); }}>{t('dict.all')}</button>
                {letters.map((l) => <button key={l} type="button" className={`azu-dict-letter${letter === l ? ' is-on' : ''}`} onClick={() => { setLetter(l); setLimit(PAGE); }}>{l}</button>)}
            </div>
            <p className="azu-admin-note" role="status">{loading ? t('dict.loading') : loadErr ? t('dict.load_err') : t('dict.count', { n: list.length, m: all.length })}{t('dict.miss_note')}</p>
            {!loading && (loadErr || partial) && <div className="azu-pl-ctl"><p className="azu-admin-note">{partial ? t('dict.partial') : ''}</p><button type="button" className="azu-pl-btn" onClick={() => setAttempt((n) => n + 1)}>{t('dict.retry')}</button></div>}
        </div>

        <div className="azu-dict-list" dir="auto">
            {!loading && !loadErr && list.length === 0 && <p className="azu-sched-empty">{t('dict.empty')}</p>}
            {list.slice(0, limit).map((term) => <Card key={term.subject + term.en} term={term} all={all} gloss={glossAll} signedIn={!!session} tag={panelEn.has(term.en) ? t('dict.tag_panel') : extraEn.has(term.en) ? t('dict.tag_reviewed') : undefined}
                onRel={(en) => { setQ(en); setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
        </div>
        {list.length > limit && <p dir="auto"><button type="button" className="azu-btn azu-btn-outline" onClick={() => setLimit(limit + PAGE)}>{t('dict.show_more')}</button></p>}
        <UnifiedSearch q={q} />

        <div dir="auto">
            {session
                ? <p><button type="button" className="azu-btn azu-btn-outline" aria-expanded={showSuggest} onClick={() => setShowSuggest(!showSuggest)}>{showSuggest ? t('dict.suggest_hide') : t('dict.suggest_open')}</button></p>
                : <p><Link to="/signin" className="azu-btn azu-btn-outline">{t('dict.suggest_signin')}</Link></p>}
        </div>
        {session && showSuggest && <Suggest onDone={() => { /* pending items are not public */ }} />}
        {reviewer && <Review onChange={loadExtra} />}
        {reviewer && <Inbox />}
        <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{t('dict.about_h')}</h3>
            <p className="azu-admin-note">{t('dict.about_note')}</p>
        </div>
    </section>;
}
