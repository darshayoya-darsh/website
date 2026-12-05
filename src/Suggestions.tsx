import React from 'react';
import { Link } from '@app/router';
import { useAuth } from './auth';
import { Crumb } from './ui';
import { Icon } from './Icon';
import { suggSubmit, suggTrack, suggUploadImage, SUGG_CAT_AR, SUGG_STATUS_AR, SUGG_SECTIONS, type SuggCategory, type SuggTrackResult } from './sugg';

/* صندوق المقترحات: نموذج إرسال + متابعة بالرقم المرجعي.
   الإرسال للمسجلين اللي كمّلوا بياناتهم الدراسية فقط (الشرط مفروض في قاعدة البيانات). */

const IMG_EXT = /\.(jpe?g|png|webp)$/i;
const IMG_MAX = 2 * 1024 * 1024;

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}

function SubmitCard() {
    const session = useAuth();
    const [f, setF] = React.useState({ title: '', category: 'suggestion' as SuggCategory, target_section: '', description: '', contact_name: '', contact_email: '' });
    const [img, setImg] = React.useState<File | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ref, setRef] = React.useState('');
    const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

    React.useEffect(() => {
        if (session) setF((x) => ({ ...x, contact_name: x.contact_name || session.user.fullName || '', contact_email: x.contact_email || session.user.email || '' }));
    }, [session]);

    if (!session) return <div className="azu-notice"><span className="azu-tag">أرسل مقترحك</span>
        <p dir="auto">صندوق المقترحات للطلاب المسجلين. سجّل دخولك الأول عشان تقدر تبعت. <Link to="/signin">تسجيل الدخول</Link></p></div>;
    const u = session.user;
    if (!u.faculty || !u.department || !u.year) return <div className="azu-notice"><span className="azu-tag">أرسل مقترحك</span>
        <p dir="auto">كمّل بياناتك الدراسية (الكلية والقسم والسنة) من صفحة حسابك الأول، وبعدها تقدر تبعت مقترحك. <Link to="/signin">صفحة حسابك</Link></p></div>;

    const pickImg = (file: File | null) => {
        setErr('');
        if (!file) { setImg(null); return; }
        if (!IMG_EXT.test(file.name) || (file.type && !/^image\/(jpeg|png|webp)$/.test(file.type))) return setErr('المرفق صورة فقط: JPG أو PNG أو WebP.');
        if (file.size > IMG_MAX) return setErr('الصورة أكبر من 2 ميجابايت. صغّرها وأعد المحاولة.');
        setImg(file);
    };

    const submit = async () => {
        setErr('');
        if (f.title.trim().length < 4) return setErr('اكتب عنوانًا لا يقل عن 4 حروف.');
        if (!f.target_section) return setErr('اختار القسم أو الخدمة المتعلقة برسالتك.');
        if (f.description.trim().length < 20) return setErr('اشرح مقترحك أو مشكلتك في 20 حرفًا على الأقل.');
        if (f.contact_name.trim().length < 2) return setErr('اكتب اسمك.');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.contact_email.trim())) return setErr('اكتب بريدًا إلكترونيًا صحيحًا عشان تقدر الإدارة ترد عليك.');
        setBusy(true);
        try {
            let key: string | null = null;
            if (img) key = await suggUploadImage(img);
            const r = await suggSubmit({ title: f.title.trim(), category: f.category, target_section: f.target_section, description: f.description.trim(), attachment_key: key, contact_name: f.contact_name.trim(), contact_email: f.contact_email.trim() });
            setRef(r);
            setF({ title: '', category: 'suggestion', target_section: '', description: '', contact_name: f.contact_name, contact_email: f.contact_email });
            setImg(null);
        } catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ. أعد المحاولة.'); }
        setBusy(false);
    };

    if (ref) return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">وصل مقترحك</h3>
        <p className="azu-admin-note">احفظ الرقم المرجعي ده، هتحتاجه لمتابعة حالة مقترحك في أي وقت:</p>
        <p className="azu-sugg-ref" dir="ltr">{ref}</p>
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => { try { navigator.clipboard.writeText(ref); } catch { /* clipboard unavailable */ } }}>نسخ الرقم</button>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => setRef('')}>إرسال مقترح آخر</button>
        </div>
    </div>;

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">أرسل مقترحك أو شكواك</h3>
        <p className="azu-admin-note">رأيك بيفرق: مقترح أو شكوى أو مشكلة تقنية أو استفسار أو إشادة. كل رسالة بتتسجل برقم مرجعي وتتراجع من إدارة المنصة.</p>
        <div className="azu-admin-grid">
            <label className="azu-field">عنوان الرسالة<input className="azu-input" maxLength={120} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
            <label className="azu-field">نوع الرسالة<select className="azu-input" value={f.category} onChange={(e) => set('category', e.target.value)}>{(Object.keys(SUGG_CAT_AR) as SuggCategory[]).map((c) => <option key={c} value={c}>{SUGG_CAT_AR[c]}</option>)}</select></label>
            <label className="azu-field">القسم المستهدف<select className="azu-input" value={f.target_section} onChange={(e) => set('target_section', e.target.value)}>
                <option value="">اختار القسم أو الخدمة…</option>
                {SUGG_SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select></label>
        </div>
        <label className="azu-field">تفاصيل الرسالة<textarea className="azu-input" rows={6} maxLength={4000} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="اشرح فكرتك أو مشكلتك بالتفصيل…" /></label>
        <label className="azu-field">مرفق (اختياري، صورة حتى 2MB)<input className="azu-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pickImg(e.target.files?.[0] || null)} /></label>
        {img && <p className="azu-admin-note">المرفق: {img.name}</p>}
        <div className="azu-admin-grid">
            <label className="azu-field">الاسم<input className="azu-input" maxLength={80} value={f.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></label>
            <label className="azu-field">البريد الإلكتروني للرد<input className="azu-input" dir="ltr" maxLength={120} value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} /></label>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? 'جارٍ الإرسال…' : 'إرسال'}</button>
    </div>;
}

function TrackCard() {
    const [ref, setRef] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [res, setRes] = React.useState<SuggTrackResult | null>(null);
    const track = async () => {
        setErr(''); setRes(null);
        if (!ref.trim()) return setErr('اكتب الرقم المرجعي.');
        setBusy(true);
        try { setRes(await suggTrack(ref.trim())); }
        catch (e) { setErr(e instanceof Error ? e.message : 'حدث خطأ. أعد المحاولة.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">تابع حالة مقترحك</h3>
        <p className="azu-admin-note">اكتب الرقم المرجعي اللي وصلك بعد الإرسال (يبدأ بـ AZS).</p>
        <div className="azu-sugg-track">
            <input className="azu-input" dir="ltr" maxLength={20} placeholder="AZS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') track(); }} />
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={track}>{busy ? 'لحظات…' : 'متابعة'}</button>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {res && <div className="azu-sugg-result">
            <div className="azu-sugg-result-head">
                <strong>{res.title}</strong>
                <span className="azu-tag">{SUGG_STATUS_AR[res.status] || res.status}</span>
            </div>
            <p className="azu-admin-note">{SUGG_CAT_AR[res.category] || res.category} · أُرسل {fmtDate(res.created_at)}</p>
            {res.history && res.history.length > 0 && <ul className="azu-sugg-history">
                {res.history.map((h, i) => <li key={i}><span className="azu-sugg-history-status">{SUGG_STATUS_AR[h.status] || h.status}</span><span className="azu-sugg-history-at">{fmtDate(h.at)}</span></li>)}
            </ul>}
        </div>}
    </div>;
}

export function SuggestionsPage() {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Suggestions' }]} />
        <div className="azu-kicker">SUGGESTIONS</div>
        <h1 className="azu-title">صندوق المقترحات</h1>
        <p className="azu-intro" dir="auto">صوتك بيوصل. ابعت مقترحك أو شكواك أو ملاحظتك، وتابع حالتها برقم مرجعي من غير ما تحتاج تتواصل مع الإدارة.</p>
        <SubmitCard />
        <TrackCard />
        <div className="azu-notice" dir="auto"><Icon name="spark" size={16} /> <span>عندك مشكلة عامة في الموقع؟ تقدر برضه تستخدم <Link to="/report">صفحة الإبلاغ عن مشكلة</Link>.</span></div>
    </section>;
}
