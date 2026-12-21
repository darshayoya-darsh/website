import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/index.html';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [tag, cfg] of [['mob', { width: 390, height: 844 }], ['desk', { width: 1440, height: 900 }]]) {
  for (const lang of ['ar', 'en']) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ ...cfg, deviceScaleFactor: 1 });
    await p.evaluateOnNewDocument((l) => { try { localStorage.setItem('azu-lang', l); } catch { } }, lang);
    const cdp = await p.target().createCDPSession();
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    const seen = [];
    for (let i = 0; i < 26; i++) {
      await new Promise((r) => setTimeout(r, 90));
      const st = await p.evaluate(() => {
        const s = document.getElementById('azu-splash');
        const cs = s ? getComputedStyle(s) : null;
        return [s ? (s.className || 'shown') : 'gone', cs ? getComputedStyle(s, '::before').animationName : '-', cs ? cs.backgroundImage.slice(0, 26) : '-'].join('|');
      });
      if (!seen.length || seen[seen.length - 1] !== st) seen.push(st);
    }
    console.log(tag, lang, '=>', seen.join('  >>  '));
    await ctx.close();
  }
}
await b.close();
