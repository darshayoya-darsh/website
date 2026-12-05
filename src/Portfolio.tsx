import React from 'react';
import { INTEREST_GROUPS } from './interests';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Icon } from './Icon';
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
        throw new Error(typeof d.message === 'string' ? d.message : 'حدث خطأ. أعد المحاولة.');
    }
    return r.json();
}

export type PfKind = 'course' | 'certificate' | 'project' | 'research' | 'volunteer' | 'award' | 'skill' | 'work';
export const PF_KINDS: { id: PfKind; ar: string; icon: string }[] = [
    { id: 'course', ar: 'كورس أو مادة', icon: 'books' },
    { id: 'certificate', ar: 'شهادة', icon: 'shield' },
    { id: 'project', ar: 'مشروع', icon: 'flask' },
    { id: 'research', ar: 'بحث أو نشر', icon: 'microscope' },
    { id: 'volunteer', ar: 'تطوع', icon: 'heart' },
    { id: 'award', ar: 'جائزة', icon: 'spark' },
    { id: 'skill', ar: 'مهارة', icon: 'brain' },
    { id: 'work', ar: 'خبرة عمل', icon: 'briefcase' },
];
const kindAr = (k: string) => PF_KINDS.find((x) => x.id === k)?.ar || 'عنصر';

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
    add(!!profile?.headline, 10, 'اكتب عنوان مختصر عنك');
    add(!!profile?.summary, 15, 'اكتب نبذة قصيرة');
    add((profile?.skills?.length || 0) >= 3, 15, 'أضف 3 مهارات على الأقل');
    add((profile?.interests?.length || 0) >= 1, 10, 'أضف اهتماماتك عشان التوصيات تبقى أدق');
    add(!!profile?.goal, 10, 'اكتب هدفك الحالي');
    add(items.length >= 1, 20, 'أضف أول عنصر لملفك');
    add(new Set(items.map((i) => i.kind)).size >= 2, 10, 'نوّع عناصر ملفك (مشروع أو شهادة مع الكورسات)');
    add(!!profile?.show_email, 5, 'قرر هل بريدك يظهر في الـCV');
    add(markedCourses > 0, 5, 'علّم مقرر واحد على الأقل في خريطتك');
    const pct = Math.min(100, n);
    missing.sort((a, b) => b.w - a.w);
    return { pct, next: pct >= 100 ? 'ملفك كامل. حدّثه كل ما تخلص حاجة جديدة.' : missing[0].t };
}

const monthOf = (d: string | null) => (d ? d.slice(0, 7) : '');
const monthAr = (d: string | null) => {
    if (!d) return '';
    const [y, m] = d.split('-');
    const names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return `${names[Number(m) - 1] || m} ${y}`;
};
const rangeAr = (a: string | null, b: string | null) => {
    if (!a && !b) return '';
    if (a && !b) return `${monthAr(a)} — حتى الآن`;
    if (!a && b) return `حتى ${monthAr(b)}`;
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
            setP({
                headline: d.profile.headline || '', summary: d.profile.summary || '',
                skills: (d.profile.skills || []).join('، '), interests: d.profile.interests || [], goal: d.profile.goal || '',
                showEmail: !!d.profile.show_email,
            });
        }).catch((e) => setErr(e instanceof Error ? e.message : 'تعذر التحميل.'));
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
            flash('اتحفظت بياناتك.');
            load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ.'); }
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
            flash(editId ? 'اتحدّث العنصر.' : 'اتضاف العنصر.');
            resetForm(); setOpenForm(false); load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ.'); }
        setBusy(false);
    };

    const del = async (id: number) => {
        setErr('');
        try { await rpc('pf_item_delete', { p_id: id }); flash('اتمسح العنصر.'); load(); }
        catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ.'); }
    };

    const items = data?.items || [];
    const counts = PF_KINDS.map((k) => ({ ...k, n: items.filter((i) => i.kind === k.id).length })).filter((k) => k.n > 0);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">SCIENTIFIC PORTFOLIO</div>
        <h1 className="azu-title">ملفي العلمي</h1>
        <p className="azu-pf-lead" dir="auto">
            كل اللي بتضيفه هنا بتدخله بنفسك، ومحفوظ في حسابك وخاص بيك لوحدك — مفيش أي طالب تاني بيشوفه.
            من نفس البيانات دي تقدر تنزّل سيرة ذاتية PDF.
        </p>

        <div className="azu-pf-bar" dir="auto">
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => { resetForm(); setOpenForm((v) => !v); }}>
                <Icon name="spark" size={18} /> {openForm ? 'إغلاق النموذج' : 'أضف عنصر'}
            </button>
            <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> السيرة الذاتية (CV)</Link>
        </div>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}
        {msg && <p className="azu-admin-ok" dir="auto">{msg}</p>}

        {openForm && <form className="azu-pf-form" onSubmit={saveItem} dir="auto">
            <h3 className="azu-admin-h">{editId ? 'تعديل عنصر' : 'عنصر جديد'}</h3>
            <div className="azu-pf-grid">
                <label className="azu-field">النوع
                    <select className="azu-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PfKind })}>
                        {PF_KINDS.map((k) => <option key={k.id} value={k.id}>{k.ar}</option>)}
                    </select>
                </label>
                <label className="azu-field">العنوان
                    <input className="azu-input" value={f.title} maxLength={200} required onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثال: دورة تحليل طيفي" />
                </label>
                <label className="azu-field">الجهة
                    <input className="azu-input" value={f.org} maxLength={200} onChange={(e) => setF({ ...f, org: e.target.value })} placeholder="مثال: كلية العلوم — جامعة الأزهر" />
                </label>
                <label className="azu-field">دورك
                    <input className="azu-input" value={f.role} maxLength={120} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="مثال: عضو فريق" />
                </label>
                <label className="azu-field">من
                    <input className="azu-input" type="month" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
                </label>
                <label className="azu-field">إلى (سيبه فاضي لو مستمر)
                    <input className="azu-input" type="month" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
                </label>
                <label className="azu-field azu-pf-wide">لينك (اختياري)
                    <input className="azu-input" dir="ltr" value={f.link} maxLength={400} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://…" />
                </label>
                <label className="azu-field azu-pf-wide">وصف قصير (اختياري)
                    <textarea className="azu-input azu-pf-area" value={f.desc} maxLength={2000} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} />
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? 'جاري الحفظ…' : editId ? 'احفظ التعديل' : 'أضف'}</button>
                {editId && <button type="button" className="azu-btn azu-btn-outline" onClick={() => { resetForm(); setOpenForm(false); }}>إلغاء التعديل</button>}
            </div>
        </form>}

        {(() => {
            const all = data?.items || [];
            const c = completeness(data?.profile, all, 0);
            return <div className="azu-pf-card azu-pf-done" dir="auto">
                <div className="azu-pf-done-row">
                    <b>ملفك مكتمل {c.pct}%</b>
                    <span>{c.next}</span>
                </div>
                <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
            </div>;
        })()}

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">بيانات جاهزة من حسابك</h2>
            <p className="azu-admin-note">
                دي بتدخل الـCV تلقائي من حسابك من غير ما تكتبها: <b>{u?.fullName || '—'}</b>
                {u?.department ? ` · قسم ${DEPARTMENTS.find((d) => d.id === u.department)?.ar || u.department}` : ''}
                {u?.year ? ` · ${YEAR_NAMES[u.year] || ''}` : ''}
                {u?.track ? ` · ${u.track}` : ''}.
                {!p.headline && <button type="button" className="azu-pf-suggest" onClick={() => setP({ ...p, headline: `${DEPARTMENTS.find((d) => d.id === u?.department)?.ar || ''} — ${YEAR_NAMES[u?.year || 1]}${u?.track ? ` · ${u.track}` : ''}`.trim() })}>استخدم المقترح في العنوان المختصر</button>}
            </p>
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">نبذة عنك</h2>
            <p className="azu-admin-note">دي أساس الـCV والتوصيات. اكتبها بكلماتك، ومفيش داعي لمبالغة: المنصة بتكتب جنب كل حاجة إنها من إدخالك.</p>
            <div className="azu-pf-grid">
                <label className="azu-field azu-pf-wide">عنوان مختصر
                    <input className="azu-input" value={p.headline} maxLength={160} onChange={(e) => setP({ ...p, headline: e.target.value })} placeholder="مثال: طالب كيمياء — السنة الثالثة، مهتم بالتحليل الطيفي" />
                </label>
                <label className="azu-field azu-pf-wide">نبذة
                    <textarea className="azu-input azu-pf-area" rows={4} value={p.summary} maxLength={1200} onChange={(e) => setP({ ...p, summary: e.target.value })} />
                </label>
                <label className="azu-field">المهارات (افصل بينهم بفاصلة)
                    <input className="azu-input" value={p.skills} onChange={(e) => setP({ ...p, skills: e.target.value })} placeholder="مثال: Python، تحليل طيفي، كتابة تقارير" />
                </label>
                <div className="azu-field azu-pf-wide">الاهتمامات (للتوصيات)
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
                        <input className="azu-input" value={custom} maxLength={60} onChange={(e) => setCustom(e.target.value)} placeholder="اهتمام تاني مش في القايمة" />
                        <button type="button" className="azu-btn" onClick={addCustom} disabled={!custom.trim() || p.interests.length >= 8}>أضف</button>
                    </div>
                    {p.interests.length > 0 && (
                        <div className="azu-pf-chips azu-int-picked">
                            {p.interests.map((it) => (
                                <button key={it} type="button" className="azu-int-chip on" title="شيل" onClick={() => toggleInterest(it)}>{it} ×</button>
                            ))}
                        </div>
                    )}
                    <span className="azu-admin-note">اختر لحد 8. القايمة دي بتخلّي التوصيات أدق، واللي بتضيفه بنفسك بيتحفظ في ملفك.</span>
                </div>
                <label className="azu-field azu-pf-wide">هدفك الحالي
                    <input className="azu-input" value={p.goal} maxLength={300} onChange={(e) => setP({ ...p, goal: e.target.value })} placeholder="مثال: أشتغل في معمل تحاليل بعد التخرج" />
                </label>
                <label className="azu-pf-check azu-pf-wide">
                    <input type="checkbox" checked={p.showEmail} onChange={(e) => setP({ ...p, showEmail: e.target.checked })} />
                    <span>اعرض بريدي الإلكتروني في السيرة الذاتية (مخفي افتراضيًا، وبإذنك بس)</span>
                </label>
            </div>
            <div className="azu-pf-bar">
                <button type="button" className="azu-btn azu-btn-primary" onClick={saveProfile} disabled={busy}>{busy ? 'جاري الحفظ…' : 'احفظ نبذتك'}</button>
            </div>
        </div>

        <div className="azu-pf-card" dir="auto">
            <h2 className="azu-admin-h">عناصر ملفك <span className="azu-pf-count">{items.length}</span></h2>
            {!items.length && <p className="azu-admin-note">لسه فاضي. ابدأ بأول عنصر: كورس خدته، شهادة، مشروع، أو تطوع — أي حاجة تقدر تثبتها.</p>}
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
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => startEdit(it)}>تعديل</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => del(it.id)}>حذف</button>
                    </div>
                </li>)}
            </ul>
        </div>

        <p className="azu-admin-note" dir="auto">
            {u?.fullName ? `${u.fullName} — ` : ''}كل العناصر هنا مكتوبة بإدخالك، والمنصة مش بتضيف أو بتتحقق من صحتها.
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
        loadPortfolio().then(setData).catch((e) => setErr(e instanceof Error ? e.message : 'تعذر التحميل.'));
    }, [session]);

    const items = data?.items || [];
    const pr = data?.profile;
    const progress = useProgress();
    const deptAr = DEPARTMENTS.find((d) => d.id === u?.department)?.ar || '';
    const fac = FACULTIES.find((f) => f.id === u?.faculty);
    const facAr = fac ? `${fac.ar} — ${fac.city}` : '';

    return <section className="azu-section azu-flow">
        <div className="azu-cv-tools" dir="auto">
            <Link to="/tools/portfolio" className="azu-btn azu-btn-outline"><Icon name="back" size={18} /> رجوع للملف</Link>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => window.print()}><Icon name="download" size={18} /> اطبع أو احفظ PDF</button>
        </div>
        <p className="azu-admin-note" dir="auto">من نافذة الطباعة اختار «حفظ كـ PDF». كل البيانات دي من إدخالك في الملف العلمي.</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <article className="azu-cv-wrap" dir="auto">
            <header className="azu-cv-head">
                <h1>{u?.fullName || 'الاسم'}</h1>
                {pr?.headline && <p className="azu-cv-headline">{pr.headline}</p>}
                <p className="azu-cv-contact">
                    {pr?.show_email && u?.email ? <span dir="ltr">{u.email}</span> : null}
                    {u?.year ? <span>السنة {u.year}</span> : null}
                    {deptAr ? <span>قسم {deptAr}</span> : null}
                    {facAr ? <span>{facAr}</span> : null}
                </p>
            </header>

            {pr?.summary && <section className="azu-cv-sec"><h2>نبذة</h2><p>{pr.summary}</p></section>}

            {(pr?.skills?.length || 0) > 0 && <section className="azu-cv-sec"><h2>المهارات</h2>
                <p>{pr!.skills.join(' · ')}</p></section>}

            {(() => {
                const track = myTracks(u?.faculty, u?.department, u?.year).find((t) => t.track === u?.track)
                    || myTracks(u?.faculty, u?.department, u?.year)[0];
                const done = trackCourses(track).filter((x) => progress.done.has(courseKey(u?.year || 1, x.term, x.c)));
                if (!done.length) return null;
                return <section className="azu-cv-sec"><h2>مقررات خلّصتها — {YEAR_NAMES[u?.year || 1]}</h2>
                    <p>{done.map((x) => x.c[1]).join(' · ')}</p>
                    <p className="azu-cv-note">علّمها الطالب بنفسه في خريطته الدراسية، ومش درجات.</p>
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

            {pr?.goal && <section className="azu-cv-sec"><h2>الهدف</h2><p>{pr.goal}</p></section>}

            {!items.length && !pr?.summary && <p className="azu-admin-note">لسه مفيش بيانات. ارجع للملف وأضف عناصرك الأول.</p>}
            <footer className="azu-cv-foot">بيانات أدخلها الطالب بنفسه في منصة AZU Science.</footer>
        </article>
    </section>;
}
