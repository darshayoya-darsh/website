import React from 'react';
import { INTEREST_GROUPS } from './interests';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Icon } from './Icon';
import { OfficialName } from './Official';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES } from './data';
import { useProgress, myTracks, trackCourses, courseKey } from './Roadmap';

/* الملف العلمي للطالب (Portfolio) — خاص بصاحبه فقط.
   كل عنصر بيدخله الطالب بنفسه، ومكتوب عليه كده صريح. مفيش أي بيانات مولّدة.
   الـCV بيتصدّر PDF من المتصفح نفسه (طباعة) عشان العربي يطلع مظبوط من غير مكتبات مدفوعة.
   الحماية الحقيقية في قاعدة البيانات (security definer + auth.uid()). */

async function rpc<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
    const token = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(typeof d.message === 'string' ? d.message : 'Something went wrong. Try again.');
    }
    return r.json();
}

export type PfKind = 'course' | 'certificate' | 'project' | 'research' | 'volunteer' | 'award' | 'skill' | 'work';
export const PF_KINDS: { id: PfKind; ar: string; icon: string }[] = [
    { id: 'course', ar: 'Course', icon: 'books' },
    { id: 'certificate', ar: 'Certificate', icon: 'shield' },
    { id: 'project', ar: 'Project', icon: 'flask' },
    { id: 'research', ar: 'Research or publication', icon: 'microscope' },
    { id: 'volunteer', ar: 'Volunteering', icon: 'heart' },
    { id: 'award', ar: 'Award', icon: 'spark' },
    { id: 'skill', ar: 'Skill', icon: 'brain' },
    { id: 'work', ar: 'Work experience', icon: 'briefcase' },
];
const kindAr = (k: string) => PF_KINDS.find((x) => x.id === k)?.ar || 'Item';

export interface PfItem {
    id: number; kind: PfKind; title: string; org: string | null; role: string | null;
    start_date: string | null; end_date: string | null; description: string | null; link: string | null; updated_at: string;
}
export interface PfProfile { headline: string | null; summary: string | null; skills: string[]; interests: string[]; goal: string | null; show_email?: boolean; updated_at: string | null }
export interface PfData { profile: PfProfile; items: PfItem[] }

export async function loadPortfolio(): Promise<PfData> {
    return rpc<PfData>('pf_load');
}

/* مقياس اكتمال الملف: كل بند ليه وزن واضح، والناقص بيظهر كخطوة واحدة عملية. */
export function completeness(profile?: PfProfile | null, items: PfItem[] = [], markedCourses = 0): { pct: number; next: string } {
    let n = 0; const missing: { w: number; t: string }[] = [];
    const add = (ok: boolean, w: number, t: string) => { if (ok) n += w; else missing.push({ w, t }); };
    add(!!profile?.headline, 10, 'Write a short headline about yourself');
    add(!!profile?.summary, 15, 'Write a short summary');
    add((profile?.skills?.length || 0) >= 3, 15, 'Add at least 3 skills');
    add((profile?.interests?.length || 0) >= 1, 10, 'Add your interests so recommendations are more accurate');
    add(!!profile?.goal, 10, 'Write your current goal');
    add(items.length >= 1, 20, 'Add the first item to your portfolio');
    add(new Set(items.map((i) => i.kind)).size >= 2, 10, 'Vary your portfolio items (a project or certificate alongside courses)');
    add(!!profile?.show_email, 5, 'Decide whether your email shows on the CV');
    add(markedCourses > 0, 5, 'Mark at least one course on your roadmap');
    const pct = Math.min(100, n);
    missing.sort((a, b) => b.w - a.w);
    return { pct, next: pct >= 100 ? 'Your portfolio is complete. Update it whenever you finish something new.' : missing[0].t };
}

const monthOf = (d: string | null) => (d ? d.slice(0, 7) : '');
const monthAr = (d: string | null) => {
    if (!d) return '';
    const [y, m] = d.split('-');
    const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${names[Number(m) - 1] || m} ${y}`;
};
const rangeAr = (a: string | null, b: string | null) => {
    if (!a && !b) return '';
    if (a && !b) return `${monthAr(a)} to present`;
    if (!a && b) return `Until ${monthAr(b)}`;
    return `${monthAr(a)} — ${monthAr(b)}`;
};

/* ---------- صفحة الملف ---------- */
export function PortfolioPage() {
    const session = useAuth();
    const u = session?.user;
    const [data, setData] = React.useState<PfData | null>(null);
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [openForm, setOpenForm] = React.useState(false);
    const [editId, setEditId] = React.useState<number | null>(null);
    const [f, setF] = React.useState({ kind: 'course' as PfKind, title: '', org: '', role: '', start: '', end: '', desc: '', link: '' });
    const [p, setP] = React.useState({ headline: '', summary: '', skills: '', interests: [] as string[], goal: '', showEmail: false });
    const [custom, setCustom] = React.useState('');
    const toggleInterest = (v: string) => setP((s) => {
        const has = s.interests.includes(v);
        const next = has ? s.interests.filter((x) => x !== v) : (s.interests.length >= 8 ? s.interests : [...s.interests, v]);
        return { ...s, interests: next };
    });
    const addCustom = () => {
        const v = custom.trim();
        if (!v) return;
        setP((s) => (s.interests.includes(v) || s.interests.length >= 8 ? s : { ...s, interests: [...s.interests, v] }));
        setCustom('');
    };

    const load = React.useCallback(() => {
        loadPortfolio().then((d) => {
            setData(d);
            const pr = (d && d.profile) || ({} as any);
            setP({
                headline: pr.headline || '', summary: pr.summary || '',
                skills: (pr.skills || []).join(', '), interests: pr.interests || [], goal: pr.goal || '',
                showEmail: !!pr.show_email,
            });
        }).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load.'));
    }, []);
    React.useEffect(() => { if (session) load(); }, [session, load]);

    const flash = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 4000); };

    const resetForm = () => {
        setEditId(null);
        setF({ kind: 'course', title: '', org: '', role: '', start: '', end: '', desc: '', link: '' });
    };

    const startEdit = (it: PfItem) => {
        setEditId(it.id);
        setF({
            kind: it.kind, title: it.title, org: it.org || '', role: it.role || '',
            start: monthOf(it.start_date), end: monthOf(it.end_date), desc: it.description || '', link: it.link || '',
        });
        setOpenForm(true);
        setErr('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const saveProfile = async () => {
        setErr(''); setBusy(true);
        try {
            const toList = (s: string) => s.split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);
            await rpc('pf_profile_save', { p_headline: p.headline, p_summary: p.summary, p_skills: toList(p.skills), p_interests: p.interests, p_goal: p.goal, p_show_email: p.showEmail });
            flash('Your details were saved.');
            load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const saveItem = async (ev: React.FormEvent) => {
        ev.preventDefault();
        setErr(''); setBusy(true);
        try {
            await rpc('pf_item_save', {
                p_id: editId, p_kind: f.kind, p_title: f.title, p_org: f.org, p_role: f.role,
                p_start: f.start ? `${f.start}-01` : null, p_end: f.end ? `${f.end}-01` : null,
                p_desc: f.desc, p_link: f.link,
            });
            flash(editId ? 'Item updated.' : 'Item added.');
            resetForm(); setOpenForm(false); load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const del = async (id: number) => {
        setErr('');
        try { await rpc('pf_item_delete', { p_id: id }); flash('Item deleted.'); load(); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    };

    const items = data?.items || [];
    const counts = PF_KINDS.map((k) => ({ ...k, n: items.filter((i) => i.kind === k.id).length })).filter((k) => k.n > 0);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">SCIENTIFIC PORTFOLIO</div>
        <h1 className="azu-title">Scientific Portfolio</h1>
        <p className="azu-pf-lead" dir="auto">
            Everything you add here is entered by you, saved in your account and private to you. No other student can see it.
            From the same data you can download a PDF CV.
        </p>

        <div className="azu-pf-bar" dir="auto">
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => { resetForm(); setOpenForm((v) => !v); }}>
                <Icon name="spark" size={18} /> {openForm ? 'Close the form' : 'Add an item'}
            </button>
            <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> CV (resume)</Link>
        </div>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}
        {msg && <p className="azu-admin-ok" dir="auto">{msg}</p>}

        {openForm && <form className="azu-pf-form" onSubmit={saveItem} dir="auto">
            <h3 className="azu-admin-h">{editId ? 'Edit item' : 'New item'}</h3>
            <div className="azu-pf-grid">
                <label className="azu-field">Type
                    <select className="azu-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PfKind })}>
                        {PF_KINDS.map((k) => <option key={k.id} value={k.id}>{k.ar}</option>)}
                    </select>
                </label>
                <label className="azu-field">Title
                    <input className="azu-input" value={f.title} maxLength={200} required onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Spectral analysis course" />
                </label>
                <label className="azu-field">Organization
                    <input className="azu-input" value={f.org} maxLength={200} onChange={(e) => setF({ ...f, org: e.target.value })} placeholder="e.g. Faculty of Science, Al-Azhar University" />
                </label>
                <label className="azu-field">Your role
                    <input className="azu-input" value={f.role} maxLength={120} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="e.g. Team member" />
                </label>
                <label className="azu-field">From
                    <input className="azu-input" type="month" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
                </label>
                <label className="azu-field">To (leave empty if ongoing)
                    <input className="azu-input" type="month" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
                </label>
                <label className="azu-field azu-pf-wide">Link (optional)
                    <input className="azu-input" dir="ltr" value={f.link} maxLength={400} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://…" />
                </label>
                <label className="azu-field azu-pf-wide">Short description (optional)
                    <textarea className="azu-input azu-pf-area" value={f.desc} maxLength={2000} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} />
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? 'Saving…' : editId ? 'Save changes' : 'Add'}</button>
                {editId && <button type="button" className="azu-btn azu-btn-outline" onClick={() => { resetForm(); setOpenForm(false); }}>Cancel editing</button>}
            </div>
        </form>}

        {(() => {
            const all = data?.items || [];
            const c = completeness(data?.profile, all, 0);
            return <div className="azu-pf-card azu-pf-done" dir="auto">
                <div className="azu-pf-done-row">
                    <b>Your portfolio is {c.pct}% complete</b>
                    <span>{c.next}</span>
                </div>
                <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
            </div>;
        })()}

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">Data ready from your account</h2>
            <p className="azu-admin-note">
                These go into the CV automatically from your account without you typing them: <b>{u?.fullName || '—'}</b>{u?.year ? ` · ${YEAR_NAMES[u.year] || ''}` : ''}.
            </p>
            <div className="azu-offnames">
                <OfficialName label="Department" ar={DEPARTMENTS.find((d) => d.id === u?.department)?.ar || ''} />
                <OfficialName label="Track" ar={u?.track} />
            </div>
            {!p.headline && <button type="button" className="azu-pf-suggest" onClick={() => setP({ ...p, headline: `${YEAR_NAMES[u?.year || 1]}${u?.department ? ` — ${DEPARTMENTS.find((d) => d.id === u?.department)?.ar || ''}` : ''}${u?.track ? ` · ${u.track}` : ''}`.trim() })}>Use the suggestion as the short headline</button>}
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">About you</h2>
            <p className="azu-admin-note">This is the basis of the CV and the recommendations. Write it in your own words, without exaggeration: the platform marks everything as entered by you.</p>
            <div className="azu-pf-grid">
                <label className="azu-field azu-pf-wide">Short headline
                    <input className="azu-input" value={p.headline} maxLength={160} onChange={(e) => setP({ ...p, headline: e.target.value })} placeholder="e.g. Chemistry student, third year, interested in spectral analysis" />
                </label>
                <label className="azu-field azu-pf-wide">Summary
                    <textarea className="azu-input azu-pf-area" rows={4} value={p.summary} maxLength={1200} onChange={(e) => setP({ ...p, summary: e.target.value })} />
                </label>
                <label className="azu-field">Skills (separate with commas)
                    <input className="azu-input" value={p.skills} onChange={(e) => setP({ ...p, skills: e.target.value })} placeholder="e.g. Python, spectral analysis, report writing" />
                </label>
                <div className="azu-field azu-pf-wide">Interests (for recommendations)
                    <div className="azu-int-groups">
                        {INTEREST_GROUPS.map((g) => (
                            <div key={g.id} className="azu-int-group">
                                <span className="azu-int-glabel">{g.ar}</span>
                                <div className="azu-pf-chips">
                                    {g.items.map((it) => {
                                        const on = p.interests.includes(it);
                                        return (
                                            <button key={it} type="button" aria-pressed={on} className={'azu-int-chip' + (on ? ' on' : '')}
                                                onClick={() => toggleInterest(it)}>{it}</button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="azu-int-extra">
                        <input className="azu-input" value={custom} maxLength={60} onChange={(e) => setCustom(e.target.value)} placeholder="Another interest not in the list" />
                        <button type="button" className="azu-btn" onClick={addCustom} disabled={!custom.trim() || p.interests.length >= 8}>Add</button>
                    </div>
                    {p.interests.length > 0 && (
                        <div className="azu-pf-chips azu-int-picked">
                            {p.interests.map((it) => (
                                <button key={it} type="button" className="azu-int-chip on" title="Remove" onClick={() => toggleInterest(it)}>{it} ×</button>
                            ))}
                        </div>
                    )}
                    <span className="azu-admin-note">Choose up to 8. This list makes recommendations more accurate, and what you add yourself is saved in your profile.</span>
                </div>
                <label className="azu-field azu-pf-wide">Your current goal
                    <input className="azu-input" value={p.goal} maxLength={300} onChange={(e) => setP({ ...p, goal: e.target.value })} placeholder="e.g. Work in an analysis lab after graduation" />
                </label>
                <label className="azu-pf-check azu-pf-wide">
                    <input type="checkbox" checked={p.showEmail} onChange={(e) => setP({ ...p, showEmail: e.target.checked })} />
                    <span>Show my email on the CV (hidden by default, only with your permission)</span>
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="button" className="azu-btn azu-btn-primary" onClick={saveProfile} disabled={busy}>{busy ? 'Saving…' : 'Save your summary'}</button>
            </div>
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">Your portfolio items <span className="azu-pf-count">{items.length}</span></h2>
            {!items.length && <p className="azu-admin-note">Still empty. Start with the first item: a course you took, a certificate, a project or volunteering, anything you can prove.</p>}
            {counts.length > 0 && <div className="azu-pf-chips">{counts.map((c) => <span key={c.id} className="azu-pf-chip">{c.ar} · {c.n}</span>)}</div>}
            <ul className="azu-pf-list">
                {items.map((it) => <li key={it.id}>
                    <div className="azu-pf-item-head">
                        <span className="azu-pf-item-kind"><Icon name={PF_KINDS.find((k) => k.id === it.kind)?.icon || 'books'} size={15} /> {kindAr(it.kind)}</span>
                        <b className="azu-pf-item-title">{it.title}</b>
                    </div>
                    <div className="azu-pf-item-meta">
                        {it.org && <span>{it.org}</span>}
                        {it.role && <span>{it.role}</span>}
                        {(it.start_date || it.end_date) && <span dir="auto">{rangeAr(it.start_date, it.end_date)}</span>}
                    </div>
                    {it.description && <p className="azu-pf-item-desc">{it.description}</p>}
                    {it.link && <a className="azu-pf-item-link" href={it.link} target="_blank" rel="noopener noreferrer nofollow" dir="ltr">{it.link}</a>}
                    <div className="azu-pf-item-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => startEdit(it)}>Edit</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => del(it.id)}>Delete</button>
                    </div>
                </li>)}
            </ul>
        </div>

        <p className="azu-admin-note" dir="auto">
            {u?.fullName ? `${u.fullName} — ` : ''}All items here are written by you, and the platform neither adds nor verifies them.
        </p>
    </section>;
}

/* ---------- صفحة السيرة الذاتية (طباعة / حفظ PDF) ---------- */
export function CvPage() {
    const session = useAuth();
    const u = session?.user;
    const [data, setData] = React.useState<PfData | null>(null);
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        if (!session) return;
        loadPortfolio().then(setData).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load.'));
    }, [session]);

    const items = data?.items || [];
    const pr = data?.profile;
    const progress = useProgress();
    const deptAr = DEPARTMENTS.find((d) => d.id === u?.department)?.ar || '';
    const fac = FACULTIES.find((f) => f.id === u?.faculty);
    const facAr = fac ? `${fac.ar} — ${fac.city}` : '';

    return <section className="azu-section azu-flow">
        <div className="azu-cv-tools" dir="auto">
            <Link to="/tools/portfolio" className="azu-btn azu-btn-outline"><Icon name="back" size={18} /> Back to portfolio</Link>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => window.print()}><Icon name="download" size={18} /> Print or save PDF</button>
        </div>
        <p className="azu-admin-note" dir="auto">In the print window choose "Save as PDF". All this data comes from what you entered in your portfolio.</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <article className="azu-cv-wrap" dir="auto">
            <header className="azu-cv-head">
                <h1>{u?.fullName || 'Name'}</h1>
                {pr?.headline && <p className="azu-cv-headline">{pr.headline}</p>}
                <p className="azu-cv-contact">
                    {pr?.show_email && u?.email ? <span dir="ltr">{u.email}</span> : null}
                    {u?.year ? <span>Year {u.year}</span> : null}
                    {deptAr ? <span>Department <bdi dir="rtl">{deptAr}</bdi></span> : null}
                    {facAr ? <span>{facAr}</span> : null}
                </p>
            </header>

            {pr?.summary && <section className="azu-cv-sec"><h2>Summary</h2><p>{pr.summary}</p></section>}

            {(pr?.skills?.length || 0) > 0 && <section className="azu-cv-sec"><h2>Skills</h2>
                <p>{pr!.skills.join(' · ')}</p></section>}

            {(() => {
                const track = myTracks(u?.faculty, u?.department, u?.year).find((t) => t.track === u?.track)
                    || myTracks(u?.faculty, u?.department, u?.year)[0];
                const done = trackCourses(track).filter((x) => progress.done.has(courseKey(u?.year || 1, x.term, x.c)));
                if (!done.length) return null;
                return <section className="azu-cv-sec"><h2>Completed courses: {YEAR_NAMES[u?.year || 1]}</h2>
                    <p>{done.map((x) => x.c[1]).join(' · ')}</p>
                    <p className="azu-cv-note">Marked by the student on their roadmap. These are not grades.</p>
                </section>;
            })()}

            {PF_KINDS.filter((k) => items.some((i) => i.kind === k.id)).map((k) => <section className="azu-cv-sec" key={k.id}>
                <h2>{k.ar}</h2>
                <ul>
                    {items.filter((i) => i.kind === k.id).map((it) => <li key={it.id}>
                        <div className="azu-cv-row"><b>{it.title}</b><span>{rangeAr(it.start_date, it.end_date)}</span></div>
                        {(it.org || it.role) && <div className="azu-cv-sub">{[it.org, it.role].filter(Boolean).join(' — ')}</div>}
                        {it.description && <p>{it.description}</p>}
                        {it.link && <span className="azu-cv-link" dir="ltr">{it.link}</span>}
                    </li>)}
                </ul>
            </section>)}

            {pr?.goal && <section className="azu-cv-sec"><h2>Goal</h2><p>{pr.goal}</p></section>}

            {!items.length && !pr?.summary && <p className="azu-admin-note">No data yet. Go back to the portfolio and add your items first.</p>}
            <footer className="azu-cv-foot">Data entered by the student on the AZU Science platform.</footer>
        </article>
    </section>;
}
