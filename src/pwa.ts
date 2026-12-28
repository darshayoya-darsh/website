/* بند PWA: تسجيل service worker + دعوة التثبيت.
   التسجيل بيتعمل مرة واحدة، ومساره نسبي على مجلد الموقع عشان الحي و /test/ يشتغلوا بنفس الكود. */

/* ٢٧ ديسمبر: التسجيل بقى باسم نسخة (sw.js?v=<هاش الباندل>) عشان المتصفح يعتبره ملف
   جديد مع كل نشر ويعمل install جديد فورًا، بدل ما يستنى فحص التحديث العادي (اللي بيحترم
   كاش HTTP عشر دقايق). الهاش بيتقري من اسم الباندل المخدوم نفسه. */
export function buildTag(): string {
    try {
        const srcs = Array.from(document.scripts).map((s) => s.src).filter(Boolean);
        for (const s of srcs) {
            const m = s.match(/\/assets\/index-([^/.]+)\.js/);
            if (m) return m[1];
        }
    } catch { /* صامت */ }
    return 'dev';
}

export function swScriptUrl(): string {
    return new URL('sw.js?v=' + encodeURIComponent(buildTag()), document.baseURI).href;
}

export function registerServiceWorker(): void {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:') return;
    const url = swScriptUrl();
    const scope = new URL('./', document.baseURI).pathname;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(url, { scope })
            .then((reg) => { reg.update().catch(() => { /* صامت */ }); })
            .catch(() => {
                /* لو فشل التسجيل الموقع بيفضل شغال عادي — مفيش داعي نزعّق للمستخدم. */
            });
    });
}

export function isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches
        || (navigator as unknown as { standalone?: boolean }).standalone === true;
}
