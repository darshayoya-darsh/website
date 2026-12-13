import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
await p.setViewport({ width: 1100, height: 950 });
await p.evaluateOnNewDocument((st)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/planner', { waitUntil: 'load' });
await new Promise(r=>setTimeout(r,8000));
const out = {};
out.slider = await p.evaluate(() => { const el = document.getElementById('pl-h'); return el ? { min: el.min, max: el.max, value: el.value } : null; });
out.noteDefault = await p.evaluate(() => [...document.querySelectorAll('.azu-pt-note')].map(n=>n.textContent.trim()).filter(t=>/سقف|ceiling/.test(t)));
// add an exam in 5 days so a plan exists
await p.evaluate(() => {
  const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(el, v); el.dispatchEvent(new Event('input',{bubbles:true})); };
  const d = new Date(Date.now() + 5*86400000).toISOString().slice(0,10);
  const inputs = document.querySelectorAll('.azu-pl-form input');
  set(inputs[0], 'فيزياء');
  set(inputs[1], d);
});
await p.evaluate(() => { document.querySelector('.azu-pl-form button[type=submit]')?.click(); });
await new Promise(r=>setTimeout(r,900));
// push the slider to the maximum
await p.evaluate(() => { const el = document.getElementById('pl-h'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(el, '12'); el.dispatchEvent(new Event('input',{bubbles:true})); });
await new Promise(r=>setTimeout(r,700));
out.afterMax = await p.evaluate(() => {
  const el = document.getElementById('pl-h');
  const dayTotals = [...document.querySelectorAll('.azu-pl-day')].map(d => [...d.querySelectorAll('li span[dir=ltr]')].map(s=>parseFloat(s.textContent.replace(/[^\d.]/g,'')) || 0).reduce((a,b)=>a+b,0));
  return { value: el.value, max: el.max, note: [...document.querySelectorAll('.azu-pt-note')].map(n=>n.textContent.trim()).find(t=>/سقف|ceiling/.test(t)) || null, dayTotals };
});
await p.screenshot({ path: '/downloads/planner-cap.png' });
console.log(JSON.stringify(out, null, 1));
await b.close();
