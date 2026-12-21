// Keeps the /test/ preview lane out of search engines.
// Live build (base /website/): changes nothing, and fails loudly if a noindex ever leaks in.
// Test build (base /website/test/): every HTML page gets a noindex meta, and robots.txt blocks crawlers.
import { readFileSync, writeFileSync, existsSync, unlinkSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.AZU_BASE || '/website/';
const IS_TEST = BASE.includes('/test/');
const walk = (d) => readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});

const NOINDEX = '<meta name="robots" content="noindex, nofollow" />';
const ROBOTS = /<meta\s+name="robots"[^>]*>/i;
let touched = 0;

for (const f of walk('dist')) {
    let h = readFileSync(f, 'utf8');
    if (IS_TEST) {
        h = ROBOTS.test(h) ? h.replace(ROBOTS, NOINDEX) : h.replace(/<head>/i, `<head>\n    ${NOINDEX}`);
        writeFileSync(f, h);
        touched++;
    } else if (/noindex/i.test(h) && !f.endsWith('404.html')) {
        throw new Error(`noindex leaked into the live build: ${f}`);
    }
}

if (IS_TEST) {
    writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
    if (existsSync('dist/sitemap.xml')) unlinkSync('dist/sitemap.xml');
    const miss = walk('dist').filter((f) => !/noindex/i.test(readFileSync(f, 'utf8')));
    if (miss.length) throw new Error(`pages still indexable: ${miss.join(', ')}`);
    console.log(`noindex: test lane, ${touched} html page(s) blocked, robots.txt disallow, sitemap removed`);
} else {
    const idx = readFileSync('dist/index.html', 'utf8');
    if (!/content="index, follow/i.test(idx)) throw new Error('live index.html lost its index,follow robots meta');
    console.log('noindex: live build untouched (index,follow confirmed)');
}
