/* Preload the hero photo so the browser starts fetching it from the HTML head,
   instead of waiting for the JS bundle to mount the page and only then asking for
   a CSS background. The file name carries Vite's hash, so the link is written
   after the build, from whatever asset the build produced. */
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.env.AZU_BASE || '/website/').replace(/\/?$/, '/');
const dist = path.resolve('dist');
const assets = path.join(dist, 'assets');

if (!fs.existsSync(assets)) {
    console.log('preloadHero: no dist/assets, skipped');
    process.exit(0);
}
const hero = fs.readdirSync(assets).filter((f) => /^hero-building-[\w-]+\.webp$/.test(f));
if (hero.length !== 1) {
    console.log(`preloadHero: expected one hero asset, found ${hero.length}, skipped`);
    process.exit(0);
}
const href = `${BASE}assets/${hero[0]}`;
const tag = `<link rel="preload" as="image" href="${href}" type="image/webp" fetchpriority="high" />`;

const file = path.join(dist, 'index.html');
let html = fs.readFileSync(file, 'utf8');
if (html.includes(tag)) {
    console.log('preloadHero: already present');
    process.exit(0);
}
if (html.includes('rel="preload" as="image"')) {
    html = html.replace(/[ \t]*<link rel="preload" as="image"[^>]*>\n?/g, '');
}
html = html.replace('</head>', `    ${tag}\n  </head>`);
fs.writeFileSync(file, html);
console.log(`preloadHero: ${href}`);
