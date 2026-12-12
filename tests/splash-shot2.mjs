import puppeteer from 'puppeteer-core';
const which = process.argv[2] || 'trial';
const BASE = which === 'trial' ? 'https://darshayoya-darsh.github.io/website/test/' : 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const setter = await ctx.newPage();
  await setter.goto(BASE, { waitUntil: 'load' });
  await setter.evaluate((l) => { const t = l === 'ar' ? 'ع' : 'EN'; const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === t); if (btn) btn.click(); }, lang);
  await new Promise((r) => setTimeout(r, 800));
  const stored = await setter.evaluate(() => localStorage.getItem('azu-lang'));
  await setter.close();

  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'serviceWorker', { get: () => undefined }); } catch { } });
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/index-*.js', requestStage: 'Request' }] });
  cdp.on('Fetch.requestPaused', async (e) => { try { await cdp.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'Aborted' }); } catch { } });
  await p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1400));
  const st = await p.evaluate(() => {
    const s = document.getElementById('azu-splash');
    return { url: location.href, title: document.title, bodyLen: document.body ? document.body.innerHTML.length : 0, head: document.body ? document.body.innerHTML.slice(0, 120) : '', exists: !!s, opacity: s ? getComputedStyle(s).opacity : null, tag: (document.getElementById('azu-splash-tag') || {}).textContent };
  });
  console.log(lang, 'stored:', stored, 'splash:', JSON.stringify(st));
  await p.screenshot({ path: `/downloads/splash-${which}-${lang}.png` });
  await ctx.close();
}
await b.close();
