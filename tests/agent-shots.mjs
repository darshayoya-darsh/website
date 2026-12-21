import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://darshayoya-darsh.github.io/website/test/';
const PFX = process.env.PFX || '/downloads/agent';
const sess = JSON.parse(fs.readFileSync('/downloads/agent-session.json', 'utf8'));
const store = JSON.parse(fs.readFileSync('/downloads/agent-auth.json', 'utf8'));
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const lang of ['ar', 'en']) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((l, st) => {
    try { localStorage.setItem('azu-lang', l); } catch { }
    try { localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account', '1'); } catch { }
  }, lang, store);
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 7000));
  const signed = await p.evaluate(() => /تسجيل الخروج|Sign out|حسابي|My account/.test(document.body.innerText));
  const fab = await p.$('.azu-agent-fab');
  if (fab) await fab.click(); else console.log(lang, 'no fab; signed=', signed);
  await new Promise((r) => setTimeout(r, 1600));
  const st = await p.evaluate(() => {
    const d = document.querySelector('.azu-agent');
    return { signed: /تسجيل الخروج|Sign out|حسابي|My account/.test(document.body.innerText), open: !!(d && d.open), txt: d ? d.innerText.replace(/\n+/g, ' | ').slice(0, 400) : 'NO DIALOG' };
  });
  console.log(lang, JSON.stringify(st));
  await p.screenshot({ path: `${PFX}-${lang}.png` });
  await ctx.close();
}
await b.close();
