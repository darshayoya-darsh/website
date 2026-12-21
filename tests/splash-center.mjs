import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/index.html';
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const [w, h, dpr] of [[360, 780, 3], [390, 844, 3], [412, 915, 2.6], [1440, 900, 1]]) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*index-*.js*', requestStage: 'Request' }] });
  cdp.on('Fetch.requestPaused', async (e) => { try { await cdp.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'Aborted' }); } catch { } });
  await p.goto(BASE, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1400));
  const st = await p.evaluate(() => {
    const l = document.querySelector('.azu-splash-logo');
    const r = l.getBoundingClientRect();
    const ring = getComputedStyle(document.getElementById('azu-splash'), '::before');
    return { logo: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), vw: innerWidth, vh: innerHeight, ringTransform: ring.transform.slice(0, 30) };
  });
  console.log(`${w}x${h}`, JSON.stringify(st), 'offsetY=', st.cy - st.vh / 2, 'offsetX=', st.cx - st.vw / 2);
  await p.screenshot({ path: `/downloads/center-${w}x${h}.png` });
  await ctx.close();
}
await b.close();
