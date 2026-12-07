import React from 'react';
import { INTEREST_GROUPS, GROUP_AR, ITEM_AR } from './interests';
import { pickLang } from './labels';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Icon } from './Icon';
import { OfficialName } from './Official';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES } from './data';
import { useProgress, myTracks, trackCourses, courseKey } from './Roadmap';
import { humanErr } from './errs';
import { t, readLang } from './i18n';
import { pickLang } from './labels';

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
        throw new Error(typeof d.message === 'string' ? d.message : t('common.try_again'));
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
const kindAr = (k: string) => pickLang(PF_KINDS.find((x) => x.id === k)?.ar || 'Item', t('pf.k_' + k));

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
    add(!!profile?.headline, 10, t('pf.cs1'));
    add(!!profile?.summary, 15, t('pf.cs2'));
    add((profile?.skills?.length || 0) >= 3, 15, t('pf.cs3'));
    add((profile?.interests?.length || 0) >= 1, 10, t('pf.cs4'));
    add(!!profile?.goal, 10, t('pf.cs5'));
    add(items.length >= 1, 20, t('pf.cs6'));
    add(new Set(items.map((i) => i.kind)).size >= 2, 10, t('pf.cs7'));
    add(!!profile?.show_email, 5, t('pf.cs8'));
    add(markedCourses > 0, 5, t('pf.cs9'));
    const pct = Math.min(100, n);
    missing.sort((a, b) => b.w - a.w);
    return { pct, next: pct >= 100 ? t('pf.complete_next') : missing[0].t };
}

const monthOf = (d: string | null) => (d ? d.slice(0, 7) : '');
const monthAr = (d: string | null) => {
    if (!d) return '';
    const dt = new Date(`${d.slice(0, 7)}-01T00:00:00`);
    if (isNaN(dt.getTime())) return d.slice(0, 7);
    return dt.toLocaleDateString(readLang() === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' });
};
const rangeAr = (a: string | null, b: string | null) => {
    if (!a && !b) return '';
    if (a && !b) return `${monthAr(a)} ${t('pf.present')}`;
    if (!a && b) return t('pf.until', { d: monthAr(b) });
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
        }).catch((e) => setErr(humanErr(e, t('pf.err_load'))));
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
            flash(t('pf.saved_details'));
            load();
        } catch (e) { setErr(humanErr(e, t('pf.something'))); }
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
            flash(editId ? t('pf.item_updated') : t('pf.item_added'));
            resetForm(); setOpenForm(false); load();
        } catch (e) { setErr(humanErr(e, t('pf.something'))); }
        setBusy(false);
    };

    const del = async (id: number) => {
        setErr('');
        try { await rpc('pf_item_delete', { p_id: id }); flash(t('pf.item_deleted')); load(); }
        catch (e) { setErr(humanErr(e, t('pf.something'))); }
    };

    const items = data?.items || [];
    const counts = PF_KINDS.map((k) => ({ ...k, n: items.filter((i) => i.kind === k.id).length })).filter((k) => k.n > 0);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{t('pf.kicker')}</div>
        <h1 className="azu-title">{t('pf.title')}</h1>
        <p className="azu-pf-lead" dir="auto">
            {t('pf.lead')}
        </p>

        <div className="azu-pf-bar" dir="auto">
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => { resetForm(); setOpenForm((v) => !v); }}>
                <Icon name="spark" size={18} /> {openForm ? t('pf.close_form') : t('pf.add_item')}
            </button>
            <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> {t('pf.cv')}</Link>
        </div>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}
        {msg && <p className="azu-admin-ok" dir="auto">{msg}</p>}

        {openForm && <form className="azu-pf-form" onSubmit={saveItem} dir="auto">
            <h3 className="azu-admin-h">{editId ? t('pf.edit_item') : t('pf.new_item')}</h3>
            <div className="azu-pf-grid">
                <label className="azu-field">{t('pf.type')}
                    <select className="azu-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PfKind })}>
                        {PF_KINDS.map((k) => <option key={k.id} value={k.id}>{kindAr(k.id)}</option>)}
                    </select>
                </label>
                <label className="azu-field">{t('pf.title_f')}
                    <input className="azu-input" value={f.title} maxLength={200} required onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={t('pf.title_ph')} />
                </label>
                <label className="azu-field">{t('pf.org')}
                    <input className="azu-input" value={f.org} maxLength={200} onChange={(e) => setF({ ...f, org: e.target.value })} placeholder={t('pf.org_ph')} />
                </label>
                <label className="azu-field">{t('pf.role')}
                    <input className="azu-input" value={f.role} maxLength={120} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder={t('pf.role_ph')} />
                </label>
                <label className="azu-field">{t('pf.from')}
                    <input className="azu-input" type="month" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
                </label>
                <label className="azu-field">{t('pf.to')}
                    <input className="azu-input" type="month" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
                </label>
                <label className="azu-field azu-pf-wide">{t('pf.link')}
                    <input className="azu-input" dir="ltr" value={f.link} maxLength={400} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://…" />
                </label>
                <label className="azu-field azu-pf-wide">{t('pf.desc')}
                    <textarea className="azu-input azu-pf-area" value={f.desc} maxLength={2000} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} />
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? t('pf.saving') : editId ? t('pf.save_changes') : t('pf.add')}</button>
                {editId && <button type="button" className="azu-btn azu-btn-outline" onClick={() => { resetForm(); setOpenForm(false); }}>{t('pf.cancel_edit')}</button>}
            </div>
        </form>}

        {(() => {
            const all = data?.items || [];
            const c = completeness(data?.profile, all, 0);
            return <div className="azu-pf-card azu-pf-done" dir="auto">
                <div className="azu-pf-done-row">
                    <b>{t('pf.pct', { p: c.pct })}</b>
                    <span>{c.next}</span>
                </div>
                <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
            </div>;
        })()}

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">{t('pf.data_ready')}</h2>
            <p className="azu-admin-note">
                {t('pf.data_note_a')} <b>{u?.fullName || '—'}</b>{u?.year ? ` · ${YEAR_NAMES[u.year] || ''}` : ''}.
            </p>
            <div className="azu-offnames">
                <OfficialName label={t('pf.dept')} ar={DEPARTMENTS.find((d) => d.id === u?.department)?.ar || ''} />
                <OfficialName label={t('pf.track')} ar={u?.track} />
            </div>
            {!p.headline && <button type="button" className="azu-pf-suggest" onClick={() => setP({ ...p, headline: `${YEAR_NAMES[u?.year || 1]}${u?.department ? ` — ${DEPARTMENTS.find((d) => d.id === u?.department)?.ar || ''}` : ''}${u?.track ? ` · ${u.track}` : ''}`.trim() })}>{t('pf.use_suggest')}</button>}
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">{t('pf.about')}</h2>
            <p className="azu-admin-note">{t('pf.about_note')}</p>
            <div className="azu-pf-grid">
                <label className="azu-field azu-pf-wide">{t('pf.headline')}
                    <input className="azu-input" value={p.headline} maxLength={160} onChange={(e) => setP({ ...p, headline: e.target.value })} placeholder={t('pf.headline_ph')} />
                </label>
                <label className="azu-field azu-pf-wide">{t('pf.summary')}
                    <textarea className="azu-input azu-pf-area" rows={4} value={p.summary} maxLength={1200} onChange={(e) => setP({ ...p, summary: e.target.value })} />
                </label>
                <label className="azu-field">{t('pf.skills')}
                    <input className="azu-input" value={p.skills} onChange={(e) => setP({ ...p, skills: e.target.value })} placeholder={t('pf.skills_ph')} />
                </label>
                <div className="azu-field azu-pf-wide">{t('pf.interests')}
                    <div className="azu-int-groups">
                        {INTEREST_GROUPS.map((g) => (
                            <div key={g.id} className="azu-int-group">
                                <span className="azu-int-glabel">{pickLang(g.ar, GROUP_AR[g.id])}</span>
                                <div className="azu-pf-chips">
                                    {g.items.map((it) => {
                                        const on = p.interests.includes(it);
                                        return (
                                            <button key={it} type="button" aria-pressed={on} className={'azu-int-chip' + (on ? ' on' : '')}
                                                onClick={() => toggleInterest(it)}>{pickLang(it, ITEM_AR[it])}</button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="azu-int-extra">
                        <input className="azu-input" value={custom} maxLength={60} onChange={(e) => setCustom(e.target.value)} placeholder={t('pf.other_interest')} />
                        <button type="button" className="azu-btn" onClick={addCustom} disabled={!custom.trim() || p.interests.length >= 8}>{t('pf.add')}</button>
                    </div>
                    {p.interests.length > 0 && (
                        <div className="azu-pf-chips azu-int-picked">
                            {p.interests.map((it) => (
                                <button key={it} type="button" className="azu-int-chip on" title={t('pf.remove')} onClick={() => toggleInterest(it)}>{pickLang(it, ITEM_AR[it])} ×</button>
                            ))}
                        </div>
                    )}
                    <span className="azu-admin-note">{t('pf.choose8')}</span>
                </div>
                <label className="azu-field azu-pf-wide">{t('pf.goal')}
                    <input className="azu-input" value={p.goal} maxLength={300} onChange={(e) => setP({ ...p, goal: e.target.value })} placeholder={t('pf.goal_ph')} />
                </label>
                <label className="azu-pf-check azu-pf-wide">
                    <input type="checkbox" checked={p.showEmail} onChange={(e) => setP({ ...p, showEmail: e.target.checked })} />
                    <span>{t('pf.show_email')}</span>
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="button" className="azu-btn azu-btn-primary" onClick={saveProfile} disabled={busy}>{busy ? t('pf.saving') : t('pf.save_summary')}</button>
            </div>
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">{t('pf.items')} <span className="azu-pf-count">{items.length}</span></h2>
            {!items.length && <p className="azu-admin-note">{t('pf.items_empty')}</p>}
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
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => startEdit(it)}>{t('pf.edit')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => del(it.id)}>{t('pf.delete')}</button>
                    </div>
                </li>)}
            </ul>
        </div>

        <p className="azu-admin-note" dir="auto">
            {u?.fullName ? `${u.fullName} — ` : ''}{t('pf.footer_a')}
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
        loadPortfolio().then(setData).catch((e) => setErr(humanErr(e, 'Could not load.')));
    }, [session]);

    const items = data?.items || [];
    const pr = data?.profile;
    const progress = useProgress();
    const deptAr = DEPARTMENTS.find((d) => d.id === u?.department)?.ar || '';
    const fac = FACULTIES.find((f) => f.id === u?.faculty);
    const facAr = fac ? `${fac.ar} — ${fac.city}` : '';

    return <section className="azu-section azu-flow">
        <div className="azu-cv-tools" dir="auto">
            <Link to="/tools/portfolio" className="azu-btn azu-btn-outline"><Icon name="back" size={18} /> {t('cv.back')}</Link>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => window.print()}><Icon name="download" size={18} /> {t('cv.print')}</button>
        </div>
        <p className="azu-admin-note" dir="auto">{t('cv.print_note')}</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <article className="azu-cv-wrap" dir="auto">
            <header className="azu-cv-head">
                <h1>{u?.fullName || t('cv.name')}</h1>
                {pr?.headline && <p className="azu-cv-headline">{pr.headline}</p>}
                <p className="azu-cv-contact">
                    {pr?.show_email && u?.email ? <span dir="ltr">{u.email}</span> : null}
                    {u?.year ? <span>{t('cv.year', { n: u.year })}</span> : null}
                    {deptAr ? <span>{t('cv.dept')} <bdi dir="rtl">{deptAr}</bdi></span> : null}
                    {facAr ? <span>{facAr}</span> : null}
                </p>
            </header>

            {pr?.summary && <section className="azu-cv-sec"><h2>{t('cv.summary')}</h2><p>{pr.summary}</p></section>}

            {(pr?.skills?.length || 0) > 0 && <section className="azu-cv-sec"><h2>{t('cv.skills')}</h2>
                <p>{pr!.skills.join(' · ')}</p></section>}

            {(() => {
                const track = myTracks(u?.faculty, u?.department, u?.year).find((t) => t.track === u?.track)
                    || myTracks(u?.faculty, u?.department, u?.year)[0];
                const done = trackCourses(track).filter((x) => progress.done.has(courseKey(u?.year || 1, x.term, x.c)));
                if (!done.length) return null;
                return <section className="azu-cv-sec"><h2>{t('cv.done_courses', { y: YEAR_NAMES[u?.year || 1] })}</h2>
                    <p>{done.map((x) => x.c[1]).join(' · ')}</p>
                    <p className="azu-cv-note">{t('cv.done_note')}</p>
                </section>;
            })()}

            {PF_KINDS.filter((k) => items.some((i) => i.kind === k.id)).map((k) => <section className="azu-cv-sec" key={k.id}>
                <h2>{kindAr(k.id)}</h2>
                <ul>
                    {items.filter((i) => i.kind === k.id).map((it) => <li key={it.id}>
                        <div className="azu-cv-row"><b>{it.title}</b><span>{rangeAr(it.start_date, it.end_date)}</span></div>
                        {(it.org || it.role) && <div className="azu-cv-sub">{[it.org, it.role].filter(Boolean).join(' — ')}</div>}
                        {it.description && <p>{it.description}</p>}
                        {it.link && <span className="azu-cv-link" dir="ltr">{it.link}</span>}
                    </li>)}
                </ul>
            </section>)}

            {pr?.goal && <section className="azu-cv-sec"><h2>{t('cv.goal')}</h2><p>{pr.goal}</p></section>}

            {!items.length && !pr?.summary && <p className="azu-admin-note">{t('cv.none')}</p>}
            <footer className="azu-cv-foot">{t('cv.foot')}</footer>
        </article>
    </section>;
}
