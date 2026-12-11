import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/index.html';
const tag = process.argv[2] === 'desk' ? 'desk' : 'mob';
const cfg = tag === 'desk' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ ...cfg, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((l) => { try { localStorage.setItem('azu-lang', l); } catch { } }, lang);
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
  const seen = new Set();
  for (let i = 0; i < 26; i++) {
    await new Promise((r) => setTimeout(r, 90));
    const st = await p.evaluate(() => {
      const nodes = document.querySelectorAll('#azu-splash, .azu-splash-inner');
      const s = document.getElementById('azu-splash');
      const cs = s ? getComputedStyle(s) : null;
      return {
        nodes: nodes.length,
        splash: s ? (s.className || 'shown') : 'gone',
        op: cs ? Number(cs.opacity).toFixed(2) : null,
        bg: cs ? cs.backgroundImage.slice(0, 40) : null,
        ring: s ? getComputedStyle(s, '::before').animationName : null,
        root: (document.getElementById('root') || {}).childElementCount,
      };
    });
    seen.add(st.splash + '|' + st.ring + '|' + st.nodes);
    await p.screenshot({ path: `/downloads/seq-${tag}-${lang}-${String(i).padStart(2, '0')}.png` });
    if (i % 5 === 0 || st.splash === 'gone') console.log(tag, lang, i, JSON.stringify(st));
  }
  console.log(tag, lang, 'distinct states:', [...seen].join(' ; '));
  await ctx.close();
}
await b.close();
