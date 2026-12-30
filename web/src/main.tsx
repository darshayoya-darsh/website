import React from 'react';

import { applyTheme, readTheme, type ThemeMode } from '../../src/theme';
import { readLang } from '../../src/i18n';

/* Colour mode: the saved one for this tab, or ?pal=old|mid|new on the URL (screenshots). */
{
    const _p = new URLSearchParams(location.search).get('pal') || '';
    /* ٣٠ ديسمبر: الوضع المتوسط اتشال. أي رابط قديم بيطلب mid/b/a بيرجع للفاتح،
       عشان محدش يفضل على كلاس pal-mid مش موجود في السويتش. */
    const MAP: Record<string, ThemeMode> = { old: 'old', mid: 'old', b: 'old', new: 'new', c: 'new', a: 'old' };
    applyTheme(MAP[_p] || readTheme());
}
import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from '../../src/pwa';
import { InstallPrompt, OfflineBanner } from '../../src/InstallPrompt';
import { HashRouter } from 'react-router-dom';
import '../../src/arValidation';
import { App } from '../../src/Entry';
import '../../src/fonts.css';
import '../../src/style.css?guest';
import './web.css';

createRoot(document.getElementById('root')!).render(
    <HashRouter>
        <App />
    </HashRouter>
);

/* شاشة البداية: بنشيلها أول ما التطبيق يرسم أول شاشة فعلية، مش بمؤقت أعمى. */
{
    const splash = document.getElementById('azu-splash');
    if (splash) {
        /* اللغة النهائية بتيجي من طبقة الترجمة نفسها، فالسبلاش بيلحقها قبل ما يختفي. */
        const tag = document.getElementById('azu-splash-tag');
        const en = readLang() === 'en';
        if (tag) tag.textContent = en ? 'Student platform for the Faculties of Science, Al-Azhar University' : 'منصة طلاب كليات العلوم — جامعة الأزهر';
        splash.setAttribute('dir', en ? 'ltr' : 'rtl');
        const started = performance.now();
        const drop = () => {
            const wait = Math.max(0, 420 - (performance.now() - started));
            window.setTimeout(() => {
                splash.classList.add('azu-splash-out');
                window.setTimeout(() => splash.remove(), 500);
            }, wait);
        };
        const root = document.getElementById('root');
        const tick = () => {
            if (root && root.childElementCount > 0) drop();
            else if (performance.now() - started > 6000) drop();
            else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }
}

/* بند PWA: service worker + دعوة التثبيت (جذر React منفصل عشان مانلمسش شجرة التطبيق).
   ٢٩ ديسمبر — سرعة أول رسم: الاتنين دول مش محتاجين قبل أول رسم، وكانوا بيتنفّذوا
   على الـmain thread في نفس اللحظة اللي الـrender بيبدأ فيها. بقوا بعد ما المتصفح
   يخلص أول رسم (requestIdleCallback)، ومعاهم مهلة احتياطية ٢ ثانية. */
function afterFirstPaint(fn: () => void) {
    const idle = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: { timeout: number }) => void);
    if (typeof idle === 'function') idle(fn, { timeout: 2000 });
    else window.setTimeout(fn, 1200);
}
afterFirstPaint(() => {
    registerServiceWorker();
    const host = document.createElement('div');
    host.id = 'azu-install-host';
    document.body.appendChild(host);
    createRoot(host).render(<><OfflineBanner /><InstallPrompt /></>);
});
