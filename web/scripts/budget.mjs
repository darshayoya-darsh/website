/* ميزانية الأداء: كم جافاسكريبت بيتحمّل فعليًا في أول صفحة، ومقارنته بالسقف.
   المقياس: ملفات الـJS اللي index.html بيطلبها فورًا (الدخول + modulepreload)،
   لأن ده اللي الطالب بيستناه قبل ما يشوف حاجة. مضغوط بـgzip لأن ده اللي بينزل على الشبكة.
   الاستخدام: node scripts/budget.mjs [--report]   (من داخل مجلد web بعد البناء) */
import { readFileSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const cfgPath = join(here, '..', 'perf-budget.json');
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const reportOnly = process.argv.includes('--report');

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const eager = new Set();
for (const m of html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)) eager.add(m[1]);
for (const m of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g)) eager.add(m[1]);
for (const m of html.matchAll(/<link[^>]+href="([^"]+\.js)"[^>]+rel="modulepreload"/g)) eager.add(m[1]);

if (eager.size === 0) {
    console.error('budget: مفيش أي ملف JS في dist/index.html — البناء ناقص.');
    process.exit(2);
}

let raw = 0, gz = 0;
const rows = [];
for (const href of eager) {
    /* المسار في index.html بيبدأ بالـbase (/website/ أو /website/test/)، والملفات جوّه dist/assets. */
    const file = join(dist, href.slice(href.indexOf('/assets/') + 1));
    if (!existsSync(file)) {
        console.error(`budget: ${href} مذكور في index.html ومش موجود في dist.`);
        process.exit(2);
    }
    const buf = readFileSync(file);
    const g = gzipSync(buf, { level: 9 }).length;
    raw += buf.length; gz += g;
    rows.push({ href, raw: buf.length, gz: g });
}
rows.sort((a, b) => b.gz - a.gz);

const kb = (n) => Math.round(n / 1024);
const total = cfg.gzip === false ? kb(raw) : kb(gz);
console.log('ملفات أول صفحة:');
for (const r of rows) console.log(`  ${String(kb(r.gz)).padStart(5)} ك.ب مضغوط  ${String(kb(r.raw)).padStart(5)} ك.ب خام  ${r.href}`);
console.log(`المجموع: ${total} ك.ب مضغوط (${kb(raw)} ك.ب خام) — السقف المفروض: ${cfg.capKb} ك.ب، الهدف: ${cfg.targetKb} ك.ب`);

if (reportOnly) process.exit(0);
if (total > cfg.capKb) {
    console.error(`::error::ميزانية الأداء اتعدّت: ${total} ك.ب > ${cfg.capKb} ك.ب. صغّر أول صفحة أو ارفع السقف في web/perf-budget.json بسبب مكتوب.`);
    process.exit(1);
}
console.log(`تمام: ${total} ك.ب ≤ ${cfg.capKb} ك.ب.`);
