import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  for (const page of ['privacy', 'terms']) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 430, height: 1000, deviceScaleFactor: 2 });
    await p.evaluateOnNewDocument((l) => { try { localStorage.setItem('azu-lang', l); } catch { } }, lang);
    await p.goto(`${BASE}#/${page}`, { waitUntil: 'load' });
    await new Promise((r) => setTimeout(r, 3500));
    const st = await p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent, sections: document.querySelectorAll('.azu-legal-h').length, len: document.body.innerText.length, head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200) }));
    console.log(lang, page, JSON.stringify(st));
    await p.screenshot({ path: `/downloads/legal-${page}-${lang}.png`, fullPage: false });
    await ctx.close();
  }
}
await b.close();
