import puppeteer from 'puppeteer-core';
const BASE = 'https://darshayoya-darsh.github.io/website/test/';
const routes = ['', 'academic', 'tools', 'tools/lab', 'tools/calculator', 'tools/schedule', 'tools/dictionary', 'research', 'scholarships', 'experiences', 'opportunities', 'news', 'community', 'about', 'faq', 'contact', 'suggestions'];
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto(BASE, { waitUntil: 'load' });
await p.evaluate(() => localStorage.setItem('azu-lang', 'en'));
await p.reload({ waitUntil: 'load' });
for (const r of routes) {
  await p.goto(BASE + '#/' + r, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await new Promise((x) => setTimeout(x, 1500));
  const found = await p.evaluate(() => {
    const AR = /[\u0600-\u06FF]/;
    const out = [];
    const sel = 'button, a, h1, h2, h3, label, th, summary, [aria-label], [title], input[placeholder]';
    for (const el of document.querySelectorAll(sel)) {
      if (el.closest('footer')) continue;
      const txt = (el.getAttribute('aria-label') || '') + '|' + (el.getAttribute('title') || '') + '|' + (el.getAttribute('placeholder') || '') + '|' + (el.childElementCount === 0 ? el.textContent : '');
      if (AR.test(txt)) out.push(el.tagName + ':' + txt.replace(/\s+/g, ' ').slice(0, 70));
    }
    return [...new Set(out)].slice(0, 12);
  });
  if (found.length) console.log('== /' + r + '\n  ' + found.join('\n  '));
}
await b.close();
