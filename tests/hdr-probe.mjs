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
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto(BASE + '#/signin', { waitUntil: 'load' });
await p.evaluate((EMAIL, PASSWORD) => {
  const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const ins = [...document.querySelectorAll('input')];
  const em = ins.find((i) => i.type === 'text' && i.placeholder !== 'Ask the assistant...');
  const pw = ins.find((i) => i.type === 'password');
  if (em) setV(em, EMAIL);
  if (pw) setV(pw, PASSWORD);
}, EMAIL, PASSWORD);
await new Promise((r) => setTimeout(r, 400));
const btns = await p.$$('button'); let target = null;
for (const btn of btns) { const t = await p.evaluate((e) => e.textContent.trim(), btn); if (/^(Sign in|تسجيل الدخول)$/.test(t)) target = btn; }
if (target) await target.click();
await new Promise((r) => setTimeout(r, 9000));
await p.evaluate(() => { location.hash = '#/tools/lab'; });
await new Promise((r) => setTimeout(r, 3000));
const out = await p.evaluate(() => {
  const AR = /[\u0600-\u06FF]/;
  const res = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length > 2) continue;
    const t = (el.textContent || '').trim();
    if (t && t.length < 20 && AR.test(t)) res.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 40), txt: t });
  }
  return { signed: /Sign out|تسجيل الخروج/.test(document.body.innerText), lang: document.documentElement.lang, found: res.slice(0, 15) };
});
console.log(JSON.stringify(out, null, 1));
await p.screenshot({ path: '/downloads/hdr-mobile-en.png' });
await b.close();
