import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1200, height: 950 });
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
await p.evaluate(() => document.querySelector('.azu-stats')?.scrollIntoView({ block: 'center' }));
await new Promise(r=>setTimeout(r,3500));
const home = await p.evaluate(() => [...document.querySelectorAll('.azu-stat')].map(s => ({
  value: s.querySelector('.azu-stat-value')?.textContent?.trim(),
  label: s.querySelector('.azu-stat-label')?.textContent?.trim(),
})));
await p.screenshot({ path: '/downloads/db-home-stats.png' });
// opportunities: open the Jobs tab where the test rows live
await p.goto('https://darshayoya-darsh.github.io/website/test/#/opportunities', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,9000));
const tabs = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(e=>e.textContent.trim()));
await p.evaluate(() => { const el=[...document.querySelectorAll('[role=tab]')][1]; if (el) el.click(); });
await new Promise(r=>setTimeout(r,2500));
const opp = await p.evaluate(() => {
  const cards = [...document.querySelectorAll('.azu-opp-card')];
  return {
    cards: cards.length,
    rows: cards.map(c => ({
      title: c.querySelector('.azu-opp-title')?.textContent?.trim(),
      meta: [...c.querySelectorAll('.azu-opp-meta dd')].map(d=>d.textContent.trim()).slice(0,3),
    })),
  };
});
await p.screenshot({ path: '/downloads/db-opp.png' });
console.log(JSON.stringify({ home, tabs, opp }, null, 1));
await b.close();
