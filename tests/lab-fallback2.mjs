import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
async function run(mode) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
  await p.setViewport({ width: 1150, height: 950 });
  await p.setRequestInterception(true);
  const pending = [];
  p.on('request', (r) => {
    const u = r.url();
    if (/phet\.colorado\.edu|walter-fendt\.de|phydemo\.app/.test(u)) {
      if (mode === 'hang') { pending.push(r); return; }   // never answer: the frame never loads
      r.abort(); return;                                   // refused embedding
    }
    r.continue();
  });
  await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
  await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/lab', { waitUntil: 'load' });
  await new Promise(r=>setTimeout(r,8000));
  const clicked = await p.evaluate(() => { const b=[...document.querySelectorAll('.azu-lab-chip')].find(x=>/شغّل|run/i.test(x.textContent)); if(!b) return false; b.click(); return true; });
  await new Promise(r=>setTimeout(r,1500));
  const early = await p.evaluate(() => ({ hint: !!document.querySelector('.azu-lab-hint'), hintLink: document.querySelector('.azu-lab-hint a')?.getAttribute('href') || null, panel: !!document.querySelector('.azu-lab-fallback') }));
  await new Promise(r=>setTimeout(r,mode === 'hang' ? 13000 : 2000));
  const after = await p.evaluate(() => {
    const f = document.querySelector('.azu-lab-fallback');
    return { panel: !!f, heading: f?.querySelector('p strong')?.textContent?.trim() || null, link: f?.querySelector('a')?.getAttribute('href') || null, retryBtn: f ? [...f.querySelectorAll('button')].map(b=>b.textContent.trim()) : [] };
  });
  await p.screenshot({ path: `/downloads/lab-${mode}.png` });
  pending.forEach(r => { try { r.abort(); } catch {} });
  await ctx.close();
  return { mode, clicked, early, after };
}
console.log(JSON.stringify([await run('blocked'), await run('hang')], null, 1));
await b.close();
