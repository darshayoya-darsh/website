import React from 'react';
import { readLang, useLang } from './i18n';
import { LANE } from './auth';

/* hCaptcha — جاهز بس مطفّي.
   التشغيل خطوة واحدة لصاحب المنصة: حساب hCaptcha مجاني، المفتاحين في
   Supabase ← Authentication ← Attack Protection، ومفتاح الموقع هنا تحت.
   وبعدها الصفحة بتعرض الصندوق لوحدها، والتوكن بيمشي مع الدخول والتسجيل
   واستعادة كلمة السر. طول ما المفتاح فاضي مفيش أي سكربت بيتحمّل ومفيش حاجة بتظهر. */
/* مفتاح الموقع (site key) من حساب hCaptcha بتاع صاحب المنصة. مش سر: بيظهر في الصفحة.
   المفتاح السري (secret) مكانه Supabase ← Authentication ← Attack Protection، ومش في الكود. */
export const CAPTCHA_SITE_KEY = '608a0dfc-5744-43fc-bf04-5e607f0c746c';

/* The test lane lets the review lab sign in without solving hCaptcha (the widget kept
   failing there and blocked every sign-in). Live keeps the box exactly as it is: the
   build's lane is fixed at build time, so nothing here can reach the live bundle. */
export function captchaOn(): boolean {
    if (LANE === 'test') return false;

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
/* لو السكربت فشل تحميل، الزر كان بيفضل يطلب "كمّل صندوق التحقق" من غير أي صندوق يظهر.
   الحالة دي بتتعرض للمستخدم برسالة وزرار إعادة محاولة بدل الطريق المسدود. */
let failed = false;
export function captchaFailed(): boolean { return failed; }
/* الشرط اللي بيمنع الدخول. لو الصندوق فشل تحميل (شبكة، دومين مش متسجل، حجب)
   بنعدّي بدون توكن بدل ما نقفل المنصة على كل الناس: الحماية الحقيقية (قفل بعد ٥
   محاولات + حد الشبكة + كشف كلمات السر المسربة) شغالة ومش متأثرة. */
/* الشرط اللي بيمنع الدخول. طالما المشروع مفعّل عليه الكابتشا، التوكن لازم في كل
   محاولة — حتى لو الصندوق نفسه فشل يتحمّل. قبل ٣٠ ديسمبر ٢٠٢٦ كنا بنعدّي بدون
   توكن لما التحميل يفشل، والسيرفر كان بيرفض الطلب (captcha protection)، والطالب
   كان بيشوف رسالة بتطلب منه يعلّم على صندوق مخفي — وكل محاولة زي دي كانت بتتحسب
   «كلمة سر غلط» وتقفل حسابه. دلوقتي: من غير توكن مفيش إرسال، والرسالة بتقول
   الحقيقة (الصندوق مش قادر يتحمّل) مع زرار إعادة محاولة. */
export function captchaRequired(): boolean { return captchaOn(); }

/* هل صندوق التحقق جاهز يرسم؟ بيتسأل قبل ما نقول للطالب «كمّل الصندوق»
   وهو لسه ما اتحمّلش أصلًا (شبكة بطيئة: السكربت ١.٣ ميجا). */
export function captchaReady(): boolean { return typeof window !== 'undefined' && !!window.hcaptcha; }
/* الصندوق بيتفتح بأول لمسة على الفورم أو بأمر من الفورم نفسه وقت الضغط على «دخول»،
   ومفيش مؤقت بيحمّله في الخلفية: اللي مش بيسجّل دخول مش بينزّل ١.٣ ميجا على الفاضي. */
let armed = false;
const armListeners = new Set<() => void>();
export function armCaptcha(): void { armed = true; armListeners.forEach((l) => l()); }
export function retryCaptcha(): void { failed = false; loader = null; }

/* ٢٨ ديسمبر: الضغط على «دخول» قبل ما صندوق التحقق يجهز كان بيرجّع رسالة
   «لسه بيحمّل… جرّب تاني» — يعني المستخدم لازم يضغط مرتين، وعلى شبكة بطيقة
   السكربت ~١.٣ ميجا فده بياخد ثواني طويلة. الدالة دي بتفتح الصندوق وتستناه
   بدل ما ترمي رسالة، واللي بعدها بيكمّل لوحده. القفل زي ما هو: من غير توكن مفيش دخول. */
export async function ensureCaptcha(maxMs = 20000): Promise<boolean> {
    if (!captchaOn()) return true;
    if (window.hcaptcha) return true;
    armCaptcha();
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
        if (window.hcaptcha) return true;
        if (failed) return false;
        await new Promise((r) => setTimeout(r, 200));
    }
    return false;
}

function loadCaptcha(): Promise<HCaptchaApi | null> {
    if (!captchaOn()) return Promise.resolve(null);
    if (window.hcaptcha) return Promise.resolve(window.hcaptcha);
    if (loader) return loader;
    loader = new Promise((resolve) => {
        let settled = false;
        const done = (why: 'load' | 'error' | 'slow') => {
            if (settled) return;
            settled = true;
            /* ٣٠ ديسمبر: السبب الحقيقي لفشل الصندوق عند طلبة الموبايل.
               سكربت hCaptcha ~1.3 ميجا؛ على شبكة موبايل بطيئة بياخد أكتر من ٨ ثواني.
               قبل كده كان بعد ٨ ثواني بالظبط بنعلّم الصندوق «فشل» نهائيًا، فالصفحة
               كانت تعدّي الدخول من غير توكن، والسيرفر يرفضه، والطالب يشوف رسالة
               بتطلب منه يعلّم على صندوق مخفي — وكل محاولة كانت تتحسب «كلمة سر غلط».
               دلوقتي: «فشل» مابيتعلّمش غير لو السكربت رجع خطأ حقيقي (حجب/شبكة مقطوعة).
               البطء مش فشل: بنستنى لحد ٤٥ ثانية والسكربت بيكمّل لوحده. */
            if (!window.hcaptcha && why === 'error') failed = true;
            resolve(window.hcaptcha || null);
        };
        window.__azuCaptchaLoaded = () => done('load');
        const s = document.createElement('script');
        s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=__azuCaptchaLoaded';
        s.async = true;
        s.defer = true;
        s.onerror = () => done('error');
        document.head.appendChild(s);
        /* مهلة طويلة للشبكات البطيئة. لو عدّت، بنسيب loader متاح لإعادة المحاولة
           بدل ما نقفل الصفحة على الطالب. */
        setTimeout(() => done('slow'), 45000);
    });
    return loader;
}

/* الصندوق نفسه. resetKey اتغيّر يعني امسح الإجابة واطلب واحدة جديدة. */
/* الصندوق كان بيبدأ التحميل مع أول رسم. سكربت hCaptcha لوحده ~1.3 ميجا
   (hsw.js + api.js + إطار hcaptcha.html)، وده كان بيأخّر أول رسم على شبكة الموبايل
   لخمس ثواني تقريبًا. دلوقتي بيبدأ بعد أول رسم (٢.٥ ثانية) أو أول ما المستخدم يلمس
   الصفحة — أيهما أسبق. الصندوق نفسه ما اتغيّرش، والقفل على الدخول زي ما هو. */
export function LazyCaptcha(props: { onToken: (t: string) => void; resetKey: number }) {
    const [arm, setArm] = React.useState(false);
    React.useEffect(() => {
        if (arm || !captchaOn()) return;
        if (armed) { setArm(true); return; }
        let done = false;
        const go = () => { if (!done) { done = true; armed = true; setArm(true); } };
        /* ٣٠ ديسمبر: بندأ التحميل بعد أول رسم وقت ما المتصفح يبقى فاضي
           (requestIdleCallback)، مش أول ما المستخدم يلمس الصفحة. السبب: أول ضغطة
           على «دخول» كانت بتبدأ تحميل ١.٣ ميجا من الأول، فالطالب يستنى ثواني
           طويلة والزرار معلّق. اللي فاتح صفحة الدخول أصلًا مرشّح للدخول،
           والتحميل في وقت الخمول مش بيزاحم أول رسم (ده كان سبب تراجعه في ٢٩ ديسمبر). */
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        const idle = ric ? ric(go, { timeout: 3000 }) : window.setTimeout(go, 2000);
        armListeners.add(go);
        window.addEventListener('pointerdown', go, { once: true } as AddEventListenerOptions);
        window.addEventListener('focusin', go, { once: true });
        window.addEventListener('keydown', go, { once: true });
        return () => {
            try { if (ric) (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idle as number); else window.clearTimeout(idle as number); } catch { /* ignore */ }
            armListeners.delete(go);
            window.removeEventListener('pointerdown', go);
            window.removeEventListener('focusin', go);
            window.removeEventListener('keydown', go);
        };
    }, [arm]);
    if (!arm) return null;
    return <CaptchaBox {...props} />;
}

export function CaptchaBox({ onToken, resetKey }: { onToken: (t: string) => void; resetKey: number }) {
    const box = React.useRef<HTMLDivElement>(null);
    const widget = React.useRef<number | null>(null);
    /* لغة الويدجت بتتثبت وقت الرسم، فلازم نربطها بمفتاح اللغة: لو الزائر بدّل اللغة
       والصفحة مفتوحة، الصندوق بيترسم تاني باللغة الجديدة. */
    useLang(); /* الاشتراك في تغيير اللغة عشان الصندوق يتعاد رسمه مع التبديل */
    const lang = readLang();
    const renderedLang = React.useRef<string>('');
    const [state, setState] = React.useState<'loading' | 'ready' | 'failed'>('loading');
    const [tries, setTries] = React.useState(0);
    React.useEffect(() => {
        if (!captchaOn()) return;
        let alive = true;
        setState('loading');
        loadCaptcha().then((api) => {
            if (!alive) return;
            if (!api || !box.current) { setState('failed'); return; }
            setState('ready');
            if (widget.current !== null && renderedLang.current === lang) {
                try { api.reset(widget.current); } catch { /* ignore */ }
                onToken('');
                return;
            }
            if (widget.current !== null) {
                /* لغة مختلفة: امسح الصندوق وارسمه من جديد باللغة الجديدة. */
                try { api.reset(widget.current); } catch { /* ignore */ }
                widget.current = null;
                onToken('');
                if (box.current) box.current.innerHTML = '';
            }
            renderedLang.current = lang;
            widget.current = api.render(box.current, {
                sitekey: CAPTCHA_SITE_KEY,
                hl: readLang() === 'ar' ? 'ar' : 'en',
                callback: (token: string) => onToken(token),
                'expired-callback': () => onToken(''),
                'error-callback': () => onToken(''),
            });
        });
        return () => { alive = false; };
    }, [resetKey, onToken, tries, lang]);
    if (!captchaOn()) return null;
    return <>
        {/* الصندوق بيفضل في مكانه حتى لو فشل تحميله: الطالب لازم يشوف مكان التحقق
            اللي الرسالة بتتكلم عنه، بدل رسالة بتطلب منه يعلّم على حاجة مش موجودة. */}
        <div className="azu-captcha" ref={box} />
        {state === 'failed' && <div className="azu-auth-err" role="alert">
            {readLang() === 'ar'
                ? 'صندوق التحقق مش عارف يتحمّل. اتأكد من النت واضغط «حاول تاني».'
                : 'The verification box could not load. Check your connection and press "Try again".'}
            {' '}
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => { retryCaptcha(); setTries((n) => n + 1); }}>
                {readLang() === 'ar' ? 'حاول تاني' : 'Try again'}
            </button>
        </div>}
    </>;
}
