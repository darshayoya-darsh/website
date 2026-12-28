// Adds a Content-Security-Policy <meta> to every built HTML page (GitHub Pages cannot set headers).
// Inline scripts are allowed only by their SHA-256 hash (computed per file), JSON-LD data blocks are not executed.
// Limits of a meta CSP: no frame-ancestors, no report-uri.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

/* A local build can point at another project (VITE_SUPA_URL); its host must be allowed too,
   otherwise every request is blocked and the app looks offline. CI sets neither, so the
   published lanes keep exactly this list. */
const SUPABASE = 'https://nhufspxzwbtvmamukpoa.supabase.co';
const EXTRA_SUPA = (process.env.VITE_SUPA_URL || '').replace(/\/+$/, '');
const WORKER = 'https://azu-science-agent.darshayoya.workers.dev';
/* The test lane talks to its own Worker; the live lane never allows it. */
const WORKER_TEST = 'https://azu-science-agent-test.darshayoya.workers.dev';
const TEST_LANE = (process.env.AZU_BASE || '').includes('/test/');
/* The test lane may reach only its own project and its own worker. */
const SUPA_ORIGIN = TEST_LANE && EXTRA_SUPA ? EXTRA_SUPA : SUPABASE;
const WORKER_ORIGIN = TEST_LANE ? WORKER_TEST : WORKER;
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });

let n = 0;
for (const f of walk('dist')) {
    let h = readFileSync(f, 'utf8');
    if (h.includes('http-equiv="Content-Security-Policy"')) continue;
    /* ٢٧ ديسمبر: كان بيحسب هاش للسكربتات اللي من غير أي attributes بس، فبلوك
       JSON-LD (<script type="application/ld+json">) كان بيتحظر بالـCSP. بنحسب هاش
       لأي سكربت inline (من غير src) سواء عنده type أو لأ. */
    const hashes = [...h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    const csp = [
        `default-src 'self'`,
        `script-src 'self' https://js.hcaptcha.com ${hashes.join(' ')}`.trim(),
        `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
        `font-src 'self' data: https://fonts.gstatic.com`,
        `img-src 'self' data: blob: https:`,
        `media-src 'self' blob: https:`,
        /* ٢٨ ديسمبر: hCaptcha بيحمّل صورته من ساب-دومين عشوائي لكل تحدي
           (https://<hash>.w.hcaptcha.com)، وكان بيتحجب بالـCSP فيطلع خطأين في
           الكونسول على كل صفحة فيها الويدجت، والفحص الآلي كان بيفشل بيهم.
           api.hcaptcha.com مش كفاية — لازم النطاق كله. */
        `connect-src 'self' ${SUPA_ORIGIN} ${WORKER_ORIGIN} https://files.rcsb.org https://api.pwnedpasswords.com https://api.hcaptcha.com https://*.hcaptcha.com`,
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
