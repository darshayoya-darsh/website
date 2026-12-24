/* حد أقصى لحجم الحزمة: البناء بيفشل لو الحزمة كبرت عن الحد.
   السبب: مصطفى قال ٢٤ ديسمبر إن الموقع تقيل في التحضير، وطلب حاجة تمنع الرجوع.
   الأرقام المقاسة على الحي بعد إصلاح hCaptcha (٢٤ ديسمبر ٢٠٢٦):
     entry JS  ≈ 119 KB gzip   ·   CSS ≈ 43 KB gzip   ·   HTML ≈ 3.6 KB gzip
   الحدود تحت هامش صغير فوق المقاس، فأي زيادة حقيقية تفشّل البناء. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const LIMITS = {
    js: 125 * 1024,   // entry bundle
    css: 50 * 1024,
    html: 8 * 1024,
};

const dist = process.argv[2] || 'dist';
if (!existsSync(dist)) {
    console.error(`bundle-size: ${dist} not found`);
    process.exit(1);
}

const gz = (p) => gzipSync(readFileSync(p)).length;
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

const assets = join(dist, 'assets');
const js = readdirSync(assets).filter((f) => /^index-.*\.js$/.test(f));
const css = readdirSync(assets).filter((f) => /^index-.*\.css$/.test(f));

const rows = [];
for (const f of js) rows.push({ what: `JS  ${f}`, size: gz(join(assets, f)), limit: LIMITS.js });
for (const f of css) rows.push({ what: `CSS ${f}`, size: gz(join(assets, f)), limit: LIMITS.css });
if (existsSync(join(dist, 'index.html'))) rows.push({ what: 'HTML index.html', size: gz(join(dist, 'index.html')), limit: LIMITS.html });

let failed = false;
for (const r of rows) {
    const over = r.size > r.limit;
    if (over) failed = true;
    console.log(`${over ? 'FAIL' : 'ok  '} ${r.what.padEnd(42)} ${kb(r.size).padStart(9)}  (limit ${kb(r.limit)})`);
}

if (failed) {
    console.error('\nbundle-size: الحزمة كبرت عن الحد. قلّل اللي اتضاف أو ارفع الحد في web/scripts/checkBundleSize.mjs مع سبب مكتوب.');
    process.exit(1);
}
console.log('bundle-size: داخل الحد.');
