import React from 'react';
import { researchList, researchAdd, researchUpdate, researchDelete, type ResResRow } from './admin';
import { loadSite, resetSite } from './siteStore';
import { RESEARCH_DISCIPLINES, RESOURCES, KIND_LABEL, ACCESS_LABEL, LEVEL_LABEL } from './research';
import type { ResKind, ResAccess, ResLevel } from './research';

/* Super admin: research resources added from the panel. They join the built-in library,
   so they show on the resources page, the discipline pages and in search. */

type Draft = {
    id: string; name: string; ar: string; url: string;
    kind: ResKind; access: ResAccess; level: ResLevel;
    disc: string[]; about: string; uses: string; note: string;
};

const blank = (): Draft => ({ id: '', name: '', ar: '', url: '', kind: 'database', access: 'free', level: 'beginner', disc: ['physics'], about: '', uses: '', note: '' });

const KINDS = Object.keys(KIND_LABEL) as ResKind[];
const ACCESSES = Object.keys(ACCESS_LABEL) as ResAccess[];
const LEVELS = Object.keys(LEVEL_LABEL) as ResLevel[];

function check(d: Draft): string {
    if (!/^[a-z0-9-]{3,40}$/.test(d.id.trim())) return 'المعرّف لازم حروف إنجليزية صغيرة وأرقام وشرطات، من ٣ لـ ٤٠ حرف، مثال: pubmed-central.';
    if (RESOURCES.some((r) => r.id === d.id.trim())) return 'المعرّف ده مستخدم بالفعل في مصدر تاني. غيّره.';
    if (d.name.trim().length < 2) return 'اكتب الاسم بالإنجليزي.';
    if (d.ar.trim().length < 2) return 'اكتب الاسم بالعربي.';
    if (!/^https:\/\/[^\s]{4,300}$/.test(d.url.trim())) return 'الرابط لازم يبدأ بـ https://';
    if (!d.disc.length) return 'اختار تخصص واحد على الأقل.';
    if (d.about.trim().length < 20) return 'الوصف قصير. اكتب ٢٠ حرف على الأقل عشان الطالب يفهم المصدر.';
    if (d.uses.split('\n').map((x) => x.trim()).filter(Boolean).length < 1) return 'اكتب استخدام واحد على الأقل (كل استخدام في سطر).';
    return '';
}

export function ResAdmin() {
    const [rows, setRows] = React.useState<ResResRow[] | null>(null);
    const [d, setD] = React.useState<Draft>(blank);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<string | null>(null);

    const load = React.useCallback(() => {
        researchList().then(setRows).catch(() => setErr('تعذر تحميل المصادر المضافة. أعد المحاولة.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ. أعد المحاولة.'); load(); }
        finally { setBusy(false); }
    };

    const bad = check(d);
    const toggleDisc = (id: string) => setD({ ...d, disc: d.disc.includes(id) ? d.disc.filter((x) => x !== id) : [...d.disc, id] });

    const add = () => {
        if (bad) return;
        void run(() => researchAdd({
            id: d.id.trim(), pos: (rows?.length || 0) + 1,
            name: d.name.trim(), ar: d.ar.trim(), url: d.url.trim(),
            kind: d.kind, access: d.access, level: d.level,
            disc: d.disc, about: d.about.trim(),
            uses: d.uses.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6),
            note: d.note.trim() || null,
        }), 'تمت إضافة المصدر. هيظهر في المكتبة والبحث.');
        setD(blank());
    };

    return <div>
        <p className="azu-admin-note">المصادر اللي بتتضاف هنا بتدخل المكتبة العلمية وصفحات التخصصات والبحث زي المصادر الأصلية بالظبط. المصادر الأصلية المدمجة في الكود مش بتتغير.</p>

        <div className="azu-admin-track">
            <p className="azu-admin-term-head">إضافة مصدر بحثي</p>
            <input className="azu-input" dir="ltr" maxLength={40} placeholder="المعرّف، مثال: pubmed-central" value={d.id} onChange={(e) => setD({ ...d, id: e.target.value })} />
            <input className="azu-input" dir="ltr" maxLength={120} placeholder="الاسم بالإنجليزي، مثال: PubMed Central" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={160} placeholder="الاسم بالعربي" value={d.ar} onChange={(e) => setD({ ...d, ar: e.target.value })} />
            <input className="azu-input" dir="ltr" maxLength={300} placeholder="https://…" value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} />
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap' }}>
                <select className="azu-input" value={d.kind} aria-label="النوع" onChange={(e) => setD({ ...d, kind: e.target.value as ResKind })}>
                    {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k].ar}</option>)}
                </select>
                <select className="azu-input" value={d.access} aria-label="الوصول" onChange={(e) => setD({ ...d, access: e.target.value as ResAccess })}>
                    {ACCESSES.map((k) => <option key={k} value={k}>{ACCESS_LABEL[k].ar}</option>)}
                </select>
                <select className="azu-input" value={d.level} aria-label="المستوى" onChange={(e) => setD({ ...d, level: e.target.value as ResLevel })}>
                    {LEVELS.map((k) => <option key={k} value={k}>{LEVEL_LABEL[k].ar}</option>)}
                </select>
            </div>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap' }}>
                {RESEARCH_DISCIPLINES.map((x) => <button key={x.id} type="button" className={`azu-btn azu-btn-sm ${d.disc.includes(x.id) ? 'azu-btn-primary' : 'azu-btn-outline'}`}
                    aria-pressed={d.disc.includes(x.id)} onClick={() => toggleDisc(x.id)}>{x.ar}</button>)}
            </div>
            <textarea className="azu-input azu-textarea" dir="auto" rows={3} maxLength={1000} placeholder="وصف المصدر للطالب (٢٠ حرف على الأقل)" value={d.about} onChange={(e) => setD({ ...d, about: e.target.value })} />
            <textarea className="azu-input azu-textarea" dir="auto" rows={3} maxLength={1200} placeholder="الاستخدامات، كل استخدام في سطر (١ لـ ٦)" value={d.uses} onChange={(e) => setD({ ...d, uses: e.target.value })} />
            <input className="azu-input" dir="auto" maxLength={300} placeholder="ملاحظة اختيارية (مثل: محتاج حساب مجاني)" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} />
            {bad && d.id !== '' && <p className="azu-admin-err" role="alert">{bad}</p>}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={add}>إضافة المصدر</button>
            </div>
        </div>

        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">لحظات…</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">مفيش مصادر مضافة من اللوحة. المكتبة شغالة بالمصادر الأصلية.</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{r.ar} — <bdi dir="ltr">{r.name}</bdi></span>
                <span className="azu-admin-row-meta" dir="auto">{KIND_LABEL[r.kind as ResKind]?.ar || r.kind} · {r.disc.map((x) => RESEARCH_DISCIPLINES.find((y) => y.id === x)?.ar || x).join(' · ')} · {r.status === 'live' ? 'ظاهر' : 'مخفي'}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                    onClick={() => void run(() => researchUpdate(r.id, { status: r.status === 'live' ? 'hidden' : 'live' }), r.status === 'live' ? 'تم إخفاء المصدر.' : 'تم إظهار المصدر.')}>
                    {r.status === 'live' ? 'إخفاء' : 'إظهار'}
                </button>
                {confirm === r.id
                    ? <>
                        <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => { setConfirm(null); void run(() => researchDelete(r.id), 'تم حذف المصدر.'); }}>تأكيد الحذف</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>إلغاء</button>
                    </>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>حذف</button>}
            </div>
        </div>)}
    </div>;
}
