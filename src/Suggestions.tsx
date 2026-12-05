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
    try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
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

    if (!session) return <div className="azu-notice"><span className="azu-tag">Send your suggestion</span>
        <p dir="auto">The suggestion box is for registered students. Sign in first so you can send. <Link to="/signin">Sign in</Link></p></div>;
    const u = session.user;
    if (!u.faculty || !u.department || !u.year) return <div className="azu-notice"><span className="azu-tag">Send your suggestion</span>
        <p dir="auto">Complete your academic details (faculty, department and year) from your account page first, then you can send your suggestion. <Link to="/signin">Your account page</Link></p></div>;

    const pickImg = (file: File | null) => {
        setErr('');
        if (!file) { setImg(null); return; }
        if (!IMG_EXT.test(file.name) || (file.type && !/^image\/(jpeg|png|webp)$/.test(file.type))) return setErr('The attachment must be an image: JPG, PNG or WebP.');
        if (file.size > IMG_MAX) return setErr('The image is larger than 2 MB. Make it smaller and try again.');
        setImg(file);
    };

    const submit = async () => {
        setErr('');
        if (f.title.trim().length < 4) return setErr('Enter a title of at least 4 characters.');
        if (!f.target_section) return setErr('Choose the section or service your message is about.');
        if (f.description.trim().length < 20) return setErr('Describe your suggestion or problem in at least 20 characters.');
        if (f.contact_name.trim().length < 2) return setErr('Enter your name.');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.contact_email.trim())) return setErr('Enter a valid email address so the team can reply to you.');
        setBusy(true);
        try {
            let key: string | null = null;
            if (img) key = await suggUploadImage(img);
            const r = await suggSubmit({ title: f.title.trim(), category: f.category, target_section: f.target_section, description: f.description.trim(), attachment_key: key, contact_name: f.contact_name.trim(), contact_email: f.contact_email.trim() });
            setRef(r);
            setF({ title: '', category: 'suggestion', target_section: '', description: '', contact_name: f.contact_name, contact_email: f.contact_email });
            setImg(null);
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
        setBusy(false);
    };

    if (ref) return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Your suggestion was received</h3>
        <p className="azu-admin-note">Save this reference number. You will need it to follow the status of your suggestion at any time:</p>
        <p className="azu-sugg-ref" dir="ltr">{ref}</p>
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => { try { navigator.clipboard.writeText(ref); } catch { /* clipboard unavailable */ } }}>Copy number</button>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => setRef('')}>Send another suggestion</button>
        </div>
    </div>;

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Send your suggestion or complaint</h3>
        <p className="azu-admin-note">Your opinion matters: a suggestion, complaint, technical problem, inquiry or praise. Every message is logged with a reference number and reviewed by the platform team.</p>
        <div className="azu-admin-grid">
            <label className="azu-field">Message title<input className="azu-input" maxLength={120} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
            <label className="azu-field">Message type<select className="azu-input" value={f.category} onChange={(e) => set('category', e.target.value)}>{(Object.keys(SUGG_CAT_AR) as SuggCategory[]).map((c) => <option key={c} value={c}>{SUGG_CAT_AR[c]}</option>)}</select></label>
            <label className="azu-field">Related section<select className="azu-input" value={f.target_section} onChange={(e) => set('target_section', e.target.value)}>
                <option value="">Choose the section or service…</option>
                {SUGG_SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select></label>
        </div>
        <label className="azu-field">Message details<textarea className="azu-input" rows={6} maxLength={4000} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe your idea or problem in detail…" /></label>
        <label className="azu-field">Attachment (optional, image up to 2 MB)<input className="azu-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pickImg(e.target.files?.[0] || null)} /></label>
        {img && <p className="azu-admin-note">Attachment: {img.name}</p>}
        <div className="azu-admin-grid">
            <label className="azu-field">Name<input className="azu-input" maxLength={80} value={f.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></label>
            <label className="azu-field">Email for the reply<input className="azu-input" dir="ltr" maxLength={120} value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} /></label>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? 'Sending…' : 'Send'}</button>
    </div>;
}

function TrackCard() {
    const [ref, setRef] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [res, setRes] = React.useState<SuggTrackResult | null>(null);
    const track = async () => {
        setErr(''); setRes(null);
        if (!ref.trim()) return setErr('Enter the reference number.');
        setBusy(true);
        try { setRes(await suggTrack(ref.trim())); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Track your suggestion</h3>
        <p className="azu-admin-note">Enter the reference number you received after sending (it starts with AZS).</p>
        <div className="azu-sugg-track">
            <input className="azu-input" dir="ltr" maxLength={20} placeholder="AZS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') track(); }} />
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={track}>{busy ? 'One moment…' : 'Track'}</button>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {res && <div className="azu-sugg-result">
            <div className="azu-sugg-result-head">
                <strong>{res.title}</strong>
                <span className="azu-tag">{SUGG_STATUS_AR[res.status] || res.status}</span>
            </div>
            <p className="azu-admin-note">{SUGG_CAT_AR[res.category] || res.category} · Sent {fmtDate(res.created_at)}</p>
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
        <h1 className="azu-title">Suggestion box</h1>
        <p className="azu-intro" dir="auto">Your voice reaches us. Send your suggestion, complaint or note, and follow its status with a reference number without needing to contact the team.</p>
        <SubmitCard />
        <TrackCard />
        <div className="azu-notice" dir="auto"><Icon name="spark" size={16} /> <span>Have a general problem with the site? You can also use the <Link to="/report">Report a problem page</Link>.</span></div>
    </section>;
}
