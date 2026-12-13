import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox','--disable-application-cache'] });
async function visit(blockDb, tag) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
  await p.setCacheEnabled(false);
  await p.setViewport({ width: 1150, height: 1200 });
  if (blockDb) {
    await p.setRequestInterception(true);
    p.on('request', (r) => (/\/rest\/v1\/scholarships\?/.test(r.url()) ? r.abort() : r.continue()));
  }
  await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
  await p.goto(`https://darshayoya-darsh.github.io/website/test/?cb=${Date.now()}#/scholarships`, { waitUntil: 'load' });
  await new Promise(r=>setTimeout(r,9000));
  const out = await p.evaluate(() => ({
    note: document.querySelector('.azu-fallback-note')?.textContent?.trim() || null,
    total: document.querySelector('.azu-sch-note:not(.azu-fallback-note)')?.textContent?.trim() || null,
    cards: document.querySelectorAll('[class*="azu-sch-card"], [data-sch], a[href*="/scholarships/"]').length,
  }));
  if (blockDb) await p.screenshot({ path: '/downloads/fallback-sch-dbfail.png' });
  await ctx.close();
  return out;
}
console.log(JSON.stringify({ normal: await visit(false,'n'), dbBlocked: await visit(true,'b') }, null, 1));
await b.close();
