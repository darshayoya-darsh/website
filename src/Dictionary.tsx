import React from 'react';
import { Link } from '@instinct/files';
import { Crumb } from './ui';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { TERMS, SUBJECTS, AREAS } from './dictData';
import type { Term, Subject } from './dictData';

/* "القاموس العلمي": bilingual term cards. Built-in terms are written for this site.
   Student suggestions are reviewed before they appear (table term_suggestions). */

type Row = { id: number; subject: Subject; area: string; en: string; ar: string; def: string; status: 'pending' | 'accepted' | 'rejected' };

const normAr = (s: string) => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const PAGE = 40;

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...init, headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(r.status === 403 || d.code === '42501' ? 'ليس لديك صلاحية لهذا الإجراء.' : (d.message || 'حدث خطأ. أعد المحاولة.'));
    }
    return r;
}

function Card({ t, all, onRel, tag }: { t: Term; all: Term[]; onRel: (en: string) => void; tag?: string }) {
    return <article className="azu-dict-card">
        <div className="azu-dict-head">
            <bdi dir="ltr" className="azu-dict-en">{t.en}</bdi>
            <span className="azu-dict-ar">{t.ar}</span>
        </div>
        <p className="azu-dict-def">{t.def}</p>
        <div className="azu-dict-meta">
            <span className="azu-tag">{SUBJECTS.find((s) => s.id === t.subject)?.ar}</span>
            <span className="azu-tag">{t.area}</span>
            {tag && <span className="azu-tag">{tag}</span>}
        </div>
        {t.rel && t.rel.length > 0 && <div className="azu-dict-rel">
            <span>مصطلحات قريبة:</span>
            {t.rel.map((r) => all.some((x) => x.en === r)
                ? <button key={r} type="button" className="azu-dict-relbtn" onClick={() => onRel(r)}><bdi dir="ltr">{r}</bdi></button>
                : <bdi key={r} dir="ltr" className="azu-dict-relplain">{r}</bdi>)}
        </div>}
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
        if (en.trim().length < 2 || ar.trim().length < 2) { setErr('اكتب المصطلح بالإنجليزي والعربي.'); return; }
        if (def.trim().length < 10) { setErr('اكتب تعريفا لا يقل عن 10 حروف.'); return; }
        setBusy(true);
        try {
            await call('/term_suggestions', { method: 'POST', body: JSON.stringify({ subject, area, en: en.trim(), ar: ar.trim(), def: def.trim() }), headers: { Prefer: 'return=minimal' } }, true);
            setOk('وصل اقتراحك. هيتراجع قبل ما يظهر في القاموس.');
            setEn(''); setAr(''); setDef(''); onDone();
        } catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">اقترح مصطلح</h3>
        <div className="azu-admin-grid">
            <label className="azu-field">التخصص
                <select className="azu-input" value={subject} onChange={(e) => { const s = e.target.value as Subject; setSubject(s); setArea(AREAS[s][0]); }}>
                    {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
                </select>
            </label>
            <label className="azu-field">المجال
                <select className="azu-input" value={area} onChange={(e) => setArea(e.target.value)}>{AREAS[subject].map((a) => <option key={a} value={a}>{a}</option>)}</select>
            </label>
            <label className="azu-field">المصطلح بالإنجليزي<input className="azu-input" dir="ltr" maxLength={80} value={en} onChange={(e) => setEn(e.target.value)} /></label>
            <label className="azu-field">المصطلح بالعربي<input className="azu-input" maxLength={80} value={ar} onChange={(e) => setAr(e.target.value)} /></label>
        </div>
        <label className="azu-field">التعريف بالعربي (بكلماتك أنت، مش منسوخ من كتاب أو موقع)
            <textarea className="azu-input" rows={3} maxLength={600} value={def} onChange={(e) => setDef(e.target.value)} />
        </label>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={send}>إرسال للمراجعة</button></p>
    </div>;
}

function Review({ onChange }: { onChange: () => void }) {
    const [rows, setRows] = React.useState<Row[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try { const r = await call('/term_suggestions?select=id,subject,area,en,ar,def,status&status=eq.pending&order=created_at.asc&limit=100', {}, true); setRows(await r.json()); }
        catch (e) { setMsg(e instanceof Error ? e.message : 'تعذر التحميل.'); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const edit = (id: number, k: 'en' | 'ar' | 'def', v: string) => setRows((rs) => rs.map((r) => r.id === id ? { ...r, [k]: v } : r));
    const act = async (r: Row, accept: boolean) => {
        setMsg('');
        try {
            if (accept) await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ en: r.en.trim(), ar: r.ar.trim(), def: r.def.trim(), status: 'accepted', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            else await call(`/term_suggestions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(accept ? 'اتنشر المصطلح.' : 'اتم الرفض.'); await load(); onChange();
        } catch (e) { setMsg(e instanceof Error ? e.message : 'حدث خطأ.'); }
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">مراجعة الاقتراحات ({rows.length})</h3>
        <p className="azu-admin-note">راجع التعريف علميا وعدّله لو لزم قبل النشر. الموافقة بتنشره فورا لكل الزوار.</p>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {rows.length === 0 && <p className="azu-sched-empty">مفيش اقتراحات معلقة.</p>}
        {rows.map((r) => <div key={r.id} className="azu-dict-review">
            <div className="azu-admin-grid">
                <label className="azu-field">English<input className="azu-input" dir="ltr" value={r.en} onChange={(e) => edit(r.id, 'en', e.target.value)} /></label>
                <label className="azu-field">عربي<input className="azu-input" value={r.ar} onChange={(e) => edit(r.id, 'ar', e.target.value)} /></label>
            </div>
            <label className="azu-field">التعريف<textarea className="azu-input" rows={3} value={r.def} onChange={(e) => edit(r.id, 'def', e.target.value)} /></label>
            <p className="azu-admin-note">{SUBJECTS.find((s) => s.id === r.subject)?.ar} · {r.area}</p>
            <p><button type="button" className="azu-btn azu-btn-primary" onClick={() => act(r, true)}>موافقة ونشر</button> <button type="button" className="azu-btn azu-btn-outline" onClick={() => act(r, false)}>رفض</button></p>
        </div>)}
    </div>;
}

export function DictionaryPage() {
    const session = useAuth();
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

    const extraTerms: Term[] = extra.map((r) => ({ en: r.en, ar: r.ar, def: r.def, subject: r.subject, area: r.area }));
    const extraEn = new Set(extraTerms.map((t) => t.en));
    const all = [...TERMS, ...extraTerms].sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
    const nq = normAr(q.trim());
    const list = all.filter((t) =>
        (subject === 'all' || t.subject === subject) && (area === 'all' || t.area === area) &&
        (letter === 'all' || t.en[0].toUpperCase() === letter) &&
        (!nq || normAr(t.en).includes(nq) || normAr(t.ar).includes(nq) || normAr(t.def).includes(nq)));
    const letters = [...new Set(all.filter((t) => subject === 'all' || t.subject === subject).map((t) => t.en[0].toUpperCase()))].sort();
    const areas = subject === 'all' ? [] : AREAS[subject];
    const chip = (on: boolean, label: React.ReactNode, onClick: () => void, key: string) =>
        <button key={key} type="button" className={`azu-admin-tab${on ? ' is-on' : ''}`} onClick={onClick}>{label}</button>;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Dictionary' }]} />
        <div className="azu-kicker">SCIENTIFIC DICTIONARY</div>
        <h2 className="azu-title">القاموس العلمي</h2>
        <p className="azu-lead" dir="rtl">مصطلحات الفيزياء والكيمياء بالإنجليزي والعربي مع تعريف مختصر. التعريفات مكتوبة خصيصا للموقع وبتتراجع، ومش بديل عن الكتاب الجامعي والمحاضرة. النسخة الأولى فيزياء وكيمياء، والباقي بيتضاف بالتدريج.</p>

        <div dir="rtl">
            <label className="azu-field">ابحث بالعربي أو الإنجليزي
                <input className="azu-input" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="مثال: entropy أو إنتروبي أو مكثف" />
            </label>
            <div className="azu-lab-tabs" role="tablist">
                {chip(subject === 'all', 'الكل', () => { setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); }, 's-all')}
                {SUBJECTS.map((s) => chip(subject === s.id, s.ar, () => { setSubject(s.id); setArea('all'); setLetter('all'); setLimit(PAGE); }, s.id))}
            </div>
            {areas.length > 0 && <div className="azu-lab-tabs azu-lab-subs">
                {chip(area === 'all', 'كل المجالات', () => { setArea('all'); setLimit(PAGE); }, 'a-all')}
                {areas.map((a) => chip(area === a, a, () => { setArea(a); setLimit(PAGE); }, a))}
            </div>}
            <div className="azu-dict-letters" dir="ltr" aria-label="الحروف">
                <button type="button" className={`azu-dict-letter${letter === 'all' ? ' is-on' : ''}`} onClick={() => { setLetter('all'); setLimit(PAGE); }}>All</button>
                {letters.map((l) => <button key={l} type="button" className={`azu-dict-letter${letter === l ? ' is-on' : ''}`} onClick={() => { setLetter(l); setLimit(PAGE); }}>{l}</button>)}
            </div>
            <p className="azu-admin-note">{list.length} مصطلح من {all.length}.</p>
        </div>

        <div className="azu-dict-list" dir="rtl">
            {list.length === 0 && <p className="azu-sched-empty">مفيش مصطلح بالاسم ده. تقدر تقترحه تحت.</p>}
            {list.slice(0, limit).map((t) => <Card key={t.subject + t.en} t={t} all={all} tag={extraEn.has(t.en) ? 'مقترح ومراجَع' : undefined}
                onRel={(en) => { setQ(en); setSubject('all'); setArea('all'); setLetter('all'); setLimit(PAGE); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
        </div>
        {list.length > limit && <p dir="rtl"><button type="button" className="azu-btn azu-btn-outline" onClick={() => setLimit(limit + PAGE)}>عرض المزيد</button></p>}

        <div dir="rtl">
            {session
                ? <p><button type="button" className="azu-btn azu-btn-outline" aria-expanded={showSuggest} onClick={() => setShowSuggest(!showSuggest)}>{showSuggest ? 'إخفاء اقتراح مصطلح' : 'اقترح مصطلح'}</button></p>
                : <p><Link to="/signin" className="azu-btn azu-btn-outline">سجّل دخولك عشان تقترح مصطلح</Link></p>}
        </div>
        {session && showSuggest && <Suggest onDone={() => { /* pending items are not public */ }} />}
        {reviewer && <Review onChange={loadExtra} />}
        <div className="azu-admin-card" dir="rtl">
            <h3 className="azu-admin-h">عن المحتوى</h3>
            <p className="azu-admin-note">التعريفات اتكتبت من الصفر للموقع (مفيش قاموس منسوخ). المصطلحات العربية حسب الشائع في الكتب الجامعية، وممكن تختلف التسمية من كتاب لكتاب. لو لقيت خطأ علمي ابعتلنا من صفحة "الإبلاغ عن مشكلة".</p>
        </div>
    </section>;
}
