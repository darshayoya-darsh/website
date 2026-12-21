import puppeteer from 'puppeteer-core';
const B = 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
const bad = [];
p.on('response', async (r) => { const s = r.status(); if (s >= 400) { let body = ''; try { body = (await r.text()).slice(0, 160); } catch {} bad.push({ s, url: r.url().replace(/^https:\/\/([a-z0-9.-]+)/, '$1').slice(0, 150), body }); } });
await p.goto(B + '#/signin', { waitUntil: 'networkidle2', timeout: 45000 });
await p.evaluate(() => {
  const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  setV(document.querySelector('input[type=email]'), 'azu.pwacheck.1211@proton.me');
  setV(document.querySelector('input[type=password]'), 'PwaCheck!2026');
});
await new Promise((r) => setTimeout(r, 400));
const btns = await p.$$('button'); let target = null;
for (const btn of btns) { const t = await p.evaluate((e) => e.textContent.trim(), btn); if (t === 'Sign in' || t === 'تسجيل الدخول') target = btn; }
if (target) await target.click();
await new Promise((r) => setTimeout(r, 7000));
console.log('bad responses:', JSON.stringify(bad, null, 1));
await b.close();
