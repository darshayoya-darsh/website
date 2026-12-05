import React from 'react';
import { Icon } from './Icon';
import { labList, labAdd, labUpdate, labDelete, type LabSimRow } from './admin';
import { loadSite, resetSite } from './siteStore';
import { SECTIONS } from './labData';

/* Super admin: the virtual lab table. Adds a simulation to a topic on /tools/lab,
   hides it or deletes it. Built-in rows stay as they are; these rows are extra. */

const KINDS: [LabSimRow['kind'], string, string][] = [
    ['phet', 'PhET (تشغيل داخل الصفحة)', 'معرّف المحاكاة من PhET، مثل pendulum-lab'],
    ['fendt', 'Walter Fendt (تشغيل داخل الصفحة)', 'اسم الملف، مثل pendulum_en.htm'],
    ['ray', 'Ray Optics (تشغيل داخل الصفحة)', 'مش محتاج معرّف ولا رابط'],
    ['link', 'رابط خارجي', 'رابط https يفتح عند صاحبه'],
];

type Draft = { section_id: string; sub_id: string; topic: string; kind: LabSimRow['kind']; sim_id: string; label: string; url: string; source: string };

const blank = (): Draft => ({ section_id: SECTIONS[0].id, sub_id: SECTIONS[0].subs[0]?.id || '', topic: '', kind: 'phet', sim_id: '', label: '', url: '', source: '' });

function check(d: Draft): string {
    if (d.topic.trim().length < 3) return 'اكتب اسم الموضوع (٣ حروف على الأقل).';
    if (d.label.trim().length < 2) return 'اكتب اسم المحاكاة اللي هيظهر للطالب.';
    if (d.kind === 'phet' && !/^[a-z0-9-]{2,60}$/i.test(d.sim_id.trim())) return 'معرّف PhET لازم يكون حروف إنجليزية صغيرة وأرقام وشرطات، مثل pendulum-lab.';
    if (d.kind === 'fendt' && !/^[A-Za-z0-9._-]{3,80}$/.test(d.sim_id.trim())) return 'اسم ملف Walter Fendt لازم يكون زي pendulum_en.htm.';
    if (d.kind === 'link' && !/^https:\/\/[^\s]{4,300}$/.test(d.url.trim())) return 'الرابط لازم يبدأ بـ https://';
    return '';
}

export function LabAdmin() {
    const [rows, setRows] = React.useState<LabSimRow[] | null>(null);
    const [d, setD] = React.useState<Draft>(blank);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirm, setConfirm] = React.useState<number | null>(null);

    const load = React.useCallback(() => {
        labList().then(setRows).catch(() => setErr('تعذر تحميل جدول المعمل. أعد المحاولة.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const run = async (fn: () => Promise<void>, msg: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); resetSite(); await loadSite(); load(); setOk(msg); }
        catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ. أعد المحاولة.'); load(); }
        finally { setBusy(false); }
    };

    const sec = SECTIONS.find((s) => s.id === d.section_id) || SECTIONS[0];
    const topics = Array.from(new Set(sec.subs.filter((x) => !d.sub_id || x.id === d.sub_id).flatMap((x) => x.rows.map((r) => r.t))));
    const bad = check(d);

    const add = () => {
        if (bad) return;
        const pos = Math.max(-1, ...(rows || []).filter((r) => r.section_id === d.section_id && r.sub_id === d.sub_id).map((r) => r.pos)) + 1;
        void run(() => labAdd({
            pos,
            section_id: d.section_id,
            sub_id: d.sub_id,
            topic: d.topic.trim(),
            kind: d.kind,
            sim_id: d.kind === 'phet' || d.kind === 'fendt' ? d.sim_id.trim() : null,
            label: d.label.trim(),
            url: d.kind === 'link' ? d.url.trim() : null,
            source: d.kind === 'link' ? (d.source.trim() || null) : null,
        }), 'تمت إضافة المحاكاة. هتظهر في صفحة المعمل.');
        setD({ ...blank(), section_id: d.section_id, sub_id: d.sub_id });
    };

    const secName = (id: string) => SECTIONS.find((s) => s.id === id)?.ar || id;
    const subName = (id: string, secId: string) => SECTIONS.find((s) => s.id === secId)?.subs.find((x) => x.id === id)?.ar || (id || '—');

    return <div>
        <p className="azu-admin-note">المحاكاة اللي بتتضاف هنا بتظهر في صفحة المعمل تحت الموضوع اللي تختاره. المحاكاة الأصلية المدمجة في الكود مش بتتغير، وإنت بتضيف فوقها. الغلق بيخفيها من الطلبة من غير ما تتمسح.</p>

        <div className="azu-admin-track">
            <p className="azu-admin-term-head">إضافة محاكاة</p>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap' }}>
                <select className="azu-input" value={d.section_id} aria-label="التخصص"
                    onChange={(e) => { const s = SECTIONS.find((x) => x.id === e.target.value)!; setD({ ...d, section_id: s.id, sub_id: s.subs[0]?.id || '' }); }}>
                    {SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
                </select>
                {sec.subs.length > 1 && <select className="azu-input" value={d.sub_id} aria-label="الفرع"
                    onChange={(e) => setD({ ...d, sub_id: e.target.value })}>
                    {sec.subs.map((x) => <option key={x.id} value={x.id}>{x.ar}</option>)}
                </select>}
            </div>
            <input className="azu-input" dir="auto" list="azu-lab-topics" maxLength={200} placeholder="الموضوع (زي ما هو مكتوب في الصفحة، مثال: البندول البسيط وتعيين g)" value={d.topic} onChange={(e) => setD({ ...d, topic: e.target.value })} />
            <datalist id="azu-lab-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap' }}>
                <select className="azu-input" value={d.kind} aria-label="نوع المحاكاة" onChange={(e) => setD({ ...d, kind: e.target.value as LabSimRow['kind'] })}>
                    {KINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
            </div>
            {(d.kind === 'phet' || d.kind === 'fendt') && <input className="azu-input" dir="ltr" maxLength={80} placeholder={KINDS.find((k) => k[0] === d.kind)![2]} value={d.sim_id} onChange={(e) => setD({ ...d, sim_id: e.target.value })} />}
            {d.kind === 'link' && <>
                <input className="azu-input" dir="ltr" maxLength={300} placeholder="https://…" value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} />
                <input className="azu-input" dir="auto" maxLength={120} placeholder="اسم الموقع صاحب الرابط (اختياري)" value={d.source} onChange={(e) => setD({ ...d, source: e.target.value })} />
            </>}
            <input className="azu-input" dir="ltr" maxLength={120} placeholder="الاسم الظاهر للطالب، مثال: Pendulum Lab" value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} />
            {bad && d.topic !== '' && <p className="azu-admin-err" role="alert">{bad}</p>}
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy || !!bad} onClick={add}>إضافة المحاكاة</button>
            </div>
        </div>

        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">لحظات…</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">مفيش محاكاة مضافة من اللوحة. الصفحة شغالة بالمحاكاة الأصلية.</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{r.topic}</span>
                <span className="azu-admin-row-meta" dir="auto">{secName(r.section_id)} · {subName(r.sub_id, r.section_id)} · {r.label} · {r.kind === 'link' ? (r.url || '') : (r.sim_id || '')} · {r.status === 'live' ? 'ظاهرة' : 'مخفية'}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                    onClick={() => void run(() => labUpdate(r.id, { status: r.status === 'live' ? 'hidden' : 'live' }), r.status === 'live' ? 'تم إخفاء المحاكاة.' : 'تم إظهار المحاكاة.')}>
                    {r.status === 'live' ? 'إخفاء' : 'إظهار'}
                </button>
                {confirm === r.id
                    ? <>
                        <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => { setConfirm(null); void run(() => labDelete(r.id), 'تم حذف المحاكاة.'); }}>تأكيد الحذف</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirm(null)}>إلغاء</button>
                    </>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirm(r.id)}>حذف</button>}
            </div>
        </div>)}
        <p className="azu-admin-row-meta" dir="auto"><Icon name="flask" size={13} /> المحاكاة المضافة بتظهر جوه الموضوع اللي بنفس الاسم. لو الاسم مش موجود، بتظهر كسطر جديد لوحده في نفس الفرع.</p>
    </div>;
}
