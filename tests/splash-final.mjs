import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/index.html';
const PFX = process.env.PFX || '/downloads/splash-final';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });

async function shot(lang, param, file, reduce) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((l) => {
    try { localStorage.setItem('azu-lang', l); } catch { }
    try { Object.defineProperty(navigator, 'serviceWorker', { get: () => undefined }); } catch { }
  }, lang);
  if (reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*index-*.js*', requestStage: 'Request' }] });
  cdp.on('Fetch.requestPaused', async (e) => { try { await cdp.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'Aborted' }); } catch { } });
  await p.goto(`${BASE}${param}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
  const st = await p.evaluate(() => {
    const s = document.getElementById('azu-splash');
    const cs = s ? getComputedStyle(s) : null;
    const inner = document.querySelector('.azu-splash-inner');
    const logo = document.querySelector('.azu-splash-logo');
    return {
      cls: s ? s.className : null,
      dir: s ? s.getAttribute('dir') : null,
      tag: (document.getElementById('azu-splash-tag') || {}).textContent,
      bar: !!document.querySelector('.azu-splash-bar'),
      bg: cs ? cs.backgroundImage.slice(0, 60) : null,
      ringAnim: s ? getComputedStyle(s, '::before').animationName : null,
      innerAnim: inner ? getComputedStyle(inner).animationName : null,
      logoAnim: logo ? getComputedStyle(logo).animationName : null,
      logoShadow: logo ? getComputedStyle(logo).boxShadow.slice(0, 40) : null,
    };
  });
  console.log(lang, param || '(no param)', reduce ? 'reduced' : 'normal', JSON.stringify(st));
  if (file) await p.screenshot({ path: file });
  await ctx.close();
}

await shot('ar', '', `${PFX}-ar.png`, false);
await shot('en', '', `${PFX}-en.png`, false);
await shot('ar', '?splash=1', null, false);
await shot('ar', '?splash=3', null, false);
await shot('ar', '', null, true);
await b.close();
