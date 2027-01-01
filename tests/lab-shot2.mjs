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
await new Promise((r) => setTimeout(r, 400));
const btns = await p.$$('button'); let target = null;
for (const btn of btns) { const t = await p.evaluate((e) => e.textContent.trim(), btn); if (t === 'Sign in' || t === 'تسجيل الدخول') target = btn; }
if (target) await target.click();
await new Promise((r) => setTimeout(r, 9000));
for (const lang of ['ar', 'en']) {
  await p.evaluate((l) => { const t = l === 'ar' ? 'ع' : 'EN'; const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === t); b && b.click(); }, lang);
  await new Promise((r) => setTimeout(r, 800));
  await p.evaluate(() => { location.hash = '#/tools/lab'; });
  await new Promise((r) => setTimeout(r, 3000));
  const st = await p.evaluate(() => {
    const txt = document.body.innerText;
    return { mech: /Step viewer|عارض الخطوات|السابق|Previous/.test(txt), len: txt.length, head: txt.replace(/\n+/g, ' | ').slice(0, 260) };
  });
  console.log(lang, JSON.stringify(st));
  await p.screenshot({ path: `/downloads/lab-${lang}.png` });
}
await b.close();
