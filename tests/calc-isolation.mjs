import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const A = await fresh('/downloads/study.full-auth.json');
const B = await fresh('/downloads/study.notrack-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
async function run(store, label) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
  await p.setViewport({ width: 1200, height: 950 });
  await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
  await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/calculator', { waitUntil: 'load' });
  await new Promise(r=>setTimeout(r,8000));
  const signed = await p.evaluate(() => !!document.querySelector('.azu-calc-save .azu-btn-primary'));
  return { ctx, p, signed };
}
const out = {};
const a = await run(A, 'A');
await a.p.evaluate(() => { document.querySelector('.azu-calc-save .azu-btn-primary')?.click(); });
await new Promise(r=>setTimeout(r,2200));
out.A_afterSave = await a.p.evaluate(() => ({ items: document.querySelectorAll('.azu-calc-save .azu-ticks li').length, first: document.querySelector('.azu-calc-save .azu-ticks li bdi')?.textContent?.trim() || null, msg: document.querySelector('.azu-calc-save [role=status]')?.textContent?.trim() || null }));
const bb = await run(B, 'B');
out.B_initial = await bb.p.evaluate(() => ({ items: document.querySelectorAll('.azu-calc-save .azu-ticks li').length }));
await bb.p.evaluate(() => { document.querySelector('.azu-calc-save .azu-btn-primary')?.click(); });
await new Promise(r=>setTimeout(r,2200));
out.B_afterSave = await bb.p.evaluate(() => ({ items: document.querySelectorAll('.azu-calc-save .azu-ticks li').length, first: document.querySelector('.azu-calc-save .azu-ticks li bdi')?.textContent?.trim() || null }));
// B deletes its own row
await bb.p.evaluate(() => { document.querySelector('.azu-calc-save .azu-ticks li button')?.click(); });
await new Promise(r=>setTimeout(r,2000));
out.B_afterDelete = await bb.p.evaluate(() => ({ items: document.querySelectorAll('.azu-calc-save .azu-ticks li').length }));
// A reloads: its row must still be there
await a.p.reload({ waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
out.A_afterBDeleted = await a.p.evaluate(() => ({ items: document.querySelectorAll('.azu-calc-save .azu-ticks li').length, first: document.querySelector('.azu-calc-save .azu-ticks li bdi')?.textContent?.trim() || null }));
out.emails = { A: A.user.email, B: B.user.email };
await a.p.screenshot({ path: '/downloads/calc-iso-A.png' });
await bb.p.screenshot({ path: '/downloads/calc-iso-B.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
