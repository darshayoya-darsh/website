import puppeteer from 'puppeteer-core';
const BASE = 'https://darshayoya-darsh.github.io/website/test/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate((l) => localStorage.setItem('azu-lang', l), lang);
  await p.goto(BASE + '#/tools/lab', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));
  const st = await p.evaluate(() => {
    const txt = document.body.innerText;
    const hasMech = /Step viewer|عارض الخطوات|Previous|السابق/.test(txt);
    return { hasMech, len: txt.length, first: txt.replace(/\n+/g, ' | ').slice(0, 220) };
  });
  console.log(lang, JSON.stringify(st));
  await p.screenshot({ path: `/downloads/lab-${lang}.png`, fullPage: false });
  await p.close();
}
await b.close();
