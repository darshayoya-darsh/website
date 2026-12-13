import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const store = JSON.parse(fs.readFileSync('/downloads/study.full-auth.json','utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/dictionary', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,9000));
const res = {};
async function search(term) {
  await p.evaluate(() => { const i = document.querySelector('input.azu-input'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); });
  await new Promise(r=>setTimeout(r,350));
  await p.type('input.azu-input', term, { delay: 10 });
  await new Promise(r=>setTimeout(r,800));
  return await p.evaluate(() => ({
    count: document.querySelectorAll('.azu-dict-card').length,
    first: document.querySelector('.azu-dict-card .azu-dict-en')?.textContent?.trim() || null,
    ar: document.querySelector('.azu-dict-card .azu-dict-ar')?.textContent?.trim() || null,
  }));
}
res.typo_en = await search('entrpy');
res.ar_typo = await search('كمياء');
res.ar_harakat = await search('كِيمْيَاء');
res.ar_ta = await search('طاقه');
res.en_pair = await search('osmosis');
// click the Arabic name of the first card and see the search box follow it
const linked = await p.evaluate(() => {
  const btn = document.querySelector('.azu-dict-card .azu-dict-ar .azu-dict-linkterm');
  if (!btn) return { clicked: false };
  const label = btn.textContent.trim();
  btn.click();
  return { clicked: true, label };
});
await new Promise(r=>setTimeout(r,900));
res.after_link_click = await p.evaluate(() => ({
  box: document.querySelector('input.azu-input')?.value || null,
  count: document.querySelectorAll('.azu-dict-card').length,
  first: document.querySelector('.azu-dict-card .azu-dict-en')?.textContent?.trim() || null,
}));
res.linked = linked;
await p.screenshot({ path: '/downloads/dict-fuzzy.png' });
console.log(JSON.stringify(res, null, 1));
await b.close();
