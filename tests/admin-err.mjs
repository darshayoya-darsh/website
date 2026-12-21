import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const SIM = process.env.SIM !== '0';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
const logs = [];
p.on('console', (m) => logs.push(m.type() + ': ' + m.text().slice(0, 160)));
p.on('pageerror', (e) => logs.push('pageerror: ' + String(e).slice(0, 160)));
if (SIM) {
  /* بنقلّد الحي: القاعدة مفيهاش عمود can_publish، فأول طلب بياخده بيرجع 400 بنفس نص بوستجرس */
  await p.setRequestInterception(true);
  let hit = false;
  p.on('request', (r) => {
    if (!hit && /admin_grants\?select=.*can_publish/.test(r.url())) {
      hit = true;
      return r.respond({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '42703', message: 'column admin_grants.can_publish does not exist' }) });
    }
    r.continue();
  });
}
await p.goto(BASE + '#/signin', { waitUntil: 'load' });
await p.evaluate(() => {
  const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  setV(document.querySelector('input[type=email]'), 'lab.shots@azu.test');
  setV(document.querySelector('input[type=password]'), 'LabShots!2026');
});
await new Promise((r) => setTimeout(r, 400));
for (const btn of await p.$$('button')) {
  const t = await p.evaluate((e) => e.textContent.trim(), btn);
  if (t === 'Sign in' || t === 'تسجيل الدخول') { await btn.click(); break; }
}
await new Promise((r) => setTimeout(r, 9000));
const after = await p.evaluate(() => ({ hash: location.hash, signed: /تسجيل الخروج|Sign out/.test(document.body.innerText), head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 220) }));
console.log('after sign-in:', JSON.stringify(after));
await p.evaluate(() => { location.hash = '#/admin'; });
await new Promise((r) => setTimeout(r, 6000));
const st = await p.evaluate(() => ({
  hash: location.hash,
  errBars: [...document.querySelectorAll('.azu-admin-err')].map((e) => e.textContent.trim()),
  okBars: [...document.querySelectorAll('.azu-admin-ok')].map((e) => e.textContent.trim()),
  tabs: [...document.querySelectorAll('.azu-admin-nav a, .azu-admin-nav button, nav a')].map((e) => e.textContent.trim()).slice(0, 24),
  head: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 400),
}));
console.log('admin:', JSON.stringify(st, null, 1));
console.log('console:', logs.slice(-8).join(' || '));
await p.screenshot({ path: '/downloads/admin-trial.png' });
await b.close();
