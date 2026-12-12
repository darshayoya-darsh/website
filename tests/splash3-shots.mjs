import puppeteer from 'puppeteer-core';
const BASE = 'https://darshayoya-darsh.github.io/website/test/index.html';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const v of ['1', '2', '3']) {
  for (const lang of ['ar', 'en']) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await p.evaluateOnNewDocument((l) => {
      try { localStorage.setItem('azu-lang', l); } catch { }
      try { Object.defineProperty(navigator, 'serviceWorker', { get: () => undefined }); } catch { }
    }, lang);
    const cdp = await p.target().createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*index-*.js*', requestStage: 'Request' }] });
    cdp.on('Fetch.requestPaused', async (e) => { try { await cdp.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'Aborted' }); } catch { } });
    await p.goto(`${BASE}?splash=${v}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await new Promise((r) => setTimeout(r, v === '3' ? 2200 : 1400));
    const st = await p.evaluate(() => {
      const s = document.getElementById('azu-splash');
      return { cls: s ? s.className : null, tag: (document.getElementById('azu-splash-tag') || {}).textContent, opacity: s ? getComputedStyle(s).opacity : null };
    });
    console.log('v' + v, lang, JSON.stringify(st));
    await p.screenshot({ path: `/downloads/splash-v${v}-${lang}.png` });
    await ctx.close();
  }
}
await b.close();
