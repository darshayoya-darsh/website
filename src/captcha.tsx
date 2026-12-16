import React from 'react';

/* hCaptcha — جاهز بس مطفّي.
   التشغيل خطوة واحدة لصاحب المنصة: حساب hCaptcha مجاني، المفتاحين في
   Supabase ← Authentication ← Attack Protection، ومفتاح الموقع هنا تحت.
   وبعدها الصفحة بتعرض الصندوق لوحدها، والتوكن بيمشي مع الدخول والتسجيل
   واستعادة كلمة السر. طول ما المفتاح فاضي مفيش أي سكربت بيتحمّل ومفيش حاجة بتظهر. */
/* مفتاح الموقع (site key) من حساب hCaptcha بتاع صاحب المنصة. مش سر: بيظهر في الصفحة.
   المفتاح السري (secret) مكانه Supabase ← Authentication ← Attack Protection، ومش في الكود. */
export const CAPTCHA_SITE_KEY = '608a0dfc-5744-43fc-bf04-5e607f0c746c';

export function captchaOn(): boolean {
    return CAPTCHA_SITE_KEY.trim().length > 0;
}

type HCaptchaApi = {
    render: (el: HTMLElement, opts: Record<string, unknown>) => number;
    reset: (id?: number) => void;
};
declare global {
    interface Window { hcaptcha?: HCaptchaApi; __azuCaptchaLoaded?: () => void; }
}

let loader: Promise<HCaptchaApi | null> | null = null;

function loadCaptcha(): Promise<HCaptchaApi | null> {
    if (!captchaOn()) return Promise.resolve(null);
    if (window.hcaptcha) return Promise.resolve(window.hcaptcha);
    if (loader) return loader;
    loader = new Promise((resolve) => {
        let settled = false;
        const done = () => { if (!settled) { settled = true; resolve(window.hcaptcha || null); } };
        window.__azuCaptchaLoaded = done;
        const s = document.createElement('script');
        s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=__azuCaptchaLoaded';
        s.async = true;
        s.defer = true;
        s.onerror = done;
        document.head.appendChild(s);
        setTimeout(done, 8000);
    });
    return loader;
}

/* الصندوق نفسه. resetKey اتغيّر يعني امسح الإجابة واطلب واحدة جديدة. */
export function CaptchaBox({ onToken, resetKey }: { onToken: (t: string) => void; resetKey: number }) {
    const box = React.useRef<HTMLDivElement>(null);
    const widget = React.useRef<number | null>(null);
    React.useEffect(() => {
        if (!captchaOn()) return;
        let alive = true;
        loadCaptcha().then((api) => {
            if (!alive || !api || !box.current) return;
            if (widget.current !== null) {
                try { api.reset(widget.current); } catch { /* ignore */ }
                onToken('');
                return;
            }
            widget.current = api.render(box.current, {
                sitekey: CAPTCHA_SITE_KEY,
                hl: 'ar',
                callback: (token: string) => onToken(token),
                'expired-callback': () => onToken(''),
                'error-callback': () => onToken(''),
            });
        });
        return () => { alive = false; };
    }, [resetKey, onToken]);
    if (!captchaOn()) return null;
    return <div className="azu-captcha" ref={box} />;
}
