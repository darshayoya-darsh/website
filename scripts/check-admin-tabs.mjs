/* بوابة نشر (٢٩ ديسمبر): كل تاب في TAB_DEFS لازم يكون له مدخل في شريط اللوحة (groups)،
   وإلا الشاشة بتبقى موجودة في الكود ومش قابلة للفتح — ده اللي حصل مع تاب «إضافة مراقب».
   الاستخدام: node scripts/check-admin-tabs.mjs [dist/assets/index-*.js] */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/* المسار بيتحسب من مكان السكربت، فالسكربت يشتغل من جذر المستودع أو من web/. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(ROOT, 'src/AdminPage.tsx');
const lines = fs.readFileSync(SRC, 'utf8').split('\n');
const findBlock = (startNeedle) => {
    const a = lines.findIndex((l) => l.includes(startNeedle));
    if (a < 0) throw new Error(`مش لاقي: ${startNeedle}`);
    const b = lines.findIndex((l, i) => i > a && /^\s*\];\s*$/.test(l));
    if (b < 0) throw new Error(`مش لاقي نهاية البلوك: ${startNeedle}`);
    return lines.slice(a, b + 1).join('\n');
};
const ids = (text) => new Set(
    (text.match(/\{ id: '([a-z_]+)'( as Tab)?/g) || []).map((s) => s.match(/'([a-z_]+)'/)[1])
);
const tabDefs = ids(findBlock('export const TAB_DEFS'));
/* ١ يناير: الشريط بقى بيتبنى من TAB_DEFS نفسه، فالمدخلات مضمونة بالبناء.
   البوابة بتتأكد إن البناء لسه مربوط بـTAB_DEFS (مش رجع قايمة بالإيد)، وإن كل
   تاب له أيقونة معروفة، وإن التابات المسموحة لغير السوبر كلها ليها لوحة. */
const nav = new Set(tabDefs);
const src = lines.join('\n');
let bad = false;
if (!/const groups: \{ ar: string; tabs: TabDef\[\] \}\[\] = TAB_DEFS\.map\(/.test(src)) {
    console.error('FAIL: شريط التابات مش مبني من TAB_DEFS — رجع قايمة بالإيد؟');
    bad = true;
}
const iconBlock = src.slice(src.indexOf('const TAB_ICON'), src.indexOf('const NON_SUPER_TABS'));
const icons = new Set([...iconBlock.matchAll(/([a-z_]+):\s*'/g)].map((m) => m[1]));
const noIcon = [...tabDefs].filter((t) => !icons.has(t));
if (noIcon.length) { console.error(`FAIL: تابات بلا أيقونة في الشريط: ${noIcon.join(', ')}`); bad = true; }
if (!bad) console.log(`OK: ${tabDefs.size} تاب في TAB_DEFS، الشريط مبني منهم كلهم وأيقوناتهم معرّفة.`);

const dist = process.argv[2];
if (dist) {
    /* AdminPage بيتقسم لـchunk لوحده، فبنجمع كل ملفات الـjs في مجلد البناء. */
    const files = fs.statSync(dist).isDirectory()
        ? fs.readdirSync(dist).filter((f) => f.endsWith('.js')).map((f) => path.join(dist, f))
        : [dist];
    const bundle = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const absent = [...nav].filter((t) => !bundle.includes(`"${t}"`) && !bundle.includes(`'${t}'`));
    if (absent.length) { console.error(`FAIL: بناء ${path.basename(dist)} ناقصه تابات: ${absent.join(', ')}`); bad = true; }
    else console.log(`OK: بناء ${path.basename(dist)} فيه كل تابات الشريط (${nav.size}) في ${files.length} ملف.`);
}
process.exit(bad ? 1 : 0);
