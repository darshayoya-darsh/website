import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
p.on('requestfailed', (r) => errs.push('FAILED ' + r.url().slice(0, 90) + ' ' + (r.failure()?.errorText || '')));
for (const route of ['', '#/about', '#/faq', '#/contact', '#/scholarships']) {
  await p.goto('https://darshayoya-darsh.github.io/website/' + route, { waitUntil: 'networkidle2', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 1200));
  const st = await p.evaluate(() => ({ t: document.title.slice(0, 40), root: (document.getElementById('root') || {}).childElementCount || 0, len: document.body.innerText.length }));
  console.log(route || '/', JSON.stringify(st));
}
console.log('console errors:', JSON.stringify(errs.slice(0, 8)));
await b.close();
