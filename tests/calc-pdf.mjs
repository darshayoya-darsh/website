import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const store = JSON.parse(fs.readFileSync('/downloads/study.full-auth.json','utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const res = {};
for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
  await p.setViewport({ width: 1100, height: 900 });
  await p.evaluateOnNewDocument((st, l)=>{ localStorage.setItem('azu-lang', l); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store, lang);
  await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/calculator', { waitUntil: 'load' });
  await new Promise(r=>setTimeout(r,8000));
  // give the three default courses real names in the page language
  await p.evaluate((l) => {
    const names = l === 'ar' ? ['فيزياء عامة', 'كيمياء عضوية', 'رياضة'] : ['General physics', 'Organic chemistry', 'Mathematics'];
    const inputs = [...document.querySelectorAll('.azu-calc-row input.azu-input:not(.azu-input-num)')];
    inputs.forEach((inp, i) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(inp, names[i] || ''); inp.dispatchEvent(new Event('input', { bubbles: true })); });
  }, lang);
  await new Promise(r=>setTimeout(r,600));
  await p.evaluate(() => { window.print = () => {}; });
  await p.evaluate(() => { const btns=[...document.querySelectorAll('.azu-calc-save .azu-btn-outline')]; btns[0]?.click(); });
  await new Promise(r=>setTimeout(r,900));
  await p.emulateMediaType('print');
  await p.pdf({ path: `/downloads/calc-${lang}.pdf`, format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' } });
  await p.emulateMediaType('screen');
  await p.screenshot({ path: `/downloads/calc-sheet-${lang}.png` });
  res[lang] = await p.evaluate(() => ({ sheet: !!document.querySelector('.azu-print-sheet'), text: (document.querySelector('.azu-print-sheet')?.textContent || '').slice(0, 160) }));
  await ctx.close();
}
console.log(JSON.stringify(res, null, 1));
await b.close();
