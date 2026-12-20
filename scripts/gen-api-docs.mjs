/* يولّد docs/engineering/02-api.md من الكود نفسه: دوال SQL في db/*.sql ومسارات الـWorker.
   الهدف: التوثيق ما يقدمش على الكود. لو حد نسيه، الـCI بيفشل (--check). */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbDir = join(root, 'db');
const workerFile = join(root, 'worker/src/index.js');
const outFile = join(root, 'docs/engineering/02-api.md');

/* ---------- دوال SQL ---------- */
const fnRe = /create\s+(?:or\s+replace\s+)?function\s+public\.([a-z0-9_]+)\s*\(([\s\S]*?)\)\s*returns\s+([\s\S]*?)\s+language\b/gi;
const fns = new Map();
for (const f of readdirSync(dbDir).filter((x) => x.endsWith('.sql')).sort()) {
    const sql = readFileSync(join(dbDir, f), 'utf8');
    for (const m of sql.matchAll(fnRe)) {
        const [, name, argsRaw, ret] = m;
        const body = sql.slice(m.index, m.index + 1200);
        const definer = /security\s+definer/i.test(body);
        const args = argsRaw.split(',').map((a) => a.trim()).filter(Boolean)
            .map((a) => a.replace(/\s+/g, ' '));
        fns.set(name.toLowerCase(), { name, args, ret: ret.trim(), definer, file: f });
    }
}

/* ---------- مسارات الـWorker ---------- */
const routes = [];
if (existsSync(workerFile)) {
    const js = readFileSync(workerFile, 'utf8');
    /* مسارات الـWorker مكتوبة بأنماط مختلفة (سطر واحد أو سطرين)، فبنمسك أي
       شرط على pathname وبعديه أقرب استدعاء لمعالج. */
    /* سطر سطر: كل سطر فيه شرط على pathname، وبعديه استدعاء المعالج. السطر الواحد
       ممكن يحمل أكتر من مسار (نفس المعالج)، وده مقصود نمسكه كله. */
    const seen = new Set();
    const allLines = js.split('\n');
    for (let i = 0; i < allLines.length; i++) {
        const line = allLines[i];
        if (!line.includes('url.pathname ===')) continue;
        const paths = [...line.matchAll(/url\.pathname\s*===\s*'([^']*)'/g)].map((m) => m[1] || '/');
        /* بعض المسارات جسمها على أكتر من سطر: المعالج بيتنادى تحت الشرط. */
        let handler = (/return\s+await\s+(\w+)\(/.exec(line) || [])[1];
        if (!handler) {
            for (let k = 1; k <= 6 && i + k < allLines.length; k++) {
                const h = (/return\s+await\s+(\w+)\(/.exec(allLines[i + k]) || [])[1];
                if (h) { handler = h; break; }
                if (/url\.pathname\s*===/.test(allLines[i + k])) break;
            }
        }
        if (!handler) continue;
        const method = (/request\.method\s*===\s*'([A-Z]+)'/.exec(line) || [])[1] || 'GET';
        for (const path of paths) {
            const key = path + ' ' + method;
            if (seen.has(key)) continue;
            seen.add(key);
            routes.push({ path, method, handler });
        }
    }
    routes.sort((a, b) => a.path.localeCompare(b.path));
}

/* ---------- التوليد ---------- */
const sortFn = [...fns.values()].sort((a, b) => a.name.localeCompare(b.name));
const lines = [];
lines.push('# واجهة البرمجة — RPC ومسارات الـWorker');
lines.push('');
lines.push('> **مولّد آليًا** بـ`node scripts/gen-api-docs.mjs`. ممنوع التعديل باليد: أي تعديل بيتمسح في التوليد الجاي.');
lines.push('> الـCI يشغّل نفس السكربت بـ`--check` ويفشل لو الملف مش مطابق للكود.');
lines.push('');
lines.push(`آخر توليد من: \`db/*.sql\` (${fns.size} دالة) و\`worker/src/index.js\` (${routes.length} مسار).`);
lines.push('');
lines.push('## كيف تُستدعى دوال SQL');
lines.push('');
lines.push('كل الدوال دي بتتنادى عبر PostgREST: `POST /rest/v1/rpc/<name>` بجسم JSON فيه أسماء الوسائط.');
lines.push('الصلاحية تُفحص **داخل** الدالة (`is_super` / `has_scope` / `can_manage`) — مش في الواجهة.');
lines.push('');
lines.push('## دوال SQL (RPC)');
lines.push('');
lines.push('| الدالة | الوسائط | ترجع | SECURITY DEFINER | الملف |');
lines.push('|---|---|---|---|---|');
for (const f of sortFn) {
    const args = f.args.length ? f.args.map((a) => '`' + a + '`').join('<br>') : '—';
    lines.push(`| \`${f.name}\` | ${args} | \`${f.ret.replace(/\|/g, '\\|')}\` | ${f.definer ? 'نعم' : 'لا'} | \`${f.file}\` |`);
}
lines.push('');
lines.push('## مسارات Cloudflare Worker');
lines.push('');
lines.push('| الطريقة | المسار | المعالج |');
lines.push('|---|---|---|');
for (const r of routes) lines.push(`| \`${r.method}\` | \`${r.path}\` | \`${r.handler}\` |`);
lines.push('');
lines.push('## ما لا يغطيه هذا الملف');
lines.push('');
lines.push('- **أجسام الطلبات والردود** لكل مسار: مش موثّقة بعد — تحتاج قراءة كل معالج وتوثيق حقوله.');
lines.push('- **أكواد الأخطاء** لكل دالة: مش موثّقة بعد.');
lines.push('- **مخطط OpenAPI**: مش موجود.');
lines.push('');
const out = lines.join('\n');

if (process.argv.includes('--check')) {
    const current = existsSync(outFile) ? readFileSync(outFile, 'utf8') : '';
    if (current !== out) {
        console.error('docs/engineering/02-api.md مش مطابق للكود. شغّل: node scripts/gen-api-docs.mjs');
        process.exit(1);
    }
    console.log('API docs up to date.');
} else {
    writeFileSync(outFile, out);
    console.log(`wrote ${outFile} — ${fns.size} RPC, ${routes.length} routes`);
}
