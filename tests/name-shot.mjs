import puppeteer from 'puppeteer-core';
const which = process.argv[2] || 'live';
const BASE = which === 'trial' ? 'https://darshayoya-darsh.github.io/website/test/' : 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  const p = await b.newPage();
  await p.setViewport({ width: 420, height: 800, deviceScaleFactor: 2 });
  await p.goto(BASE + '#/signin', { waitUntil: 'networkidle2', timeout: 45000 });
  await p.evaluate((l) => { const btns = [...document.querySelectorAll('button')]; const t = l === 'ar' ? 'ع' : 'EN'; const el = btns.find((x) => x.textContent.trim() === t); el && el.click(); }, lang);
  await new Promise((r) => setTimeout(r, 900));
  await p.evaluate((l) => { const btns = [...document.querySelectorAll('button')]; const t = l === 'ar' ? 'حساب جديد' : 'New account'; const el = btns.find((x) => x.textContent.trim() === t); el && el.click(); }, lang);
  await new Promise((r) => setTimeout(r, 1500));
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => ['مش دلوقتي', 'Not now'].includes(x.textContent.trim())); b && b.click(); });
  await new Promise((r) => setTimeout(r, 500));
  const ph = await p.evaluate(() => { const i = [...document.querySelectorAll('input')].find((x) => (x.getAttribute('placeholder') || '').length > 3); return i ? i.placeholder : 'none'; });
  console.log(which, lang, 'placeholder:', ph);
  await p.screenshot({ path: `/downloads/name-${which}-${lang}.png` });
  await p.close();
}
await b.close();
