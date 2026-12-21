/* بند PWA: تسجيل service worker + دعوة التثبيت.
   التسجيل بيتعمل مرة واحدة، ومساره نسبي على مجلد الموقع عشان الحي و /test/ يشتغلوا بنفس الكود. */

export function registerServiceWorker(): void {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:') return;
    const url = new URL('sw.js', document.baseURI).href;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(url, { scope: new URL('./', document.baseURI).pathname }).catch(() => {
            /* لو فشل التسجيل الموقع بيفضل شغال عادي — مفيش داعي نزعّق للمستخدم. */
        });
    });
}

export function isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches
        || (navigator as unknown as { standalone?: boolean }).standalone === true;
}
