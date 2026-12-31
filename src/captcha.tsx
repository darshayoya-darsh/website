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
/* اللي مستني الصندوق يوصل (شاشة الدخول) بيتنادى لما الويدجت يتمسك فعلًا، عشان
   الرسالة القديمة «مش عارف يتحمّل» تتشال لوحدها لو السكربت وصل متأخر. */
const readyListeners = new Set<() => void>();
export function onCaptchaReady(fn: () => void): () => void {
    readyListeners.add(fn);
    if (typeof window !== 'undefined' && window.hcaptcha) fn();
    return () => { readyListeners.delete(fn); };
}
function markReady(): void {
    failed = false;
    readyListeners.forEach((f) => f());
}
/* الشرط اللي بيمنع الدخول. طالما المشروع مفعّل عليه الكابتشا، التوكن لازم في كل
   محاولة — حتى لو الصندوق نفسه فشل يتحمّل. قبل ٣٠ ديسمبر ٢٠٢٦ كان `&& !failed`
   هنا: أول ما التحميل يفشل بنعدّي بدون توكن، والسيرفر بيرفض الطلب (captcha
   protection)، والطالب كان بيشوف رسالة «كمّل صندوق التحقق» على صندوق مخفي، وكل
   محاولة زي دي كانت بتتحسب «كلمة سر غلط» في الطرف الآخر وتقفل حسابه ٩٠٠ ثانية.
   دلوقتي: من غير توكن مفيش إرسال، والرسالة بتقول الحقيقة (الصندوق مش قادر
   يتحمّل) مع زرار «حاول تاني». */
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
/* نتيجة الانتظار. الفرق بين «لسه بيحمّل» و«فشل» هو الفرق بين طالب يستنى ثانية
   وطالب يتقاله إن النت عنده بايظ وهو مفيش عنده مشكلة. */
export type CaptchaWait = 'ready' | 'loading' | 'failed';
export async function ensureCaptcha(maxMs = 20000): Promise<CaptchaWait> {
    if (!captchaOn()) return 'ready';
    if (window.hcaptcha) return 'ready';
    armCaptcha();
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
        if (window.hcaptcha) return 'ready';
        if (failed) return 'failed';
        await new Promise((r) => setTimeout(r, 200));
    }
    /* ٣٠ ديسمبر ٢٠٢٦: مهلة الاستنى هنا (٢٠ ثانية) أقصر من مهلة تحميل السكربت
       (٤٥ ثانية)، فالسكربت لسه بيمشي ولسه ممكن يوصل. طول ما اللودر مجهّزش «فشل»،
       الرد «لسه بيحمّل» — الواجهة بتطمن الطالب وتستنى، ومش بتقول فشل. */
    return failed ? 'failed' : 'loading';
}

function loadCaptcha(): Promise<HCaptchaApi | null> {
    if (!captchaOn()) return Promise.resolve(null);
    if (window.hcaptcha) return Promise.resolve(window.hcaptcha);
    if (loader) return loader;
    loader = new Promise((resolve) => {
        let settled = false;
        const done = () => {
            /* ١ يناير ٢٠٢٧: لو السكربت وصل بعد الـ٤٥ ثانية، الحالة اتقفلت على «فشل».
               قبل كده كان بيخرج هنا على طول، فالصندوق يشتغل والرسالة تفضل «مش عارف
               يتحمّل». دلوقتي وصول متأخر بيمسح الفشل وبيبلّغ اللي مستني. */
            if (settled) {
                if (typeof window !== 'undefined' && window.hcaptcha) markReady();
                return;
            }
            settled = true;
            /* وصل متأخر = مش فشل. الفشل بيتعلّم بس لو السكربت ماوصلش خالص. */
            failed = !window.hcaptcha;
            resolve(window.hcaptcha || null);
        };
        window.__azuCaptchaLoaded = done;
        const s = document.createElement('script');
        s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=__azuCaptchaLoaded';
        s.async = true;
        s.defer = true;
        s.onerror = done;
        document.head.appendChild(s);
        /* ٣٠ ديسمبر ٢٠٢٦: كان ٨ ثواني. سكربت hCaptcha لوحده ~١.٣ ميجا (api.js +
           hsw.js + إطار hcaptcha.html)، وعلى شبكة موبايل بطيئة ٨ ثواني مش كفاية،
           فالصندوق كان بيتحسب فاشل وهو لسه بيحمّل. ٤٥ ثانية بتسيب مجال للشبكة
           البطيئة، والفشل بقى بيتسجّل بس لما السكربت نفسه يرجع خطأ حقيقي (onerror)
           أو لما الـ٤٥ ثانية تخلص من غير تحميل. */
        setTimeout(done, 45000);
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
        /* ٢٩ ديسمبر: شيلنا مؤقت الـ١.٥ ثانية. القياس اليومي ورّى إن أول رسم اتأخر ٢٤.٪
           بعد رفع الحي، والسبب إن سكربت hCaptcha (١.٣ ميجا) كان بيبدأ لوحده بعد أول
           رسم. دلوقتي بيبدأ **بس** بأول لمسة/تركيز/كتابة من المستخدم، أو لما يدوس
           «دخول» (ensureCaptcha بتفتحه وتستناه). اللي مش بيسجّل دخول مش بينزّله خالص. */
        armListeners.add(go);
        window.addEventListener('pointerdown', go, { once: true } as AddEventListenerOptions);
        window.addEventListener('focusin', go, { once: true });
        window.addEventListener('keydown', go, { once: true });
        return () => {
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
            markReady();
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
    /* ١ يناير ٢٠٢٧ (ملاحظة مراجعة): السكربت اللي يوصل بعد الـ٤٥ ثانية بيصفّر الفشل
       في الموديول، لكن حالة الصندوق نفسه كانت فاضلة 'failed' — فالرسالة تفضل معروضة
       والصندوق ما بيتعادش رسمه. بنشترك في onCaptchaReady وقت الفشل بس، فالصندوق
       يعيد المحاولة لوحده أول ما السكربت يوصل، والزرار اليدوي زي ما هو. */
    React.useEffect(() => {
        if (state !== 'failed') return;
        return onCaptchaReady(() => { retryCaptcha(); setTries((n) => n + 1); });
    }, [state]);
    if (!captchaOn()) return null;
    return <>
        {/* الصندوق بيفضل في مكانه حتى لو فشل تحميله: الرسالة بتقول «اضغط حاول تاني
            في الصندوق فوق»، فلازم يكون في صندوق ظاهر فوق الرسالة. */}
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
