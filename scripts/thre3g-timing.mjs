/* قياس زمن الصفحات الأساسية على شبكة 3G حقيقية (throttling) + تكلفة سكربت الكابتشا.
   التشغيل: node scripts/thre3g-timing.mjs [live|test]
   بيطبع JSON فيه لكل صفحة: FCP، load، الحجم، عدد الطلبات، وأكبر ٥ مساهمين في الزمن. */
import fs from 'fs';
const LANE = process.argv[2] === 'test' ? 'test' : 'live';
const BASE = LANE === 'test' ? 'https://darshayoya-darsh.github.io/website/test/' : 'https://darshayoya-darsh.github.io/website/';
const SESSION = process.env.AZU_SESSION_FILE || '';
const PAGES = ['', '#/academic', '#/tools', '#/signin', '#/admin'];
const { default: puppeteer } = await import('puppeteer-core');
const sess = SESSION && fs.existsSync(SESSION) ? fs.readFileSync(SESSION, 'utf8') : '';

const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
});
const out = { lane: LANE, profile: '3G: 400kbps down / 400kbps up / 400ms RTT / CPU x4', pages: {}, captcha: {} };

for (const p of PAGES) {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
    if (sess) await page.evaluateOnNewDocument((k, s) => { try { localStorage.setItem(k, s); localStorage.setItem('azu_has_account', '1'); } catch { /* */ } }, LANE === 'test' ? 'azu_test_auth_v1' : 'azu_auth_v1', sess);
    const cdp = await page.target().createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 51200, uploadThroughput: 51200, connectionType: 'cellular3g' });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const t0 = Date.now();
    try { await page.goto(BASE + p, { waitUntil: 'load', timeout: 120000 }); } catch { /* */ }
    const loadMs = Date.now() - t0;
    let readyMs = -1;
    try { const t1 = Date.now(); await page.waitForFunction(() => document.body.innerText.length > 700, { timeout: 60000, polling: 200 }); readyMs = Date.now() - t1 + loadMs; } catch { /* */ }
    const info = await page.evaluate(() => {
        const res = performance.getEntriesByType('resource');
        const nav = performance.getEntriesByType('navigation')[0] || {};
        const rows = res.map((x) => ({ u: x.name.split('/').pop().slice(0, 42), ms: Math.round(x.duration), kb: Math.round((x.transferSize || 0) / 1024) }));
        return {
            fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0),
            dcl: Math.round(nav.domContentLoadedEventEnd || 0),
            requests: res.length,
            kb: Math.round(res.reduce((s, x) => s + (x.transferSize || 0), 0) / 1024),
            slowest: rows.sort((a, b) => b.ms - a.ms).slice(0, 5),
            heaviest: rows.slice().sort((a, b) => b.kb - a.kb).slice(0, 5),
            text: document.body.innerText.trim().length,
        };
    });
    out.pages[p || '/'] = { load_ms: loadMs, ready_ms: readyMs, ...info };
    await page.close();
}

/* تكلفة سكربت الكابتشا على نفس الشبكة (ده اللي بيتحمّل أول ما المستخدم يضغط «دخول»). */
{
    const page = await browser.newPage();
    const cdp = await page.target().createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 51200, uploadThroughput: 51200, connectionType: 'cellular3g' });
    await page.goto(BASE + '#/signin', { waitUntil: 'load', timeout: 120000 }).catch(() => {});
    const t = await page.evaluate(() => new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=__capDone';
        const t0 = performance.now();
        window.__capDone = () => resolve({ loaded_ms: Math.round(performance.now() - t0), via: 'onload' });
        s.onload = () => resolve({ loaded_ms: Math.round(performance.now() - t0), via: 'script-onload' });
        s.onerror = () => resolve({ loaded_ms: Math.round(performance.now() - t0), via: 'error' });
        document.head.appendChild(s);
        setTimeout(() => resolve({ loaded_ms: -1, via: 'timeout-60s' }), 60000);
    }));
    out.captcha = t;
    await page.close();
}
await browser.close();
console.log(JSON.stringify(out));
