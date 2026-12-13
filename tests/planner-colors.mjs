import { fresh } from './auth-refresh.mjs';
import puppeteer from 'puppeteer-core';
const store = await fresh('/downloads/study.full-auth.json');
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
for (const theme of ['old', 'new']) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
  await p.setViewport({ width: 1100, height: 950 });
  await p.evaluateOnNewDocument((st, th)=>{ localStorage.setItem('azu-lang','ar'); localStorage.setItem('azu-theme', th); localStorage.setItem('azu_test_auth_v1', JSON.stringify(st)); localStorage.setItem('azu_test_has_account','1'); }, store, theme);
  await p.goto('https://darshayoya-darsh.github.io/website/test/#/tools/planner', { waitUntil: 'load' });
  await new Promise(r=>setTimeout(r,8000));
  await p.evaluate(() => { document.getElementById('pl-h')?.scrollIntoView({ block: 'center' }); });
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: `/downloads/planner-${theme}.png` });
  const info = await p.evaluate(() => {
    const el = document.getElementById('pl-h');
    const thumb = el ? getComputedStyle(el, '::-webkit-slider-thumb') : null;
    return { themeClass: document.documentElement.className, trackBg: el ? getComputedStyle(el, '::-webkit-slider-runnable-track').backgroundImage.slice(0,60) : null, thumbBorder: thumb ? thumb.borderColor : null };
  });
  console.log(theme, JSON.stringify(info));
  await ctx.close();
}
await b.close();
