// Adds a Content-Security-Policy <meta> to every built HTML page (GitHub Pages cannot set headers).
// Inline scripts are allowed only by their SHA-256 hash (computed per file), JSON-LD data blocks are not executed.
// Limits of a meta CSP: no frame-ancestors, no report-uri.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// Defaults are the live origins, so a build that sets nothing is unchanged.
const SUPABASE = process.env.AZU_SUPA_URL || 'https://nhufspxzwbtvmamukpoa.supabase.co';
const WORKER = process.env.AZU_WORKER_URL || 'https://azu-science-agent.darshayoya.workers.dev';
/* The test lane talks to its own Worker; the live lane never allows it. */
const WORKER_TEST = 'https://azu-science-agent-test.darshayoya.workers.dev';
const TEST_LANE = (process.env.AZU_BASE || '').includes('/test/');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });

let n = 0;
for (const f of walk('dist')) {
    let h = readFileSync(f, 'utf8');
    if (h.includes('http-equiv="Content-Security-Policy"')) continue;
    const hashes = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    const csp = [
        `default-src 'self'`,
        `script-src 'self' ${hashes.join(' ')}`.trim(),
        `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
        `font-src 'self' data: https://fonts.gstatic.com`,
        `img-src 'self' data: blob: https:`,
        `media-src 'self' blob: https:`,
        `connect-src 'self' ${SUPABASE} ${WORKER}${TEST_LANE ? ' ' + WORKER_TEST : ''} https://files.rcsb.org`,
        `frame-src https:`,
        `object-src 'none'`,
        `base-uri 'self'`,
        `form-action 'self'`,
    ].join('; ');
    const tag = `<meta http-equiv="Content-Security-Policy" content="${csp}" />`;
    const out = h.replace(/<meta charset="UTF-8"\s*\/?>/i, (m) => m + tag);
    if (out === h) throw new Error('charset meta not found in ' + f);
    writeFileSync(f, out);
    n++;
}
console.log('CSP added to', n, 'pages');
