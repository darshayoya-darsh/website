import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/index.html';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const mode of ['browser', 'standalone']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  if (mode === 'standalone') {
    /* محاكاة التطبيق المثبت: matchMedia بيرجّع standalone، ونفس اللي بيحصل في أندرويد/iOS */
    await p.evaluateOnNewDocument(() => {
      const orig = window.matchMedia.bind(window);
      window.matchMedia = (q) => /display-mode:\s*standalone/.test(q)
        ? { matches: true, media: q, onchange: null, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { }, dispatchEvent() { return false; } }
        : orig(q);
    });
  }
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await new Promise((r) => setTimeout(r, 700));
  const early = await p.evaluate(() => ({ splash: !!document.getElementById('azu-splash'), display: (() => { const s = document.getElementById('azu-splash'); return s ? getComputedStyle(s).display : 'absent'; })() }));
  await p.screenshot({ path: `/downloads/mode-${mode}-early.png` });
  await new Promise((r) => setTimeout(r, 5000));
  const late = await p.evaluate(() => ({ splash: !!document.getElementById('azu-splash'), appPainted: (document.getElementById('root') || {}).childElementCount > 0 }));
  await p.screenshot({ path: `/downloads/mode-${mode}-late.png` });
  console.log(mode, 'early:', JSON.stringify(early), 'late:', JSON.stringify(late));
  await ctx.close();
}
await b.close();
