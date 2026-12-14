/* شريط يظهر أول ما أي مسار مسجّل يرجّع 401 بعد محاولة تجديد واحدة.
   قبل كده كل شاشة كانت بتقول رسالة مختلفة، والمساعد كان بيقول «مش متاح دلوقتي»،
   فالطالب ما كانش عارف إن الحل تسجيل دخول تاني. */
import * as React from 'react';
import { t } from './i18n';

export default function SessionExpired() {
    const [open, setOpen] = React.useState(false);
    React.useEffect(() => {
        const on = () => setOpen(true);
        window.addEventListener('azu:session-expired', on);
        return () => { window.removeEventListener('azu:session-expired', on); };
    }, []);
    if (!open) return null;
    return <div className="azu-session-bar" role="alert">
        <span>{t('auth.err.session_expired')}</span>
        <a className="azu-session-btn" href="#/signin" onClick={() => setOpen(false)}>{t('home.login')}</a>
        <button type="button" className="azu-session-x" aria-label={t('deck.close')} onClick={() => setOpen(false)}>×</button>
    </div>;
}
