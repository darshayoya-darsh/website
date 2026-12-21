// بند PWA: بعد البناء بنحط رقم البناء في service worker (اسم الكاش بيتغيّر مع كل نشر)
// وبنحط قائمة precache فيها الصفحة والأصول اللي البناء طلعها.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const swPath = join(dist, 'sw.js');
const files = readdirSync(join(dist, 'assets'));
const entry = files.filter((f) => /^index-.*\.js$/.test(f)).sort().pop();
if (!entry) throw new Error('stamp-sw: no entry bundle in dist/assets');
const build = entry.replace(/^index-/, '').replace(/\.js$/, '');

const base = (process.env.AZU_BASE || '/website/').replace(/\/$/, '') + '/';
const precache = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon.jpg',
  './assets/' + entry,
  ...files.filter((f) => /^index-.*\.css$/.test(f)).map((f) => './assets/' + f),
];

let sw = readFileSync(swPath, 'utf8');
sw = sw.split('__AZU_BUILD__').join(build);
sw = sw.split("'__AZU_PRECACHE__'").join(precache.map((p) => JSON.stringify(p)).join(', '));
if (sw.includes('__AZU_BUILD__') || sw.includes('__AZU_PRECACHE__')) throw new Error('stamp-sw: placeholder left in sw.js');
writeFileSync(swPath, sw);
console.log('stamp-sw: build', build, 'precache', precache.length, 'files, base', base);
