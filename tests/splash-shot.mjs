import puppeteer from 'puppeteer-core';
const which = process.argv[2] || 'trial';
const BASE = which === 'trial' ? 'https://darshayoya-darsh.github.io/website/test/' : 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });

for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const setter = await ctx.newPage();
  await setter.goto(BASE, { waitUntil: 'load' });
  await setter.evaluate((l) => {
    const t = l === 'ar' ? 'ع' : 'EN';
    const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === t);
    if (btn) btn.click();
  }, lang);
  await new Promise((r) => setTimeout(r, 800));
  const stored = await setter.evaluate(() => localStorage.getItem('azu-lang'));
  await setter.close();

  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 600, downloadThroughput: 40 * 1024, uploadThroughput: 20 * 1024 });
  const nav = p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
  let mid = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 100));
    try {
      mid = await p.evaluate(() => {
        const s = document.getElementById('azu-splash');
        return { ready: document.readyState, lang: document.documentElement.lang, exists: !!s, visible: s ? getComputedStyle(s).visibility : null, opacity: s ? getComputedStyle(s).opacity : null, tag: (document.getElementById('azu-splash-tag') || {}).textContent };
      });
    } catch { mid = null; }
    if (mid && mid.exists && mid.visible === 'visible' && mid.opacity === '1' && mid.ready !== 'loading') break;
  }
  await new Promise((r) => setTimeout(r, 700));
  console.log(lang, 'stored:', stored, 'captured:', JSON.stringify(mid));
  await p.screenshot({ path: `/downloads/splash-${which}-${lang}.png` });
  await nav;
  await new Promise((r) => setTimeout(r, 3500));
  console.log(lang, 'after load:', JSON.stringify(await p.evaluate(() => ({ gone: !document.getElementById('azu-splash'), root: (document.getElementById('root') || {}).childElementCount || 0 }))));
  await p.close();
  await ctx.close();
}
await b.close();
