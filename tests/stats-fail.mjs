import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const store = JSON.parse(fs.readFileSync('/downloads/stats-auth.json', 'utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.setRequestInterception(true);
p.on('request', (r) => { if (/student_count/.test(r.url())) return r.respond({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' }); r.continue(); });
await p.evaluateOnNewDocument((st) => {
  localStorage.setItem('azu-lang', 'ar');
  localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account', '1');
}, store);
await p.goto('https://darshayoya-darsh.github.io/website/test/#/', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 6000));
await p.evaluate(() => { const el = document.querySelector('.azu-stats'); if (el) el.scrollIntoView({ block: 'center' }); });
await new Promise((r) => setTimeout(r, 2500));
const st = await p.evaluate(() => ({
  items: [...document.querySelectorAll('.azu-stat')].map((e) => (e.querySelector('.azu-stat-value') || {}).textContent),
  alerts: [...document.querySelectorAll('[role=alert]')].map((e) => e.textContent.trim()),
  cols: getComputedStyle(document.querySelector('.azu-stats')).gridTemplateColumns,
}));
console.log(JSON.stringify(st));
const el = await p.$('.azu-stats');
await el.screenshot({ path: '/downloads/stats-fail.png' });
await b.close();
