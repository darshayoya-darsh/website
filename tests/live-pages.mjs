import puppeteer from 'puppeteer-core';
const B = 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 100)); });
await p.goto(B + '#/signin', { waitUntil: 'networkidle2', timeout: 45000 });
await p.evaluate(() => {
  const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  setV(document.querySelector('input[type=email]'), 'azu.pwacheck.1211@proton.me');
  setV(document.querySelector('input[type=password]'), 'PwaCheck!2026');
});
await new Promise((r) => setTimeout(r, 400));
const btns = await p.$$('button');
let target = null;
for (const btn of btns) { const t = await p.evaluate((e) => e.textContent.trim(), btn); if (t === 'Sign in' || t === 'تسجيل الدخول') target = btn; }
if (target) await target.click();
await new Promise((r) => setTimeout(r, 6000));
console.log('after login:', await p.evaluate(() => location.hash + ' | ' + document.body.innerText.slice(0, 80).replace(/\n/g, ' ')));
for (const route of ['#/news', '#/opportunities', '#/scholarships', '#/experiences', '#/academic']) {
  await p.goto(B + route, { waitUntil: 'networkidle2', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 2000));
  const st = await p.evaluate(() => ({ len: document.body.innerText.length, bad: /مش قادرين|Something went wrong|حدث خطأ/.test(document.body.innerText), head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 90) }));
  console.log(route, JSON.stringify(st));
}
console.log('console errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
