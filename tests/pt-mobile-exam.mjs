import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const store = JSON.parse(fs.readFileSync('/downloads/study.full-auth.json', 'utf8'));
const BASE = 'https://darshayoya-darsh.github.io/website/test/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const out = {};

for (const [tag, w, h] of [['mobile', 390, 844], ['desktop', 1280, 900]]) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: h });
  await p.evaluateOnNewDocument((st) => {
    localStorage.setItem('azu-lang', 'ar');
    localStorage.setItem('azu_test_auth_v1', JSON.stringify(st));
    localStorage.setItem('azu_test_has_account', '1');
  }, store);
  await p.goto(BASE + '#/tools/periodic', { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 7000));
  const before = await p.evaluate(() => ({
    cards: document.querySelectorAll('.azu-pt-card').length,
    grid: !!document.querySelector('.azu-pt-grid'),
    examBtn: !!document.querySelector('.azu-pt-exam'),
    firstCardName: document.querySelector('.azu-pt-card-name')?.textContent || null,
    hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  }));
  // turn exam mode on
  await p.evaluate(() => { const el = document.querySelector('.azu-pt-exam'); if (el) el.click(); });
  await new Promise((r) => setTimeout(r, 900));
  const exam = await p.evaluate(() => ({
    examOn: document.querySelector('.azu-pt-exam')?.getAttribute('aria-pressed'),
    note: !!document.querySelector('.azu-pt-exam-note'),
    firstCardName: document.querySelector('.azu-pt-card-name')?.textContent || null,
    firstCellHasName: !!document.querySelector('.azu-pt-n'),
    detailH3: document.querySelector('.azu-pt-detail h3')?.textContent?.trim() || null,
    reveal: !!document.querySelector('.azu-pt-reveal'),
  }));
  // pick an element then reveal
  await p.evaluate(() => { const el = document.querySelector('.azu-pt-card') || document.querySelector('.azu-pt-cell'); if (el) el.click(); });
  await new Promise((r) => setTimeout(r, 700));
  const picked = await p.evaluate(() => ({ detailH3: document.querySelector('.azu-pt-detail h3')?.textContent?.trim() || null }));
  await p.evaluate(() => { const el = document.querySelector('.azu-pt-reveal'); if (el) el.click(); });
  await new Promise((r) => setTimeout(r, 700));
  const afterReveal = await p.evaluate(() => ({ detailH3: document.querySelector('.azu-pt-detail h3')?.textContent?.trim() || null }));
  out[tag] = { before, exam, picked, afterReveal };
  await p.screenshot({ path: `/downloads/pt-${tag}.png`, fullPage: false });
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();
