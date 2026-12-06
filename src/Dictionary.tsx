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

/* "Science dictionary": bilingual term cards. Built-in terms are written for this site.
   Student suggestions are reviewed before they appear (table term_suggestions). */

type Row = { id: number; subject: Subject; area: string; en: string; ar: string; def: string; status: 'pending' | 'accepted' | 'rejected' };

const normAr = (s: string) => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const PAGE = 40;

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...init, headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(r.status === 403 || d.code === '42501' ? 'You do not have permission for this action.' : (d.message || 'Something went wrong. Try again.'));
    }
    return r;
}

function Card({ t, all, onRel, tag, signedIn }: { t: Term; all: Term[]; onRel: (en: string) => void; tag?: string; signedIn: boolean }) {
    const [open, setOpen] = React.useState(false);
    const [note, setNote] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const v = verifyFor(t);
    const report = async () => {
        setMsg('');
        if (note.trim().length < 5) { setMsg('Write a description of the error (5 characters at least).'); return; }
        setBusy(true);
        try {
            await call('/term_reports', { method: 'POST', body: JSON.stringify({ subject: t.subject, en: t.en, note: note.trim() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg('The report arrived, thank you. It will be reviewed.'); setNote(''); setOpen(false);
        } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };
    return <article className="azu-dict-card">
        <div className="azu-dict-head">
            <bdi dir="ltr" className="azu-dict-en">{t.en}</bdi>
            <span className="azu-dict-ar">{t.ar}</span>
        </div>
        {t.lat && <div className="azu-dict-lat"><span>Scientific name: </span><bdi dir="ltr"><i>{t.lat}</i></bdi></div>}
        <p className="azu-dict-def">{t.def}</p>
        {t.ex && <p className="azu-dict-ex"><strong>Example: </strong>{t.ex}</p>}
        <div className="azu-dict-meta">
            <span className="azu-tag">{SUBJECTS.find((s) => s.id === t.subject)?.ar}</span>
            <span className="azu-tag">{t.area}</span>
            {tag && <span className="azu-tag">{tag}</span>}
        </div>
        {t.rel && t.rel.length > 0 && <div className="azu-dict-rel">
            <span>Related terms:</span>
            {t.rel.map((r) => all.some((x) => x.en === r)
                ? <button key={r} type="button" className="azu-dict-relbtn" onClick={() => onRel(r)}><bdi dir="ltr">{r}</bdi></button>
                : <bdi key={r} dir="ltr" className="azu-dict-relplain">{r}</bdi>)}
        </div>}
        <div className="azu-dict-src">
            <span>Source: {tag === 'From the panel' ? 'Added from the admin panel' : tag ? 'Suggested by a student, reviewed by an admin' : 'Written for the site, not yet reviewed by a specialist'}.</span>
            {v && <span> Verify with: <a href={v.url} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">{v.name}</bdi></a></span>}
        </div>
        <div className="azu-dict-actions">
            {signedIn
                ? <button type="button" className="azu-dict-reportbtn" aria-expanded={open} onClick={() => setOpen(!open)}>Report an error</button>
                : <Link to="/signin" className="azu-dict-reportbtn">Sign in to report an error</Link>}
        </div>
        {open && <div>
            <label className="azu-field">Description of the error<textarea className="azu-input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={report}>Send the report</button></p>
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
        if (en.trim().length < 2 || ar.trim().length < 2) { setErr('Write the term in English and in Arabic.'); return; }
        if (def.trim().length < 10) { setErr('Write a definition of at least 10 characters.'); return; }
        setBusy(true);
        try {
            await call('/term_suggestions', { method: 'POST', body: JSON.stringify({ subject, area, en: en.trim(), ar: ar.trim(), def: def.trim() }), headers: { Prefer: 'return=minimal' } }, true);
            setOk('Your suggestion arrived. It will be reviewed before it appears in the dictionary.');
            setEn(''); setAr(''); setDef(''); onDone();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Suggest a term</h3>
        <div className="azu-admin-grid">
            <label className="azu-field">Specialty
                <select className="azu-input" value={subject} onChange={(e) => { const s = e.target.value as Subject; setSubject(s); setArea(AREAS[s][0]); }}>
                    {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
                </select>
            </label>
            <label className="azu-field">Field
                <select className="azu-input" value={area} onChange={(e) => setArea(e.target.value)}>{AREAS[subject].map((a) => <option key={a} value={a}>{a}</option>)}</select>
            </label>
            <label className="azu-field">The term in English<input className="azu-input" dir="ltr" maxLength={80} value={en} onChange={(e) => setEn(e.target.value)} /></label>
            <label className="azu-field">The term in Arabic<input className="azu-input" maxLength={80} value={ar} onChange={(e) => setAr(e.target.value)} /></label>
        </div>
        <label className="azu-field">Definition in Arabic (in your own words, not copied from a book or a site)
            <textarea className="azu-input" rows={3} maxLength={600} value={def} onChange={(e) => setDef(e.target.value)} />
        </label>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={send}>Send for review</button></p>
    </div>;
}

function Review({ onChange }: { onChange: () => void }) {
    const [rows, setRows] = React.useState<Row[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try { const r = await call('/term_suggestions?select=id,subject,area,en,ar,def,status&status=eq.pending&order=created_at.asc&limit=100', {}, true); setRows(await r.json()); }
        catch (e) { setMsg(e instanceof Error ? e.message : 'Could not load.'); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const edit = (id: number, k: 'en' | 'ar' | 'def', v: string) => setRows((rs) => rs.map((r) => r.id === id ? { ...r, [k]: v } : r));
    const act = async (r: Row, accept: boolean) => {
        setMsg('');
        try {
            if (accept) await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ en: r.en.trim(), ar: r.ar.trim(), def: r.def.trim(), status: 'accepted', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            else await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(accept ? 'The term was published.' : 'It was rejected.'); await load(); onChange();
        } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong.'); }
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Review suggestions ({rows.length})</h3>
        <p className="azu-admin-note">Check the definition scientifically and edit it if needed before publishing. Approving publishes it to every visitor at once.</p>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {rows.length === 0 && <p className="azu-sched-empty">No pending suggestions.</p>}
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
        } catch (e) { setMsg(e instanceof Error ? e.message : 'Could not load.'); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const done = async (id: number) => { try { await call(`/term_reports?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }), headers: { Prefer: 'return=minimal' } }, true); await load(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong'); } };
    const drop = async (q: string) => { try { await call(`/term_misses?q=eq.${encodeURIComponent(q)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, true); await load(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong'); } };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Error reports ({reports.length})</h3>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {reports.length === 0 && <p className="azu-sched-empty">No open reports.</p>}
        {reports.map((r) => <div key={r.id} className="azu-dict-review">
            <p><bdi dir="ltr"><strong>{r.en}</strong></bdi> · {SUBJECTS.find((s) => s.id === r.subject)?.ar}</p>
            <p>{r.note}</p>
            <p><button type="button" className="azu-btn azu-btn-outline" onClick={() => done(r.id)}>Handled</button></p>
        </div>)}
        <h3 className="azu-admin-h">Searches for terms that do not exist</h3>
        {misses.length === 0 && <p className="azu-sched-empty">No failed searches yet.</p>}
        <ul className="azu-ticks">
            {misses.map((m) => <li key={m.q}><bdi>{m.q}</bdi> · {m.n} times <button type="button" className="azu-dict-relbtn" onClick={() => drop(m.q)}>Delete</button></li>)}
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
    const extraTerms: Term[] = [...extra.map((r) => ({ en: r.en, ar: r.ar, def: r.def, subject: r.subject, area: r.area })), ...panelTerms];
    const extraEn = new Set(extra.map((r) => r.en));
    const panelEn = new Set(panelTerms.map((t) => t.en));
    const all = [...base, ...extraTerms].sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
    /* مصطلحات المقررات: من لائحة الكلية حسب قسم الطالب وفرقته. */
    const myAreas = React.useMemo(() => {
        const u = session?.user;
        if (!u?.faculty || !u?.department || !u?.year) return null;
        const names = bylawTracksFor(u.faculty, u.department, u.year).flatMap((t) => [...t.t1, ...t.t2].map((c) => c[1]));
        return areasForCourses(names, u.department);
    }, [session?.user.faculty, session?.user.department, session?.user.year, acadV]);
    const mineOn = mine && !!myAreas && myAreas.size > 0;
    const nq = normAr(q.trim());
    const list = all.filter((t) =>
        (subject === 'all' || t.subject === subject) && (area === 'all' || t.area === area) &&
        (!mineOn || myAreas!.has(t.subject + '|' + t.area)) &&
        (letter === 'all' || t.en[0].toUpperCase() === letter) &&
        (!nq || normAr(t.en).includes(nq) || normAr(t.ar).includes(nq) || normAr(t.def).includes(nq)));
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
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Dictionary' }]} />
        <div className="azu-kicker">SCIENTIFIC DICTIONARY</div>
        <h1 className="azu-title">Science dictionary</h1>
        <p className="azu-lead" dir="auto">Physics and chemistry terms in English and Arabic with a short definition. The definitions are written for this site and are reviewed; they are not a substitute for the textbook and the lecture. It covers physics, chemistry, astronomy, meteorology, botany, microbiology, mathematics, computer science, geology and zoology.</p>

        <div dir="auto">
            <label className="azu-field">Search in Arabic or English
                <input className="azu-input" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Example: entropy or capacitor" />
            </label>
            <div className="azu-lab-tabs" role="tablist">
                {chip(mineOn, 'My courses', () => { setMine(!mine); setArea('all'); setLetter('all'); setLimit(PAGE); }, 's-mine')}
                {chip(subject === 'all' && !mineOn, 'All', () => { setMine(false); setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); }, 's-all')}
                {SUBJECTS.map((s) => chip(subject === s.id, s.ar, () => { setSubject(s.id); setArea('all'); setLetter('all'); setLimit(PAGE); }, s.id))}
            </div>
            {mineOn && <p className="azu-admin-note" role="status">You are seeing only terms from the courses in your bylaw. If a course is missing, choose "All" or search by name.</p>}
            {areas.length > 0 && <div className="azu-lab-tabs azu-lab-subs">
                {chip(area === 'all', 'All fields', () => { setArea('all'); setLimit(PAGE); }, 'a-all')}
                {areas.map((a) => chip(area === a, a, () => { setArea(a); setLimit(PAGE); }, a))}
            </div>}
            <div className="azu-dict-letters" dir="ltr" aria-label="Letters">
                <button type="button" className={`azu-dict-letter${letter === 'all' ? ' is-on' : ''}`} onClick={() => { setLetter('all'); setLimit(PAGE); }}>All</button>
                {letters.map((l) => <button key={l} type="button" className={`azu-dict-letter${letter === l ? ' is-on' : ''}`} onClick={() => { setLetter(l); setLimit(PAGE); }}>{l}</button>)}
            </div>
            <p className="azu-admin-note" role="status">{loading ? 'Loading the terms...' : loadErr ? 'Could not load the terms. Press try again.' : `${list.length} of ${all.length} terms.`} If you search for a term that is not here, only the search text is recorded (with no data about you) so we know what to add.</p>
            {!loading && (loadErr || partial) && <div className="azu-pl-ctl"><p className="azu-admin-note">{partial ? 'Some sections did not load.' : ''}</p><button type="button" className="azu-pl-btn" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
        </div>

        <div className="azu-dict-list" dir="auto">
            {!loading && !loadErr && list.length === 0 && <p className="azu-sched-empty">No term with that name. You can suggest it below.</p>}
            {list.slice(0, limit).map((t) => <Card key={t.subject + t.en} t={t} all={all} signedIn={!!session} tag={panelEn.has(t.en) ? 'From the panel' : extraEn.has(t.en) ? 'Suggested and reviewed' : undefined}
                onRel={(en) => { setQ(en); setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
        </div>
        {list.length > limit && <p dir="auto"><button type="button" className="azu-btn azu-btn-outline" onClick={() => setLimit(limit + PAGE)}>Show more</button></p>}

        <div dir="auto">
            {session
                ? <p><button type="button" className="azu-btn azu-btn-outline" aria-expanded={showSuggest} onClick={() => setShowSuggest(!showSuggest)}>{showSuggest ? 'Hide the suggest-a-term form' : 'Suggest a term'}</button></p>
                : <p><Link to="/signin" className="azu-btn azu-btn-outline">Sign in to suggest a term</Link></p>}
        </div>
        {session && showSuggest && <Suggest onDone={() => { /* pending items are not public */ }} />}
        {reviewer && <Review onChange={loadExtra} />}
        {reviewer && <Inbox />}
        <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">About the content</h3>
            <p className="azu-admin-note">The definitions were written from scratch for this site (no dictionary was copied). The Arabic terms follow what is common in university textbooks, and naming can differ from one book to another. If you find a scientific error, send it to us from the Report a problem page.</p>
        </div>
    </section>;
}
