import fs from 'node:fs';
import crypto from 'node:crypto';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const store = JSON.parse(fs.readFileSync('/downloads/news-auth.json', 'utf8'));
const secret = process.env.TOTP_SECRET || '';
function b32(s) { const map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of s.replace(/=+$/, '').toUpperCase()) bits += map.indexOf(c).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp() { const key = b32(secret); const ctr = Math.floor(Date.now() / 30000); const buf = Buffer.alloc(8); buf.writeUInt32BE(Math.floor(ctr / 2 ** 32), 0); buf.writeUInt32BE(ctr % 2 ** 32, 4); const h = crypto.createHmac('sha1', key).update(buf).digest(); const o = h[h.length - 1] & 0x0f; return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0'); }
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const out = process.argv[2] || 'mob';
const vp = out === 'desk' ? { width: 1280, height: 800, deviceScaleFactor: 1 } : { width: 420, height: 820, deviceScaleFactor: 1 };
for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport(vp);
  await p.evaluateOnNewDocument((l, st) => { localStorage.setItem('azu-lang', l); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account', '1'); }, lang, store);
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 6000));
  const gate = await p.evaluate(() => /verification step|خطوة تحقق/i.test(document.body.innerText));
  if (gate) {
    await p.evaluate((code) => {
      const el = document.querySelector('input[inputmode="numeric"], input[type="text"], input[maxlength="6"]');
      const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, code);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      const btn = [...document.querySelectorAll('button')].find((x) => /Verify|تأكيد/.test(x.textContent)); if (btn) btn.click();
    }, totp());
    await new Promise((r) => setTimeout(r, 6000));
  }
  /* نبدأ التصوير قبل إعادة التحميل عشان نسجل دخول التابات */
  const cdp = await p.target().createCDPSession();
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => { frames.push(f.data); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch { } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: 1 });
  await p.reload({ waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 2200));
  const gate2 = await p.evaluate(() => /verification step|خطوة تحقق/i.test(document.body.innerText));
  const navInfo = await p.evaluate(() => {
    const a = document.querySelector('.azu-nav > a');
    return { nav: !!document.querySelector('.azu-nav'), first: a ? getComputedStyle(a).animationName + ' ' + getComputedStyle(a).animationDelay : null };
  });
  console.log(lang, 'gateAfterReload:', gate2, 'nav:', JSON.stringify(navInfo));
  if (out === 'mob') {
    /* نفتح قائمة الموبايل كمان */
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') && /menu|قائمة/i.test(x.getAttribute('aria-label'))); if (b) b.click(); });
    await new Promise((r) => setTimeout(r, 1600));
  }
  await cdp.send('Page.stopScreencast');
  fs.mkdirSync(`/tmp/tabs-${out}-${lang}`, { recursive: true });
  frames.forEach((d, i) => fs.writeFileSync(`/tmp/tabs-${out}-${lang}/f${String(i).padStart(3, '0')}.jpg`, Buffer.from(d, 'base64')));
  console.log(lang, 'frames', frames.length);
  await ctx.close();
}
await b.close();
