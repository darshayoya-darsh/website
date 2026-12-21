import fs from 'node:fs';
import crypto from 'node:crypto';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const store = JSON.parse(fs.readFileSync('/downloads/news-auth.json', 'utf8'));
const secret = process.env.TOTP_SECRET || '';
function b32(s) { const map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of s.replace(/=+$/, '').toUpperCase()) bits += map.indexOf(c).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp() { const key = b32(secret); const ctr = Math.floor(Date.now() / 30000); const buf = Buffer.alloc(8); buf.writeUInt32BE(Math.floor(ctr / 2 ** 32), 0); buf.writeUInt32BE(ctr % 2 ** 32, 4); const h = crypto.createHmac('sha1', key).update(buf).digest(); const o = h[h.length - 1] & 0x0f; const n = (h.readUInt32BE(o) & 0x7fffffff) % 1000000; return String(n).padStart(6, '0'); }
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 1000 });
await p.evaluateOnNewDocument((st) => {
  localStorage.setItem('azu-lang', 'ar');
  localStorage.setItem('azu_test_auth_v1', JSON.stringify(st));
  localStorage.setItem('azu_test_has_account', '1');
}, store);
const setV = async (sel, val) => p.evaluate((s, v) => {
  const el = document.querySelector(s); if (!el) return false;
  const d = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value');
  d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, sel, val);
const clickText = async (txt) => p.evaluate((t) => { const el = [...document.querySelectorAll('button, a')].find((e) => e.textContent.trim() === t); if (el) { el.click(); return true; } return false; }, txt);
await p.goto(BASE + '#/admin', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 6000));
/* بوابة المصادقة الإضافية: ندخل الكود */
const gate = await p.evaluate(() => /خطوة تحقق|verification step|authenticator/i.test(document.body.innerText));
if (gate) {
  const code = totp();
  await setV('input[inputmode="numeric"], input[type="text"], input[maxlength="6"]', code);
  await clickText('تأكيد');
  await new Promise((r) => setTimeout(r, 6000));
  console.log('gate cleared?', await p.evaluate(() => !/خطوة تحقق|verification step/i.test(document.body.innerText)));
}
await p.goto(BASE + '#/admin', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 5000));
console.log('url:', await p.evaluate(() => location.hash));
const clicked = await p.evaluate(() => {
  const nav = document.querySelector('.azu-admin-nav') || document.body;
  const el = [...nav.querySelectorAll('button, a')].find((e) => e.textContent.trim() === 'الأخبار');
  if (el) { el.click(); return true; } return false;
});
console.log('admin news tab clicked:', clicked);
await new Promise((r) => setTimeout(r, 2500));
console.log('url2:', await p.evaluate(() => location.hash));
console.log('panel:', JSON.stringify(await p.evaluate(() => ({ h: [...document.querySelectorAll('h3,h4')].map((e) => e.textContent.trim()).slice(0, 6), btn: [...document.querySelectorAll('button')].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 10) }))));
await p.screenshot({ path: '/downloads/news-panel.png' });
await b.close();
