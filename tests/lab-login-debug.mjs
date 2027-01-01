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
p.on('response', async (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url().slice(0, 90), (await r.text().catch(() => '')).slice(0, 120)); });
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
await new Promise((r) => setTimeout(r, 7000));
console.log('after:', await p.evaluate(() => ({ hash: location.hash, msg: document.body.innerText.match(/[A-Z][a-z].{0,80}|[\u0600-\u06FF].{0,60}/g)?.slice(0, 4) })));
await b.close();
