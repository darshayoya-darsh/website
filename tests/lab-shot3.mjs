import puppeteer from 'puppeteer-core';

/* بيانات حساب الاختبار من متغيرات البيئة — ممنوع أي كلمة سر أو إيميل حساب مكتوب في المستودع.
   شوف .env.example: AZU_TEST_EMAIL / AZU_TEST_PASSWORD */
const EMAIL = process.env.AZU_TEST_EMAIL;
const PASSWORD = process.env.AZU_TEST_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error('missing AZU_TEST_EMAIL / AZU_TEST_PASSWORD (see .env.example)');
  process.exit(2);
}
const BASE = 'https://darshayoya-darsh.github.io/website/test/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
await p.goto(BASE + '#/signin', { waitUntil: 'load' });
await p.evaluate((EMAIL, PASSWORD) => {
  const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  setV(document.querySelector('input[type=email]'), EMAIL);
  setV(document.querySelector('input[type=password]'), PASSWORD);
}, EMAIL, PASSWORD);
await new Promise((r) => setTimeout(r, 500));
const btns = await p.$$('button'); let target = null;
for (const btn of btns) { const t = await p.evaluate((e) => e.textContent.trim(), btn); if (t === 'Sign in' || t === 'تسجيل الدخول') target = btn; }
if (target) await target.click();
await new Promise((r) => setTimeout(r, 9000));
const signed = await p.evaluate(() => !/Welcome to AZU Science|أهلًا بك/.test(document.body.innerText) || /Sign out|تسجيل الخروج/.test(document.body.innerText));
console.log('signed in:', signed);
await p.evaluate(() => { location.hash = '#/tools/lab'; });
await new Promise((r) => setTimeout(r, 3500));
let st = await p.evaluate(() => ({ url: location.hash, mech: /عارض الخطوات|Step viewer/.test(document.body.innerText), len: document.body.innerText.length, head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200) }));
console.log('ar:', JSON.stringify(st));
await p.screenshot({ path: '/downloads/lab-ar.png' });
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'EN'); b && b.click(); });
await new Promise((r) => setTimeout(r, 1500));
st = await p.evaluate(() => ({ mech: /عارض الخطوات|Step viewer/.test(document.body.innerText), len: document.body.innerText.length, head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200) }));
console.log('en:', JSON.stringify(st));
await p.screenshot({ path: '/downloads/lab-en.png' });
await b.close();
