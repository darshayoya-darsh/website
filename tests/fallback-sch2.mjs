import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1150, height: 950 });
// المفتاح: منع كل طلبات مشروع التجريبي، مش جدول المنح بس، عشان العدّاد والكروت ييجوا من نفس المصدر.
await p.setRequestInterception(true);
p.on('request', (r) => (/jmasuuflxbpomzodiyqo\.supabase\.co/.test(r.url()) ? r.abort() : r.continue()));
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/scholarships', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,9000));
const out = await p.evaluate(() => ({
  note: document.querySelector('.azu-fallback-note')?.textContent?.trim() || null,
  total: document.querySelector('.azu-sch-note')?.textContent?.trim() || null,
  links: document.querySelectorAll('a[href*="scholarships/"]').length,
}));
await p.screenshot({ path: '/downloads/fallback-sch-dbfail.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
