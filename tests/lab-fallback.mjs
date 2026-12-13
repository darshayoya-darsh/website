import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1150, height: 950 });
// block the simulation hosts so the frame never loads, exactly like a site that refuses embedding
await p.setRequestInterception(true);
p.on('request', (r) => {
  const u = r.url();
  if (/phet\.colorado\.edu|walter-fendt\.de|phydemo\.app/.test(u)) r.abort(); else r.continue();
});
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/lab', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
// open the first runnable simulation
const clicked = await p.evaluate(() => { const b=[...document.querySelectorAll('.azu-lab-chip')].find(x=>/run|شغّل|شغل/.test(x.textContent)); if(!b) return false; b.click(); return true; });
const out = { clicked };
await new Promise(r=>setTimeout(r,1500));
out.early = await p.evaluate(() => ({ fallback: !!document.querySelector('.azu-lab-fallback'), frame: !!document.querySelector('.azu-lab-frame iframe') }));
await new Promise(r=>setTimeout(r,13000));
out.afterWait = await p.evaluate(() => {
  const f = document.querySelector('.azu-lab-fallback');
  return {
    fallback: !!f,
    heading: f?.querySelector('p strong')?.textContent?.trim() || null,
    link: f?.querySelector('a')?.getAttribute('href') || null,
    linkText: f?.querySelector('a')?.textContent?.trim() || null,
    retry: !!f && [...f.querySelectorAll('button')].length > 0,
  };
});
await p.screenshot({ path: '/downloads/lab-fallback.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
