import puppeteer from 'puppeteer-core';
const URL_ = 'https://darshayoya-darsh.github.io/website/test/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
// 1) online visit so the SW installs and caches the shell
const p1 = await b.newPage();
await p1.setViewport({ width: 420, height: 780, deviceScaleFactor: 2 });
await p1.goto(URL_, { waitUntil: 'networkidle2', timeout: 60000 });
await p1.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
await p1.close();
// 2) fresh page, offline from the first request
const p2 = await b.newPage();
await p2.setViewport({ width: 420, height: 780, deviceScaleFactor: 2 });
await p2.setOfflineMode(true);
let err = null;
await p2.goto(URL_ + '#/about', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => { err = String(e).slice(0, 120); });
await new Promise((r) => setTimeout(r, 3000));
const st = await p2.evaluate(() => ({ onLine: navigator.onLine, root: (document.getElementById('root') || {}).childElementCount || 0, title: document.title, txt: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 180) }));
console.log(JSON.stringify({ err, ...st }, null, 1));
await p2.screenshot({ path: '/downloads/pwa-offline.png' });
await b.close();
