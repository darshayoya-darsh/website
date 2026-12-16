import React from 'react';import { isHeic, toDisplayable, HEIC_FAIL_EN, HEIC_FAIL_AR } from './heic';

import { Link } from '@app/router';
import { useAuth } from './auth';
import { Crumb } from './ui';
import { Icon } from './Icon';
import { suggSubmit, suggTrack, suggUploadImage, SUGG_CAT_AR, SUGG_STATUS_AR, SUGG_SECTIONS, type SuggCategory, type SuggTrackResult } from './sugg';
import { humanErr } from './errs';
import { readLang, t, useLang } from './i18n';
import { pickLang } from './labels';
import { SUG_AR, SUGG_CAT_AR2, SUGG_STATUS_AR2, SUGG_SECTIONS_AR } from './ar3';

/* صندوق المقترحات: نموذج إرسال + متابعة بالرقم المرجعي.
   الإرسال للمسجلين اللي كمّلوا بياناتهم الدراسية فقط (الشرط مفروض في قاعدة البيانات). */

const IMG_EXT = /\.(jpe?g|png|webp)$/i;
const IMG_MAX = 2 * 1024 * 1024;

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString(readLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}

function SubmitCard() {
    useLang();
    const session = useAuth();
    const [f, setF] = React.useState({ title: '', category: 'suggestion' as SuggCategory, target_section: '', description: '', contact_name: '', contact_email: '' });
    const [img, setImg] = React.useState<File | null>(null);
    const [imgName, setImgName] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ref, setRef] = React.useState('');
    const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

    React.useEffect(() => {
        if (session) setF((x) => ({ ...x, contact_name: x.contact_name || session.user.fullName || '', contact_email: x.contact_email || session.user.email || '' }));
    }, [session]);

    if (!session) return <div className="azu-notice"><span className="azu-tag">{pickLang('Send your suggestion', SUG_AR.tag)}</span>
        <p dir="auto">{pickLang('The suggestion box is for registered students. Sign in first so you can send. ', SUG_AR.needSignIn + ' ')}<Link to="/signin">{pickLang('Sign in', SUG_AR.signIn)}</Link></p></div>;
    const u = session.user;
    if (!u.faculty || !u.department || !u.year) return <div className="azu-notice"><span className="azu-tag">{pickLang('Send your suggestion', SUG_AR.tag)}</span>
        <p dir="auto">{pickLang('Complete your academic details (faculty, department and year) from your account page first, then you can send your suggestion. ', SUG_AR.needAcad + ' ')}<Link to="/signin">{pickLang('Your account page', SUG_AR.accountPage)}</Link></p></div>;

    const pickImg = async (picked: File | null) => {
        setErr('');
        if (!picked) { setImg(null); return; }
        /* Phone photos often arrive as HEIC; convert before the size and type checks. */
        let file = picked;
        if (isHeic(picked)) {
            try { file = await toDisplayable(picked); }
            catch { setImg(null); return setErr(pickLang(HEIC_FAIL_EN, HEIC_FAIL_AR)); }
        }
        if (!IMG_EXT.test(file.name) || (file.type && !/^image\/(jpeg|png|webp)$/.test(file.type))) return setErr(pickLang('The attachment must be an image: JPG, PNG or WebP.', SUG_AR.errImg));
        if (file.size > IMG_MAX) return setErr(pickLang('The image is larger than 2 MB. Make it smaller and try again.', SUG_AR.errImgSize));
        setImg(file);
    };

    const submit = async () => {
        setErr('');
        if (f.title.trim().length < 4) return setErr(pickLang('Enter a title of at least 4 characters.', SUG_AR.errTitle));
        if (!f.target_section) return setErr(pickLang('Choose the section or service your message is about.', SUG_AR.errSection));
        if (f.description.trim().length < 20) return setErr(pickLang('Describe your suggestion or problem in at least 20 characters.', SUG_AR.errDesc));
        if (img && !imgName.trim()) return setErr(pickLang('Give the attachment a name first — this is the name the team will see.', 'سمّي المرفق الأول — ده الاسم اللي الفريق هيشوفه.'));
        if (f.contact_name.trim().length < 2) return setErr(pickLang('Enter your name.', SUG_AR.errName));
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.contact_email.trim())) return setErr(pickLang('Enter a valid email address so the team can reply to you.', SUG_AR.errEmail));
        setBusy(true);
        try {
            let key: string | null = null;
            if (img) key = await suggUploadImage(img, imgName.trim());
            const r = await suggSubmit({ title: f.title.trim(), category: f.category, target_section: f.target_section, description: f.description.trim(), attachment_key: key, contact_name: f.contact_name.trim(), contact_email: f.contact_email.trim() });
            setRef(r);
            setF({ title: '', category: 'suggestion', target_section: '', description: '', contact_name: f.contact_name, contact_email: f.contact_email });
            setImg(null);
        } catch (e) { setErr(humanErr(e, pickLang('Something went wrong. Try again.', SUG_AR.errGeneric))); }
        setBusy(false);
    };

    if (ref) return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Your suggestion was received', SUG_AR.gotTitle)}</h3>
        <p className="azu-admin-note">{pickLang('Save this reference number. You will need it to follow the status of your suggestion at any time:', SUG_AR.gotNote)}</p>
        <p className="azu-sugg-ref" dir="ltr">{ref}</p>
        <div className="azu-admin-row-actions">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => { try { navigator.clipboard.writeText(ref); } catch { /* clipboard unavailable */ } }}>{pickLang('Copy number', SUG_AR.copy)}</button>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => setRef('')}>{pickLang('Send another suggestion', SUG_AR.another)}</button>
        </div>
    </div>;

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Send your suggestion or complaint', SUG_AR.formTitle)}</h3>
        <p className="azu-admin-note">{pickLang('Your opinion matters: a suggestion, complaint, technical problem, inquiry or praise. Every message is logged with a reference number and reviewed by the platform team.', SUG_AR.formNote)}</p>
        <div className="azu-admin-grid">
            <label className="azu-field">{pickLang('Message title', SUG_AR.fTitle)}<input className="azu-input" maxLength={120} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
            <label className="azu-field">{pickLang('Message type', SUG_AR.fType)}<select className="azu-input" value={f.category} onChange={(e) => set('category', e.target.value)}>{(Object.keys(SUGG_CAT_AR) as SuggCategory[]).map((c) => <option key={c} value={c}>{pickLang(SUGG_CAT_AR[c], SUGG_CAT_AR2[c])}</option>)}</select></label>
            <label className="azu-field">{pickLang('Related section', SUG_AR.fSection)}<select className="azu-input" value={f.target_section} onChange={(e) => set('target_section', e.target.value)}>
                <option value="">{pickLang('Choose the section or service…', SUG_AR.chooseSection)}</option>
                {SUGG_SECTIONS.map((s, i) => <option key={s} value={s}>{pickLang(s, SUGG_SECTIONS_AR[i])}</option>)}
            </select></label>
        </div>
        <label className="azu-field">{pickLang('Message details', SUG_AR.fBody)}<textarea className="azu-input" rows={6} maxLength={4000} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder={pickLang('Describe your idea or problem in detail…', SUG_AR.fBodyPh)} /></label>
        <label className="azu-field">{pickLang('Attachment (optional, image up to 2 MB)', SUG_AR.fImg)}<input className="azu-input" type="file" accept="image/jpeg,image/png,image/webp,.heic,.heif" onChange={(e) => {
            const f = e.target.files?.[0] || null;
            void pickImg(f);
            if (f && !imgName.trim()) setImgName(f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 60));
        }} /></label>
        {img && <label className="azu-field">{pickLang('Attachment name (required)', 'اسم المرفق (إجباري)')}<input className="azu-input" maxLength={60} value={imgName} onChange={(e) => setImgName(e.target.value)} />{!imgName.trim() && <span className="azu-field-err" role="alert">{pickLang('Give the attachment a name first.', 'سمّي المرفق الأول.')}</span>}</label>}
        {img && <p className="azu-admin-note">{pickLang('Attachment: ', SUG_AR.attached)}{imgName.trim() || img.name}</p>}
        <div className="azu-admin-grid">
            <label className="azu-field">{pickLang('Name', SUG_AR.fName)}<input className="azu-input" maxLength={80} value={f.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></label>
            <label className="azu-field">{pickLang('Email for the reply', SUG_AR.fEmail)}<input className="azu-input" dir="ltr" maxLength={120} value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} /></label>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? pickLang('Sending…', SUG_AR.sending) : pickLang('Send', SUG_AR.send)}</button>
    </div>;
}

function TrackCard() {
    useLang();
    const [ref, setRef] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [res, setRes] = React.useState<SuggTrackResult | null>(null);
    const track = async () => {
        setErr(''); setRes(null);
        if (!ref.trim()) return setErr(pickLang('Enter the reference number.', SUG_AR.errRef));
        setBusy(true);
        try { setRes(await suggTrack(ref.trim())); }
        catch (e) { setErr(humanErr(e, pickLang('Something went wrong. Try again.', SUG_AR.errGeneric))); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Track your suggestion', SUG_AR.trackTitle)}</h3>
        <p className="azu-admin-note">{pickLang('Enter the reference number you received after sending (it starts with AZS).', SUG_AR.trackNote)}</p>
        <div className="azu-sugg-track">
            <input className="azu-input" dir="ltr" maxLength={20} placeholder="AZS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') track(); }} />
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={track}>{busy ? pickLang('One moment…', SUG_AR.sending) : pickLang('Track', SUG_AR.track)}</button>
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {res && <div className="azu-sugg-result">
            <div className="azu-sugg-result-head">
                <strong>{res.title}</strong>
                <span className="azu-tag">{SUGG_STATUS_AR[res.status] ? pickLang(SUGG_STATUS_AR[res.status], SUGG_STATUS_AR2[res.status]) : res.status}</span>
            </div>
            <p className="azu-admin-note">{SUGG_CAT_AR[res.category] ? pickLang(SUGG_CAT_AR[res.category], SUGG_CAT_AR2[res.category]) : res.category} · {pickLang('Sent ', SUG_AR.sent + ' ')}{fmtDate(res.created_at)}</p>
            {res.history && res.history.length > 0 && <ul className="azu-sugg-history">
                {res.history.map((h, i) => <li key={i}><span className="azu-sugg-history-status">{SUGG_STATUS_AR[h.status] ? pickLang(SUGG_STATUS_AR[h.status], SUGG_STATUS_AR2[h.status]) : h.status}</span><span className="azu-sugg-history-at">{fmtDate(h.at)}</span></li>)}
            </ul>}
        </div>}
    </div>;
}

export function SuggestionsPage() {
    useLang();
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: pickLang('Suggestions', SUG_AR.kicker) }]} />
        <div className="azu-kicker">{pickLang('SUGGESTIONS', SUG_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('Suggestion box', SUG_AR.title)}</h1>
        <p className="azu-intro" dir="auto">{pickLang('Your voice reaches us. Send your suggestion, complaint or note, and follow its status with a reference number without needing to contact the team.', SUG_AR.intro)}</p>
        <SubmitCard />
        <TrackCard />
        <div className="azu-notice" dir="auto"><Icon name="spark" size={16} /> <span>{pickLang('Have a general problem with the site? You can also use the ', SUG_AR.reportNote + ' ')}<Link to="/report">{pickLang('Report a problem page', SUG_AR.reportLink)}</Link>.</span></div>
    </section>;
}
