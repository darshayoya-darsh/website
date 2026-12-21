import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const store = JSON.parse(fs.readFileSync('/downloads/stats-auth.json', 'utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [tag, vp] of [['mob', { width: 390, height: 844, deviceScaleFactor: 2 }], ['desk', { width: 1440, height: 900, deviceScaleFactor: 1 }]]) {
  for (const lang of ['ar', 'en']) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport(vp);
    await p.evaluateOnNewDocument((l, st) => {
      try { localStorage.setItem('azu-lang', l); } catch { }
      try { localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account', '1'); } catch { }
    }, lang, store);
    await p.goto(BASE + '#/', { waitUntil: 'load' });
    await new Promise((r) => setTimeout(r, 6000));
    await p.evaluate(() => { const el = document.querySelector('.azu-stats'); if (el) el.scrollIntoView({ block: 'center' }); });
    await new Promise((r) => setTimeout(r, 3000));
    const st = await p.evaluate(() => {
      const wrap = document.querySelector('.azu-stats');
      const items = [...document.querySelectorAll('.azu-stat')].map((e) => ({ v: (e.querySelector('.azu-stat-value') || {}).textContent, l: (e.querySelector('.azu-stat-label') || {}).textContent }));
      const cs = wrap ? getComputedStyle(wrap) : null;
      return { count: items.length, items, cols: cs ? cs.gridTemplateColumns : null, err: [...document.querySelectorAll('[role=alert]')].map(e => e.textContent.trim()).slice(0, 2) };
    });
    console.log(tag, lang, JSON.stringify(st));
    if (st.count) {
      const el = await p.$('.azu-stats');
      await el.screenshot({ path: `/downloads/stats-${tag}-${lang}.png` });
    }
    await ctx.close();
  }
}
await b.close();
