import puppeteer from 'puppeteer-core';
const BASE = 'https://darshayoya-darsh.github.io/website/test/';
const routes = ['tools/planner', 'tools/periodic', 'tools/models', 'tools/software', 'tools/roadmap', 'tools/portfolio', 'tools/journey', 'tools/recommendations', 'research/academy', 'research/resources', 'research/tools', 'research/journals', 'account', 'notifications', 'signin'];
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto(BASE, { waitUntil: 'load' });
await p.evaluate(() => localStorage.setItem('azu-lang', 'en'));
await p.reload({ waitUntil: 'load' });
const scan = async (label) => {
  const found = await p.evaluate(() => {
    const AR = /[\u0600-\u06FF]/; const out = [];
    for (const el of document.querySelectorAll('button, a, h1, h2, h3, label, th, summary, [aria-label], [title], input[placeholder], .azu-admin-tab')) {
      if (el.closest('footer')) continue;
      const txt = (el.getAttribute('aria-label') || '') + '|' + (el.getAttribute('title') || '') + '|' + (el.getAttribute('placeholder') || '') + '|' + (el.childElementCount === 0 ? el.textContent : '');
      if (AR.test(txt) && !/العربية/.test(txt)) out.push(el.tagName + ':' + txt.replace(/\s+/g, ' ').slice(0, 70));
    }
    return [...new Set(out)].slice(0, 10);
  });
  if (found.length) console.log('== ' + label + '\n  ' + found.join('\n  '));
};
for (const r of routes) {
  await p.goto(BASE + '#/' + r, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await new Promise((x) => setTimeout(x, 1200));
  await scan('/' + r);
}
// الموبايل + قائمة الهامبرجر
await p.setViewport({ width: 390, height: 844, isMobile: true });
await p.goto(BASE + '#/', { waitUntil: 'networkidle2' });
await new Promise((x) => setTimeout(x, 1200));
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /menu|burger/i.test(x.className) || x.getAttribute('aria-label') === 'Menu'); b && b.click(); });
await new Promise((x) => setTimeout(x, 900));
await scan('mobile menu');
await b.close();
