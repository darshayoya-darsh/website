/* فحص سريع بيشتغل مع كل رفع (بند 9): الصفحات المفتوحة بتفتح، مفيش أخطاء JS، ومفيش تمدد أفقي.
   الاستخدام: node tests/smoke.mjs <BASE_URL>
   متغير بيئة اختياري: CHROME_BIN (مسار متصفح كروم). */
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://127.0.0.1:8099/website/';
const EXEC = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const PAGES = ['', '#/about', '#/dictionary', '#/scholarships', '#/tools'];
const WIDTHS = [390, 1366];
const IGNORE = /401|Failed to load resource|net::ERR_ABORTED/;

const browser = await puppeteer.launch({ executablePath: EXEC, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const fails = [];
let checks = 0;

for (const w of WIDTHS) {
    for (const r of PAGES) {
        const page = await browser.newPage();
        await page.setViewport({ width: w, height: 900 });
        const errs = [];
        page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
        page.on('console', (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
        try {
            await page.goto(BASE + r, { waitUntil: 'networkidle0', timeout: 45000 });
            await new Promise((x) => setTimeout(x, 1200));
            const info = await page.evaluate(() => ({
                len: document.body.innerText.replace(/\s+/g, ' ').trim().length,
                overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
                title: document.title || '',
            }));
            checks++;
            if (info.len < 250) fails.push(`${w}px ${r || '/'} : الصفحة فاضية (${info.len} حرف)`);
            if (info.overflow) fails.push(`${w}px ${r || '/'} : تمدد أفقي`);
            if (!info.title) fails.push(`${w}px ${r || '/'} : مفيش عنوان`);
        } catch (e) {
            fails.push(`${w}px ${r || '/'} : ${e.message.slice(0, 120)}`);
        }
        if (errs.length) fails.push(`${w}px ${r || '/'} : ${errs.join(' | ')}`);
        await page.close();
    }
}

await browser.close();
console.log(`smoke: ${checks}/${WIDTHS.length * PAGES.length} صفحة اتفحصت، ${fails.length} مشكلة`);
for (const f of fails) console.log(' - ' + f);
process.exit(fails.length ? 1 : 0);
