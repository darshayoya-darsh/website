/* شريط يظهر أول ما أي مسار مسجّل يرجّع 401 بعد محاولة تجديد واحدة.
   قبل كده كل شاشة كانت بتقول رسالة مختلفة، والمساعد كان بيقول «مش متاح دلوقتي»،
   فالطالب ما كانش عارف إن الحل تسجيل دخول تاني. */
import * as React from 'react';
import { t } from './i18n';

export default function SessionExpired() {
    const [open, setOpen] = React.useState(false);
    React.useEffect(() => {
        /* لو الجلسة اتقفلت قبل ما الشريط يتركّب (وقت التحميل)، الحدث عدّى من غير سامع.
           العلم اللي auth.ts بيسيبه هو اللي بيمسك الحالة دي. */
        try {
            if (sessionStorage.getItem('azu_session_expired') === '1') {
                sessionStorage.removeItem('azu_session_expired');
                setOpen(true);
            }
        } catch { /* تخزين مقفول */ }
        const on = () => setOpen(true);
        /* طلب مسجّل نجح = الجلسة لسه شغالة، فالشريط يتشال بدل ما يفضل فوق اللوحة. */
        const off = () => { try { sessionStorage.removeItem('azu_session_expired'); } catch { /* ignore */ } setOpen(false); };
        window.addEventListener('azu:session-expired', on);
        window.addEventListener('azu:session-ok', off);
        return () => {
            window.removeEventListener('azu:session-expired', on);
            window.removeEventListener('azu:session-ok', off);
        };
    }, []);
    if (!open) return null;
    return <div className="azu-session-bar" role="alert">
        <span>{t('auth.err.session_expired')}</span>
        <a className="azu-session-btn" href="#/signin" onClick={() => setOpen(false)}>{t('home.login')}</a>
        <button type="button" className="azu-session-x" aria-label={t('deck.close')} onClick={() => setOpen(false)}>×</button>
    </div>;
}
