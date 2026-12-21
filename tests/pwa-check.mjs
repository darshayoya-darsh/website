import puppeteer from 'puppeteer-core';

const URL_ = process.argv[2] || 'https://darshayoya-darsh.github.io/website/test/';
const OUT = process.argv[3] || '/downloads/pwa-offline.png';
const browser = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };

await page.goto(URL_, { waitUntil: 'networkidle2', timeout: 60000 });

// 1) manifest + icons
const mf = await page.evaluate(async () => {
  const l = document.querySelector('link[rel=manifest]');
  if (!l) return { err: 'no link' };
  const r = await fetch(l.href); const j = await r.json();
  const icons = await Promise.all((j.icons || []).map(async (i) => {
    const ir = await fetch(new URL(i.src, l.href).href);
    return { src: i.src, sizes: i.sizes, purpose: i.purpose || 'any', status: ir.status };
  }));
  return { name: j.name, short_name: j.short_name, display: j.display, start: j.start_url, scope: j.scope, icons, theme: j.theme_color };
});
ok(mf && !mf.err, 'manifest linked and readable');
ok(mf.display === 'standalone', 'display is standalone');
ok((mf.icons || []).every((i) => i.status === 200), 'all manifest icons load: ' + (mf.icons || []).map((i) => i.sizes + '/' + i.purpose).join(', '));
ok((mf.icons || []).some((i) => i.purpose === 'maskable'), 'maskable icon present');

// 2) service worker
const sw = await page.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  const r = regs[0];
  const url = r ? (r.active || r.waiting || r.installing)?.scriptURL : null;
  const swTxt = url ? await (await fetch(url)).text() : '';
  return { n: regs.length, url, scope: r?.scope, version: (swTxt.match(/const VERSION = '([^']+)'/) || [])[1], hasPush: /addEventListener\('push'/.test(swTxt) };
});
ok(sw.n > 0, 'service worker registered');
ok(!!sw.version && sw.version !== '__AZU_BUILD__', 'cache version stamped: ' + sw.version);
ok(sw.hasPush, 'push handler present in sw');
const cached = await page.evaluate(async () => {
  const keys = await caches.keys();
  const c = await caches.open(keys.find((k) => k.startsWith('azu-shell')) || keys[0]);
  const has = await c.match(new URL('index.html', document.baseURI).href);
  return { keys, shell: !!has };
});
ok(cached.shell, 'app shell cached: ' + cached.keys.join(', '));

// 3) install prompt reacts to beforeinstallprompt
const prompt = await page.evaluate(async () => {
  const e = new Event('beforeinstallprompt');
  e.prompt = async () => {};
  window.dispatchEvent(e);
  await new Promise((r) => setTimeout(r, 300));
  const host = document.getElementById('azu-install-host');
  return { host: !!host, text: host ? host.innerText.slice(0, 80) : '' };
});
ok(prompt.host && /ثبّت|Install/.test(prompt.text), 'install card shows on beforeinstallprompt: ' + prompt.text.replace(/\n/g, ' | '));

// 4) offline
await page.setOfflineMode(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await new Promise((r) => setTimeout(r, 2500));
const off = await page.evaluate(() => ({ onLine: navigator.onLine, root: (document.getElementById('root') || {}).childElementCount || 0, title: document.title, txt: document.body.innerText.slice(0, 120) }));
ok(off.root > 0, 'offline: app shell rendered (root children ' + off.root + ')');
ok(/AZU/.test(off.title), 'offline: document title intact: ' + off.title.slice(0, 40));
await page.screenshot({ path: OUT, fullPage: false });
console.log('offline text:', JSON.stringify(off.txt.replace(/\n/g, ' | ')));
await browser.close();
console.log(fails.length ? 'RESULT: FAIL ' + fails.length + ' -> ' + fails.join(' ; ') : 'RESULT: PASS');
process.exit(fails.length ? 1 : 0);
