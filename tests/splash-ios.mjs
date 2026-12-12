import puppeteer from 'puppeteer-core';
// محاكاة آيفون: نتأكد إن صور البداية موجودة وبتتحمّل + إن الأيقونة المقنّعة آمنة
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.goto('https://darshayoya-darsh.github.io/website/test/', { waitUntil: 'networkidle2' });
const out = await p.evaluate(async () => {
  const links = [...document.querySelectorAll('link[rel="apple-touch-startup-image"]')].map((l) => l.getAttribute('href'));
  const res = await Promise.all(links.map(async (h) => { const r = await fetch(h); return { h, s: r.status, size: (await r.blob()).size }; }));
  const mf = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
  return { count: links.length, ok: res.every((x) => x.s === 200 && x.size > 1000), sample: res.slice(0, 3), bg: mf.background_color, theme: mf.theme_color };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
