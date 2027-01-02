import React from 'react';
import { Crumb } from './ui';
import { Icon, BrandIcon } from './Icon';
import { useAuth } from './auth';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { useSite, siteText } from './siteStore';
import { msgSend } from './msg';
import { CONTACT_EMAIL } from './data';

export function MessagePage({ kind }: { kind: 'contact' | 'report' }) {
    useLang();
    const isReport = kind === 'report';
    const [name, setName] = React.useState('');
    const [from, setFrom] = React.useState('');
    /* لو جيت من ملف معيّن (زرار «أبلغ عن الملف»)، الرسالة بتبدأ باسم الملف. */
    const [msg, setMsg] = React.useState(() => {
        try {
            const q = new URLSearchParams(window.location.hash.split('?')[1] || '');
            const about = q.get('about');
            return about ? pickLang(`About the file: ${about}` + '\n\n', `بخصوص الملف: ${about}` + '\n\n') : '';
        } catch { return ''; }
    });
    const site = useSite();
    /* بيانات التواصل عامة ومفروض تبان للزائر كمان؛ قبل كده كانت بتظهر للمسجل بس،
       والإيميل كان بيطلع فاضي لو المحتوى المنشور مالوش قيمة، فيبقى البلوك فاضي. */
    const mail = (siteText(site, 'contact.email').trim() || CONTACT_EMAIL);
    const wa = siteText(site, 'contact.whatsapp').trim();
    const waLabel = siteText(site, 'contact.whatsapp_label').trim();
    const fb = siteText(site, 'contact.facebook').trim();
    const fbLabel = siteText(site, 'contact.facebook_label').trim();
    const note = siteText(site, 'contact.note').trim();
    const auth = useAuth();
    const uid = auth?.user?.id || '';
    const ready = !!uid;
    /* مسودة: لو الجلسة وقعت والطالب اتحوّل لشاشة الزائر، الفورم بيتفك والنص اللي كتبه
       بيروح. بنحفظه في sessionStorage (بتتابع التاب بس، وبتتمسح مع قفله) ونرجّعه أول
       ما الصفحة تفتح تاني. مفتاح باسم الحساب عشان مسودة طالب ما تظهرش لحد تاني. */
    const draftKey = `azu_draft_${kind}_${uid}_v1`;
    const [draftReady, setDraftReady] = React.useState(false);
    React.useEffect(() => {
        if (!uid) return;
        try {
            const raw = sessionStorage.getItem(draftKey);
            if (raw) {
                const d = JSON.parse(raw) as { name?: string; from?: string; msg?: string };
                if (d && typeof d === 'object') {
                    if (d.name) setName(d.name);
                    if (d.from) setFrom(d.from);
                    if (d.msg) setMsg((m) => (m && m.trim() ? m : String(d.msg)));
                }
            }
        } catch { /* لا مسودة أو التخزين مقفول */ }
        setDraftReady(true);
    }, [draftKey, uid]);
    React.useEffect(() => {
        if (!draftReady || !uid) return;
        try {
            if (!name && !from && !msg) sessionStorage.removeItem(draftKey);
            else sessionStorage.setItem(draftKey, JSON.stringify({ name, from, msg }));
        } catch { /* التخزين ممتلئ أو مقفول */ }
    }, [draftReady, uid, draftKey, name, from, msg]);
    const [state, setState] = React.useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
    /* Honeypot: hidden from people and from screen readers; only a bot fills it in. */
    const [hp, setHp] = React.useState('');
    const [errText, setErrText] = React.useState('');
    /* Click + Enter handlers, never <form> submit: the File viewer iframe
       sandbox blocks form submissions (no allow-forms). Messages go to the
       in-platform inbox; on failure the text stays in the form. */
    const submit = async () => {
        if (!ready || !name.trim() || !msg.trim() || state === 'sending') return;
        setState('sending');
        try {
            await msgSend({ kind, name: name.trim(), email: from.trim() || undefined, body: msg.trim(), page: isReport ? window.location.href : undefined, user_id: uid, hp });
            try { sessionStorage.removeItem(draftKey); } catch { /* التخزين مقفول */ }
            setState('sent');
        } catch (e) {
            /* The server refuses three things with a plain Arabic sentence of its own
               (a link in the message, the daily limit, a filled hidden field).
               Show that sentence; anything else gets the generic one. */
            const raw = (e as { message?: string } | null)?.message || '';
            const ours = ['فيها رابط', 'حد الرسائل', 'الرسالة اترفضت'].find(k => raw.includes(k));
            setErrText(ours ? raw.slice(raw.indexOf(ours)).split('\n')[0].trim() : '');
            setState('error');
        }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') submit(); };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: isReport ? t('nav.report') : t('nav.contact') }]} />
        <div className="azu-kicker">{isReport ? t('msg.k_report') : t('msg.k_contact')}</div>
        <h1 className="azu-title" dir="auto">{isReport ? t('msg.t_report') : t('msg.t_contact')}</h1>
        {mail !== '' && <div className="azu-contact-lines" dir="auto">
            <p className="azu-contact-line"><Icon name="mail" size={16} /> <span>{t('msg.email')}</span> <a href={`mailto:${mail}`} dir="ltr">{mail}</a></p>
            {wa !== '' && <p className="azu-contact-line"><Icon name="whatsapp" size={16} /> <span>{t('msg.wa')}</span> <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" dir="ltr">{waLabel || wa}</a></p>}
            {fb !== '' && <p className="azu-contact-line"><BrandIcon name="facebook" size={16} /> <span>{t('msg.fb')}</span> <a href={fb} target="_blank" rel="noopener noreferrer" dir="ltr">{fbLabel || fb}</a></p>}
        </div>}
        {note !== '' && <p className="azu-note" dir="auto">{note}</p>}
        <div className="azu-form" dir="auto">
            {/* الحقل ده مصيدة بوتات: مخفي عن الناس وقارئ الشاشة، ومفيهوش أي نص مرئي
                (كلمة Website كانت بتظهر وسط الصفحة العربية). */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
                <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={e => setHp(e.target.value)} />
            </div>
            <label className="azu-field">{t('msg.name')}
                <input className="azu-input" value={name} onChange={e => setName(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">{t('msg.from')}
                <input className="azu-input" type="email" dir="ltr" value={from} onChange={e => setFrom(e.target.value)} onKeyDown={enter} disabled={!ready} />
            </label>
            <label className="azu-field">{isReport ? t('msg.problem') : t('msg.body')}
                <textarea className="azu-input azu-textarea" rows={5} value={msg} onChange={e => setMsg(e.target.value)} disabled={!ready} />
            </label>
            {state === 'sent' && <p className="azu-note" role="status">{t('msg.sent')}</p>}
            {state === 'error' && <p className="azu-note" role="alert">{errText || t('msg.failed')}</p>}
            {ready
                ? <button type="button" className="azu-btn azu-btn-primary" onClick={submit} disabled={state === 'sending' || state === 'sent' || !name.trim() || !msg.trim()}><Icon name="mail" size={15} /> {state === 'sending' ? t('msg.sending') : t('msg.send_short')}</button>
                : <p className="azu-note" dir="auto">{t('msg.signin')}{mail !== '' ? t('msg.alt') : ''}</p>}
        </div>
    </section>;
}
