import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1150, height: 950 });
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/faq', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,9000));
const out = await p.evaluate(() => {
  const body = document.body.innerText;
  return { hasTestEdit: body.includes('تعديل اختباري'), firstQ: document.querySelector('.azu-faq-list button, .azu-faq-q')?.textContent?.trim().slice(0,80) || null, count: document.querySelectorAll('.azu-faq-list > *').length };
});
await p.screenshot({ path: '/downloads/faq-db.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
