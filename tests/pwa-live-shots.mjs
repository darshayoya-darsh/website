import puppeteer from 'puppeteer-core';
const URL_ = 'https://darshayoya-darsh.github.io/website/';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = b.defaultBrowserContext();
await ctx.overridePermissions('https://darshayoya-darsh.github.io', ['notifications']);
const p = await b.newPage();
await p.setViewport({ width: 420, height: 800, deviceScaleFactor: 2 });
await p.goto(URL_, { waitUntil: 'networkidle2', timeout: 60000 });
// عربي
await p.evaluate(() => { const btns = [...document.querySelectorAll('button')]; const ar = btns.find((x) => x.textContent.trim() === 'ع'); ar && ar.click(); });
await new Promise((r) => setTimeout(r, 1200));
await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = async () => {}; window.dispatchEvent(e); });
await new Promise((r) => setTimeout(r, 700));
await p.screenshot({ path: '/downloads/pwa-live-install.png' });
// VAPID public key من الكود نفسه
const KEY = 'BE9iHffFKw1mMrfdcua6-9w8optKVpw0W9mN5PP01pi4FOkzHYxhgfQvAVzE-E0j5iWeqmZpeRwkN61fz32WklE';
const sub = await p.evaluate(async (k) => {
  const b64 = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...raw].map((c) => c.charCodeAt(0))); };
  try {
    const reg = await navigator.serviceWorker.ready;
    const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k) });
    const j = s.toJSON();
    return { ok: true, endpointHost: new URL(j.endpoint).host, hasKeys: !!(j.keys && j.keys.p256dh && j.keys.auth) };
  } catch (e) { return { ok: false, err: String(e).slice(0, 120) }; }
}, KEY);
console.log('subscribe:', JSON.stringify(sub));
// أوفلاين: صفحة جديدة
const p2 = await b.newPage();
await p2.setViewport({ width: 420, height: 800, deviceScaleFactor: 2 });
await p2.setOfflineMode(true);
let err = null;
await p2.goto(URL_ + '#/about', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => { err = String(e).slice(0, 100); });
await new Promise((r) => setTimeout(r, 2500));
const st = await p2.evaluate(() => ({ onLine: navigator.onLine, root: (document.getElementById('root') || {}).childElementCount || 0, title: document.title }));
console.log('offline:', JSON.stringify({ err, ...st }));
await p2.screenshot({ path: '/downloads/pwa-live-offline.png' });
await b.close();
