import fs from 'node:fs';
import crypto from 'node:crypto';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const store = JSON.parse(fs.readFileSync('/downloads/news-auth.json', 'utf8'));
const secret = process.env.TOTP_SECRET || '';
function b32(s) { const map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of s.replace(/=+$/, '').toUpperCase()) bits += map.indexOf(c).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp() { const key = b32(secret); const ctr = Math.floor(Date.now() / 30000); const buf = Buffer.alloc(8); buf.writeUInt32BE(Math.floor(ctr / 2 ** 32), 0); buf.writeUInt32BE(ctr % 2 ** 32, 4); const h = crypto.createHmac('sha1', key).update(buf).digest(); const o = h[h.length - 1] & 0x0f; return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0'); }
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 1100 });
await p.evaluateOnNewDocument((st) => { localStorage.setItem('azu-lang', 'en'); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account', '1'); }, store);
const setV = (sel, val) => p.evaluate((s, v) => { const el = document.querySelector(s); if (!el) return false; const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, sel, val);
const clickText = (txt) => p.evaluate((t) => { const el = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === t); if (el) { el.click(); return true; } return false; }, txt);
await p.goto(BASE + '#/admin', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 6000));
if (await p.evaluate(() => /verification step|خطوة تحقق/i.test(document.body.innerText))) {
  await setV('input[inputmode="numeric"], input[type="text"], input[maxlength="6"]', totp());
  await clickText('Confirm'); await clickText('تأكيد'); await new Promise((r) => setTimeout(r, 6000));
}
await p.evaluate(() => { const nav = document.querySelector('.azu-admin-nav') || document.body; const el = [...nav.querySelectorAll('button, a')].find((e) => e.textContent.trim() === 'News'); if (el) el.click(); });
await new Promise((r) => setTimeout(r, 2500));
await clickText('New news item'); await clickText('خبر جديد');
await new Promise((r) => setTimeout(r, 1200));
await setV('.azu-admin-newsform input.azu-input', 'English item two from the panel');
await setV('.azu-admin-newsform textarea', 'This is an English item published from the admin panel to confirm it appears in the English version.');
const langSet = await p.evaluate(() => {
  const sels = [...document.querySelectorAll('.azu-admin-newsform select')];
  const s = sels.find((x) => [...x.options].some((o) => o.value === 'en') && [...x.options].some((o) => o.value === 'ar'));
  if (!s) return 'no-lang-select:' + sels.map((x) => [...x.options].map((o) => o.value).join('/')).join(' | ');
  const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  d.set.call(s, 'en'); s.dispatchEvent(new Event('change', { bubbles: true }));
  return 'set:' + s.value;
});
console.log('lang select:', langSet);
await new Promise((r) => setTimeout(r, 500));
await clickText('Publish'); await clickText('انشر');
await new Promise((r) => setTimeout(r, 4000));
console.log('EN publish:', JSON.stringify(await p.evaluate(() => ({ ok: [...document.querySelectorAll('.azu-admin-ok')].map(e => e.textContent.trim()), err: [...document.querySelectorAll('.azu-admin-err')].map(e => e.textContent.trim()), fieldErr: [...document.querySelectorAll('.azu-field-err')].map(e => e.textContent.trim()) }))));
await p.screenshot({ path: '/downloads/news-published-en.png' });
await p.goto(BASE + '#/news', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 5000));
console.log('EN news page has item:', await p.evaluate(() => /English item two from the panel/.test(document.body.innerText)));
await p.screenshot({ path: '/downloads/news-page-en.png' });
await b.close();
