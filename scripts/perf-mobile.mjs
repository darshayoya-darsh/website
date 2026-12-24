/* قياس أداء الموقع على الموبايل — نفس الإعدادات كل مرة، عشان الأرقام تتحاكى مع بعضها.
   التشغيل:  node scripts/perf-mobile.mjs [live|test] [ملف-السجل]
   محتاج: google-chrome على /usr/bin/google-chrome و puppeteer-core في مجلد التشغيل.
   الإعدادات المثبتة: 390×844 dpr3 · 1.6Mbps نزول / 750kbps طلوع / 150ms RTT · CPU ×4.
   بيسجّل: أول تحميل (FCP، زمن load، كيلوبايت، عدد الطلبات)، وجاهزية المحتوى،
   وكل تاب: زمن ظهور الهيكل، زمن وصول البيانات، الكيلوبايت، عدد الطلبات، مهام طويلة.
   بيكتب سطر JSON في السجل وبيطبع نفس السطر. */
import fs from 'fs';
const LANE = process.argv[2] === 'test' ? 'test' : 'live';
const LOG = process.argv[3] || '/tmp/perf-log.jsonl';
const BASE = LANE === 'test'
  ? 'https://darshayoya-darsh.github.io/website/test/'
  : 'https://darshayoya-darsh.github.io/website/';
const SESSION = process.env.AZU_SESSION_FILE || '/tmp/perf/sess-live.json';
const TABS = ['/research', '/tools', '/tools/microscope', '/academic', '/scholarships'];
const { default: puppeteer } = await import('puppeteer-core');
const sess = fs.existsSync(SESSION) ? fs.readFileSync(SESSION, 'utf8') : '';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true } });
const p = await b.newPage();
await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
if (sess) await p.evaluateOnNewDocument((k, s) => { try { localStorage.setItem(k, s); localStorage.setItem('azu_has_account', '1'); } catch (e) {} },
  LANE === 'test' ? 'azu_test_auth_v1' : 'azu_auth_v1', sess);
await p.evaluateOnNewDocument(() => { window.__m = { fcp: 0, lt: 0, ltmax: 0 };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__m.lt += e.duration; if (e.duration > window.__m.ltmax) window.__m.ltmax = e.duration; } }).observe({ type: 'longtask', buffered: true }); } catch (e) {} });
const cdp = await p.target().createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 209715, uploadThroughput: 96000, connectionType: 'cellular4g' });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
let bytes = 0, reqs = 0;
p.on('response', r => { reqs++; const l = r.headers()['content-length']; bytes += l ? Number(l) : 0; });
const row = { at: new Date().toISOString(), lane: LANE, url: BASE,
  settings: { viewport: '390x844 dpr3', down_kbps: 1638, up_kbps: 750, rtt_ms: 150, cpu_x: 4, cache: 'cold first load, warm for tabs' }, tabs: {} };
const t0 = Date.now();
await p.goto(BASE, { waitUntil: 'load', timeout: 90000 });
row.load = { fcp_ms: Math.round(await p.evaluate(() => window.__m.fcp)), load_ms: Date.now() - t0, kb: Math.round(bytes / 1024), requests: reqs };
try { await p.waitForFunction(() => document.body.innerText.length > 800, { timeout: 40000, polling: 150 }); row.ready_ms = Date.now() - t0; } catch { row.ready_ms = -1; }
await cdp.send('Network.setCacheDisabled', { cacheDisabled: false });
for (const t of TABS) {
  await new Promise(r => setTimeout(r, 1200));
  const r0 = { bytes, reqs };
  const ok = await p.evaluate(h => { const a = [...document.querySelectorAll('a')].find(x => (x.getAttribute('href') || '').includes(h)); if (!a) return false; window.__t0 = performance.now(); window.__m.lt = 0; window.__m.ltmax = 0; a.click(); return true; }, t);
  if (!ok) { row.tabs[t] = { error: 'no link' }; continue; }
  let shell = null, data = null;
  try { await p.waitForFunction(() => document.body.innerText.length > 40, { timeout: 20000, polling: 100 }); shell = await p.evaluate(() => Math.round(performance.now() - window.__t0)); } catch {}
  try { await p.waitForNetworkIdle({ idleTime: 500, timeout: 15000 }); data = await p.evaluate(() => Math.round(performance.now() - window.__t0)); } catch { data = -1; }
  row.tabs[t] = { shell_ms: shell, data_ms: data, kb: Math.round((bytes - r0.bytes) / 1024), requests: reqs - r0.reqs,
    longtask_ms: await p.evaluate(() => Math.round(window.__m.lt)), longtask_max_ms: await p.evaluate(() => Math.round(window.__m.ltmax)) };
}
await b.close();
const line = JSON.stringify(row);
fs.appendFileSync(LOG, line + '\n');
console.log(line);
