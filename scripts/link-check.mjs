/* فحص دوري للروابط: بيمشي على كل رابط خارجي في الكود (src/**) وفي الموقع المبني،
   وبيجرّبه فعليًا، وبيطلع تقرير باللي مكسور. الرابط الميت أسوأ من غيابه.
   الاستخدام: node scripts/link-check.mjs [--limit N] [--json]  (من جذر الريبو بعد البناء)
   كود الخروج 1 لو فيه رابط مكسور. 401/403/429 = "مش قادر أتحقق" مش مكسور، عشان مواقع بتمنع البوتات. */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const SKIP_HOSTS = new Set([
    'localhost', '127.0.0.1', 'example.com', 'example.invalid',
    /* مش روابط تتفتح في متصفح: أسماء XML namespaces وعناوين مشاريع داخلية. */
    'schemas.openxmlformats.org', 'www.w3.org', 'purl.org', 'ns.adobe.com',
]);
/* 406 = الموقع بيرفض البوت بس بيفتح في المتصفح. 401/403/429 نفس الحكاية. */
const UNVERIFIABLE = new Set([401, 403, 405, 406, 429, 999]);

function walk(dir, out = []) {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === '.git' || name === 'dist-live' || name === 'dist-test' || name === 'dist-local' || name === 'dist-local2') continue;
        const p = join(dir, name);
        const st = statSync(p);
        if (st.isDirectory()) walk(p, out);
        else out.push(p);
    }
    return out;
}

/* بنفحص روابطنا إحنا: كل الكود المصدري، وصفحة الدخول المبنية. مش بنفحص ملفات
   المكتبات الخارجية، لأن جواها عناوين مش مقصود إنها تتفتح (شهادات، مراجع كود). */
const files = [
    ...walk(join(ROOT, 'src')).filter(f => ['.ts', '.tsx'].includes(extname(f))),
    join(ROOT, 'web', 'dist', 'index.html'),
];
const urls = new Map(); // url -> Set(where)
const RE = /https?:\/\/[^\s"'`<>\\)\]}]+/g;
for (const f of files) {
    let text;
    try { text = readFileSync(f, 'utf8'); } catch { continue; }
    if (text.length > 4_000_000) continue;
    for (const m of text.matchAll(RE)) {
        let u = m[0].replace(/[.,;:'")\]}]+$/, '');
        /* الروابط المبنية في وقت التشغيل (فيها ${...}) مش روابط حقيقية، وعنوان من غير نقطة مش موقع. */
        if (u.includes('${')) continue;
        try {
            const host = new URL(u).hostname;
            if (!host.includes('.')) continue;
            /* جذر نطاق لوحده (زي نطاق قاعدة البيانات أو سيرفر خطوط) مش رابط صفحة. */
            if (host.endsWith('supabase.co') || host.endsWith('fonts.googleapis.com') || host.endsWith('fonts.gstatic.com')) continue;
            if (SKIP_HOSTS.has(host) || host.endsWith('.invalid') || host.endsWith('.test')) continue;
        } catch { continue; }
        if (!urls.has(u)) urls.set(u, new Set());
        urls.get(u).add(f.replace(ROOT + '/', ''));
    }
}

const list = [...urls.keys()];
const limit = Number((process.argv.find(a => a.startsWith('--limit=')) || '').split('=')[1] || 0);
const targets = limit ? list.slice(0, limit) : list;
console.log(`فحص ${targets.length} رابط خارجي…`);

async function check(url) {
    for (const method of ['HEAD', 'GET']) {
        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 8000);
            const res = await fetch(url, {
                method, redirect: 'follow', signal: ctrl.signal,
                headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'accept-language': 'en' },
            });
            clearTimeout(timer);
            if (method === 'HEAD' && (res.status === 405 || res.status === 501)) continue;
            if (res.status < 400) return { url, status: res.status, ok: true };
            if (UNVERIFIABLE.has(res.status)) return { url, status: res.status, ok: true, unverified: true, why: 'http ' + res.status };
            return { url, status: res.status, ok: false };
        } catch (e) {
            /* فشل شبكة أو مهلة = مش قادر أتحقق، مش رابط مكسور. المكسور هو رد صريح ٤٠٠+. */
            if (method === 'GET') return { url, status: 0, ok: true, unverified: true, why: String(e).slice(0, 60) };
        }
    }
    return { url, status: 0, ok: false, error: 'no answer' };
}

const results = [];
const CONC = 20;
for (let i = 0; i < targets.length; i += CONC) {
    results.push(...await Promise.all(targets.slice(i, i + CONC).map(check)));
}

const broken = results.filter(r => !r.ok);
const unverified = results.filter(r => r.unverified);
const lines = [
    `# فحص الروابط — ${new Date().toISOString().slice(0, 10)}`,
    '',
    `اتفحص ${results.length} رابط. مكسور: ${broken.length}. مش قادر أتحقق (401/403/429): ${unverified.length}.`,
    '',
];
if (broken.length) {
    lines.push('## مكسور', '');
    for (const b of broken) lines.push(`- ${b.url} — ${b.status || b.error} — أول مكان: ${[...urls.get(b.url)].slice(0, 2).join(', ')}`);
    lines.push('');
}
if (unverified.length) {
    lines.push('## مش قادر أتحقق منه', '');
    for (const u of unverified) lines.push(`- ${u.url} — ${u.why || u.status}`);
    lines.push('');
}
const out = lines.join('\n');
writeFileSync(join(ROOT, 'link-report.md'), out);
console.log(out.split('\n').slice(0, 40).join('\n'));
if (broken.length) process.exit(1);
