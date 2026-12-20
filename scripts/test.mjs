/* أمر واحد للفحوصات اللي بتشتغل بدون شبكة أو حساب:
   توثيق الـAPI مطابق للكود · فحص صيغة الـWorker · فحص TypeScript.
   الاختبارات اللي محتاجة متصفح وحساب (tests/*.mjs) **مش** بتشتغل هنا — ليها قسمها تحت. */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (label, cmd, args, cwd = root) => {
    process.stdout.write(`\n▶ ${label}\n`);
    try {
        execFileSync(cmd, args, { cwd, stdio: 'inherit' });
        console.log(`✓ ${label}`);
        return true;
    } catch {
        console.error(`✗ ${label}`);
        return false;
    }
};

const results = [];
results.push(run('توثيق الـAPI مطابق للكود', 'node', ['scripts/gen-api-docs.mjs', '--check']));
results.push(run('صيغة كود الـWorker', 'node', ['--check', 'worker/src/index.js']));
if (existsSync(join(root, 'web/node_modules'))) {
    results.push(run('فحص TypeScript', 'npx', ['tsc', '--noEmit', '-p', '.'], join(root, 'web')));
} else {
    console.log('\n⚠ فحص TypeScript متخطّى: web/node_modules مش موجودة (شغّل npm ci في web/).');
}

const browserSuites = existsSync(join(root, 'tests'))
    ? readdirSync(join(root, 'tests')).filter((f) => f.endsWith('.mjs')).length
    : 0;
console.log(`\n— اختبارات المتصفح: ${browserSuites} سكربت في tests/ — **مش** جزء من الأمر ده.`);
console.log('  بتشتغل على الموقع التجريبي وبتاخد جلسات محفوظة، ومش منظمة في مشغّل واحد بعد.');

const failed = results.filter((r) => !r).length;
console.log(`\n${failed === 0 ? 'كله تمام.' : `${failed} فحص فشل.`}`);
process.exit(failed === 0 ? 0 : 1);
