import React from 'react';
import { isStandalone } from './pwa';
import { useLang } from './i18n';

/* دعوة تثبيت هادية: بتظهر بس لما المتصفح يقول إن التطبيق قابل للتثبيت،
   ومابتظهرش لو التطبيق متثبت أصلًا أو لو المستخدم قفلها قبل كده. */
type BipEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const DISMISS_KEY = 'azu.install.dismissed';

export function InstallPrompt() {
    const [ev, setEv] = React.useState<BipEvent | null>(null);
    const [shown, setShown] = React.useState(false);
    /* اللغة بتتقرا من طبقة الترجمة نفسها، فالكارت بيتغير مع تبديل اللغة زي باقي الموقع. */
    const en = useLang() === 'en';

    /* صفحات الأدوات فيها محرر طويل، والكارت كان بيغطي جزء منه. هناك مفيش دعوة تثبيت. */
    const [onTools, setOnTools] = React.useState(() => (typeof location !== 'undefined' ? /^#\/tools(\/|$)/.test(location.hash) : false));
    React.useEffect(() => {
        const sync = () => setOnTools(/^#\/tools(\/|$)/.test(location.hash));
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, []);

    React.useEffect(() => {
        if (isStandalone() || onTools) return;
        /* اختيار «لاحقًا» بيتخزن نهائي: مش بيرجع كل مرة. */
        try {
            if (localStorage.getItem(DISMISS_KEY)) return;
        } catch { /* التخزين مقفول */ }
        const onBip = (e: Event) => {
            e.preventDefault();
            setEv(e as BipEvent);
            setShown(true);
        };
        window.addEventListener('beforeinstallprompt', onBip);
        window.addEventListener('appinstalled', () => setShown(false));
        return () => window.removeEventListener('beforeinstallprompt', onBip);
    }, [onTools]);

    /* شريط التثبيت ثابت في آخر الشاشة، فلازم الصفحة تحجز مساحته: من غير كده بيغطي
       آخر محتوى الصفحة (كان بيغطي أول إشعار في صفحة الإشعارات).
       المساحة المحجوزة بتتقاس من ارتفاع الشريط نفسه، مش رقم ثابت: على موبايل ٣٩٠
       النص العربي بيلف تلات سطور فالشريط بيعدّي ١٠٤px، وآخر سطر في «تواصل معنا»
       و«أبلغ عن مشكلة» كان بيتغطى. */
    const barRef = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
        const on = shown && !!ev && !onTools;
        document.body.classList.toggle('azu-install-open', on);
        const el = barRef.current;
        const set = () => {
            if (el) document.body.style.setProperty('--azu-install-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
        };
        if (on) {
            set();
            const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
            if (ro && el) ro.observe(el);
            window.addEventListener('resize', set);
            return () => {
                ro?.disconnect();
                window.removeEventListener('resize', set);
                document.body.classList.remove('azu-install-open');
                document.body.style.removeProperty('--azu-install-h');
            };
        }
        document.body.style.removeProperty('--azu-install-h');
        return () => document.body.classList.remove('azu-install-open');
    }, [shown, ev, onTools]);

    if (!shown || !ev || onTools) return null;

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

    /* شريط رفيع تحت بدل كارت كبير: بيقول نفس الكلام من غير ما يغطي المحتوى. */
    return <div ref={barRef} dir={en ? 'ltr' : 'rtl'} style={{
        position: 'fixed', insetInline: 0, bottom: 0, zIndex: 9000,
        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
        background: '#243a3a', color: '#f4edda', borderTop: '1px solid #3c5350',
        boxShadow: '0 -6px 18px rgba(20,35,35,.18)', padding: '8px 14px', fontFamily: 'inherit',
    }}>
        <img src={new URL('icon-192.png', document.baseURI).href} alt="" width={26} height={26} style={{ borderRadius: 7 }} />
        <strong style={{ fontSize: 13.5 }}>{t.title}</strong>
        <span style={{ fontSize: 12.5, lineHeight: 1.5, color: '#cfe0da', flex: '1 1 220px', minWidth: 0 }}>{t.body}</span>
        <span style={{ display: 'flex', gap: 6 }}>
            <button type="button" onClick={dismiss} style={{ background: 'transparent', border: 0, color: '#cfe0da', fontSize: 12.5, cursor: 'pointer', padding: '6px 8px' }}>{t.no}</button>
            <button type="button" onClick={() => void install()} style={{ background: '#f4edda', color: '#243a3a', border: 0, borderRadius: 8, fontSize: 12.5, cursor: 'pointer', padding: '6px 14px' }}>{t.yes}</button>
        </span>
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
