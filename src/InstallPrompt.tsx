import React from 'react';
import { isStandalone } from './pwa';
import { useLang } from './i18n';

/* دعوة تثبيت هادية: بتظهر بس لما المتصفح يقول إن التطبيق قابل للتثبيت،
   ومابتظهرش لو التطبيق متثبت أصلًا أو لو المستخدم قفلها قبل كده. */
type BipEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const DISMISS_KEY = 'azu.install.dismissed';
const DISMISS_DAYS = 30;

export function InstallPrompt() {
    const [ev, setEv] = React.useState<BipEvent | null>(null);
    const [shown, setShown] = React.useState(false);
    /* اللغة بتتقرا من طبقة الترجمة نفسها، فالكارت بيتغير مع تبديل اللغة زي باقي الموقع. */
    const en = useLang() === 'en';

    React.useEffect(() => {
        if (isStandalone()) return;
        try {
            const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
            if (at && Date.now() - at < DISMISS_DAYS * 86400000) return;
        } catch { /* التخزين مقفول */ }
        const onBip = (e: Event) => {
            e.preventDefault();
            setEv(e as BipEvent);
            setShown(true);
        };
        window.addEventListener('beforeinstallprompt', onBip);
        window.addEventListener('appinstalled', () => setShown(false));
        return () => window.removeEventListener('beforeinstallprompt', onBip);
    }, []);

    if (!shown || !ev) return null;

    const dismiss = () => {
        setShown(false);
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
    };
    const install = async () => {
        try { await ev.prompt(); } catch { /* ignore */ }
        setShown(false);
    };

    const t = en
        ? { title: 'Install AZU Science', body: 'Add the platform to your phone and open it like any app, even without a connection.', yes: 'Install', no: 'Not now' }
        : { title: 'ثبّت AZU Science', body: 'ضيف المنصة على موبايلك وافتحها زي أي تطبيق، وتشتغل حتى من غير نت.', yes: 'تثبيت', no: 'مش دلوقتي' };

    return <div dir={en ? 'ltr' : 'rtl'} style={{
        position: 'fixed', insetInlineStart: 16, bottom: 16, zIndex: 9000, maxWidth: 330,
        background: '#fbf7ec', color: '#243a3a', border: '1px solid #d9cfb4', borderRadius: 14,
        boxShadow: '0 10px 30px rgba(20,35,35,.18)', padding: '14px 16px', fontFamily: 'inherit',
    }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <img src={new URL('icon-192.png', document.baseURI).href} alt="" width={38} height={38} style={{ borderRadius: 9 }} />
            <div style={{ flex: 1 }}>
                <strong style={{ display: 'block', fontSize: 15, marginBottom: 4 }}>{t.title}</strong>
                <span style={{ fontSize: 13, lineHeight: 1.6, color: '#41564f' }}>{t.body}</span>
            </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={dismiss} style={{ background: 'transparent', border: 0, color: '#5a6b64', fontSize: 13, cursor: 'pointer', padding: '6px 8px' }}>{t.no}</button>
            <button type="button" onClick={() => void install()} style={{ background: '#243a3a', color: '#f4edda', border: 0, borderRadius: 9, fontSize: 13, cursor: 'pointer', padding: '8px 16px' }}>{t.yes}</button>
        </div>
    </div>;
}

/* شريط صغير بيبان بس لما النت يقطع، عشان المستخدم يعرف إنه بيشوف نسخة محفوظة. */
export function OfflineBanner() {
    const [off, setOff] = React.useState(() => !navigator.onLine);
    React.useEffect(() => {
        const on = () => setOff(false);
        const gone = () => setOff(true);
        window.addEventListener('online', on);
        window.addEventListener('offline', gone);
        return () => { window.removeEventListener('online', on); window.removeEventListener('offline', gone); };
    }, []);
    const en = useLang() === 'en';
    if (!off) return null;
    return <div dir={en ? 'ltr' : 'rtl'} role="status" style={{
        position: 'fixed', top: 0, insetInline: 0, zIndex: 9500, background: '#243a3a', color: '#f4edda',
        textAlign: 'center', fontSize: 13, lineHeight: 1.6, padding: '7px 12px', fontFamily: 'inherit',
    }}>{en ? 'You are offline — showing the saved copy of the app.' : 'مفيش نت دلوقتي — بتشوف النسخة المحفوظة من التطبيق.'}</div>;
}
