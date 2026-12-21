import puppeteer from 'puppeteer-core';
const which = process.argv[2] || 'trial';
const BASE = which === 'trial' ? 'https://darshayoya-darsh.github.io/website/test/' : 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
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
  await p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
  const st = await p.evaluate(() => {
    const s = document.getElementById('azu-splash');
    return { exists: !!s, opacity: s ? getComputedStyle(s).opacity : null, tag: (document.getElementById('azu-splash-tag') || {}).textContent, lang: localStorage.getItem('azu-lang') };
  });
  console.log(lang, JSON.stringify(st));
  await p.screenshot({ path: `/downloads/splash-${which}-${lang}.png` });
  await ctx.close();
}
await b.close();
