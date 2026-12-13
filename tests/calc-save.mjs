import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const store = JSON.parse(fs.readFileSync('/downloads/study.full-auth.json','utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1280, height: 950 });
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/calculator', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
const out = {};
out.before = await p.evaluate(() => ({ savedItems: document.querySelectorAll('.azu-calc-save .azu-ticks li').length, hasSaveBtn: !!document.querySelector('.azu-calc-save .azu-btn-primary') }));
// stub window.print so the dialog never blocks the headless run
await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
await p.evaluate(() => { document.querySelector('.azu-calc-save .azu-btn-primary')?.click(); });
await new Promise(r=>setTimeout(r,2500));
out.afterSave = await p.evaluate(() => ({
  msg: document.querySelector('.azu-calc-save [role=status]')?.textContent?.trim() || null,
  savedItems: document.querySelectorAll('.azu-calc-save .azu-ticks li').length,
  first: document.querySelector('.azu-calc-save .azu-ticks li bdi')?.textContent?.trim() || null,
}));
await p.evaluate(() => { const btns=[...document.querySelectorAll('.azu-calc-save .azu-btn-outline')]; btns[0]?.click(); });
await new Promise(r=>setTimeout(r,1200));
out.export = await p.evaluate(() => ({ printed: window.__printed, sheet: !!document.querySelector('.azu-print-sheet'), sheetHtmlLen: (document.querySelector('.azu-print-sheet')?.innerHTML || '').length }));
await p.reload({ waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
out.afterReload = await p.evaluate(() => ({ savedItems: document.querySelectorAll('.azu-calc-save .azu-ticks li').length, first: document.querySelector('.azu-calc-save .azu-ticks li bdi')?.textContent?.trim() || null }));
await p.evaluate(() => { document.querySelector('.azu-calc-save .azu-ticks li button')?.click(); });
await new Promise(r=>setTimeout(r,2000));
out.afterDelete = await p.evaluate(() => ({ savedItems: document.querySelectorAll('.azu-calc-save .azu-ticks li').length }));
await p.screenshot({ path: '/downloads/calc-save.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
