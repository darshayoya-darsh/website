/* استيراد المعجم من ملفات الواجهة إلى جدول site_dict، وفحص انحراف بينهم.

   المصدر: src/dictH.ts (ثوابت الأقسام ودوال mk/P/C) و src/dictS_*.ts و src/dictX_*.ts
   (المصطلحات نفسها، وdictData.ts بيقول أنهي ملفات بتخص أنهي مادة).

   الاستخدام:
     node scripts/dict-import.mjs                 # تقرير بس: عدد الملفات والجدول
     node scripts/dict-import.mjs --sql /tmp/d.sql  # يكتب ملف SQL للاستيراد
     node scripts/dict-import.mjs --check          # فحص انحراف ضد الجدول (REST)

   مفيش أي كتابة على قاعدة البيانات من السكربت: هو بيولّد SQL، والتنفيذ يدوي بموافقة. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..', 'src');
const read = (f) => readFileSync(path.join(SRC, f), 'utf8');

/* ---------- قراءة نص JS: سلسلة واحدة بعلامات تنصيص مفردة ---------- */
function readString(s, i) {
    /* i على علامة التنصيص الافتتاحية: مفردة أو مزدوجة (المعجم فيه الاتنين) */
    const q = s[i];
    let out = '';
    i++;
    while (i < s.length) {
        const c = s[i];
        if (c === '\\') { out += s[i + 1]; i += 2; continue; }
        if (c === q) return { value: out, end: i + 1 };
        out += c; i++;
    }
    return { value: out, end: i };
}

/* قائمة الوسائط من أول القوس، مع تجاهل الوسائط اللي مش سلاسل نصية */
function argsOf(src, openIdx) {
    const args = [];
    let i = openIdx + 1;
    let depth = 0;
    let cur = '';
    let quote = null;
    while (i < src.length) {
        const c = src[i];
        if (quote) {
            cur += c;
            if (c === '\\') { cur += src[i + 1]; i += 2; continue; }
            if (c === quote) quote = null;
            i++;
            continue;
        }
        if (c === "'" || c === '"') { quote = c; cur += c; i++; continue; }
        if (c === '(' || c === '[' || c === '{') { depth++; cur += c; i++; continue; }
        if (c === ')' && depth === 0) { args.push(cur); break; }
        if (c === ']' || c === '}' || c === ')') { depth--; cur += c; i++; continue; }
        if (c === ',' && depth === 0) { args.push(cur); cur = ''; i++; continue; }
        cur += c; i++;
    }
    return args.map((a) => a.trim());
}

const literal = (a) => (a && (a.startsWith("'") || a.startsWith('"')) ? readString(a, 0).value : null);

/* ---------- dictH: الأقسام ودوال المصطلحات ---------- */
const H = read('dictH.ts');
const consts = {};
for (const m of H.matchAll(/export const ([A-Za-z0-9_,\s]+?)=/g)) { /* لا شيء: نحتاج القيم */ }
for (const m of H.matchAll(/export const ([A-Za-z0-9_]+) = '([^']*)'/g)) consts[m[1]] = m[2];
/* أسطر فيها أكثر من ثابت: export const AS = 'الفلك', ME = 'الأرصاد الجوية'; */
for (const line of H.split('\n')) {
    if (!line.startsWith('export const ')) continue;
    for (const m of line.matchAll(/([A-Za-z0-9_]+) = '([^']*)'/g)) consts[m[1]] = m[2];
}

/* helper: {subject, areaMode:'arg'|'fixed', area} */
const helpers = {};
/* السطر الواحد ممكن يعرّف أكتر من دالة: export const a = mk('astromet', AS), m = mk('astromet', ME); */
for (const mk of H.matchAll(/([A-Za-z0-9_]+) = mk\('([a-z]+)', ('[^']*'|[A-Za-z0-9_]+)\)/g)) {
    const area = literal(mk[3]) ?? consts[mk[3].trim()] ?? null;
    helpers[mk[1]] = { subject: mk[2], areaMode: 'fixed', area };
}
for (const direct of H.matchAll(/export const ([A-Za-z0-9_]+) = \(area: string[^)]*\): Term => \(\{ subject: '([a-z]+)', area,/g)) {
    helpers[direct[1]] = { subject: direct[2], areaMode: 'arg', area: null };
}

/* ---------- أي ملف بيخص أنهي مادة، من dictData.ts ---------- */
const D = read('dictData.ts');
const files = [];
for (const m of D.matchAll(/([a-z]+): \[([^\]]+)\]/g)) {
    const subject = m[1];
    for (const f of m[2].matchAll(/import\('\.\/(dict[SX]_[a-z0-9_]+)'\)/g)) files.push({ file: f[1] + '.ts', subject });
}

/* ---------- استخراج المصطلحات ---------- */
const rows = [];
const problems = [];
for (const { file, subject } of files) {
    const src = read(file);
    const imported = new Set();
    const imp = src.match(/import \{([^}]+)\} from '\.\/dictH'/);
    if (imp) for (const n of imp[1].split(',')) imported.add(n.trim());
    let pos = 0;
    for (const line of src.split('\n')) {
        const call = line.match(/^\s+([A-Za-z0-9_]+)\(/);
        if (!call) continue;
        const name = call[1];
        if (!imported.has(name)) continue;
        const openIdx = line.indexOf('(', line.indexOf(name) + name.length);
        const args = argsOf(line, openIdx);
        const h = helpers[name];
        if (!h) { problems.push(`${file}: ${name} مش معروف في dictH`); continue; }
        const area = h.areaMode === 'arg' ? (consts[args[0]] ?? literal(args[0])) : h.area;
        const shift = h.areaMode === 'arg' ? 1 : 0;
        const en = literal(args[shift]), ar = literal(args[shift + 1]), def = literal(args[shift + 2]);
        if (!en || !ar || !def) { problems.push(`${file}: ${name} وسيط ناقص (${line.trim().slice(0, 60)})`); continue; }
        if (!area) { problems.push(`${file}: قسم غير معروف لـ ${en}`); continue; }
        pos += 1;
        rows.push({ subject: h.subject || subject, area, en, ar, def, file, pos });
    }
}

/* ---------- تقرير ---------- */
const bySubject = {};
for (const r of rows) bySubject[r.subject] = (bySubject[r.subject] || 0) + 1;
const byArea = {};
for (const r of rows) byArea[r.subject + '|' + r.area] = (byArea[r.subject + '|' + r.area] || 0) + 1;
const dupKeys = new Map();
for (const r of rows) {
    const k = [r.subject, r.area, r.en].join('|');
    dupKeys.set(k, (dupKeys.get(k) || 0) + 1);
}
const dupCount = [...dupKeys.values()].filter((n) => n > 1).length;

const sig = (list) => createHash('sha256').update(list.map((r) => [r.subject, r.area, r.en, r.ar, r.def].join('\u0001')).sort().join('\u0002')).digest('hex');

console.log(JSON.stringify({
    files: files.map((f) => f.file),
    total: rows.length,
    bySubject,
    areas: Object.keys(byArea).length,
    signature: sig(rows).slice(0, 16),
    problems: problems.slice(0, 20),
    problemCount: problems.length,
    duplicates: dupCount,
}, null, 2));

const args = process.argv.slice(2);
const sqlOut = args.includes('--sql') ? args[args.indexOf('--sql') + 1] : null;
if (sqlOut) {
    const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
    const values = rows.map((r, i) => `(${i + 1}, ${q(r.en)}, ${q(r.ar)}, ${q(r.def)}, ${q(r.subject)}, ${q(r.area)}, 'live')`).join(',\n');
    const sql = `/* المعجم من الملفات إلى site_dict — مولّد بـ scripts/dict-import.mjs.
   مفيش حذف هنا: الإدخال بيتخطى الموجود بنفس (المادة + القسم + الاسم الإنجليزي)،
   فالسكربت ينفع يتشغّل أكتر من مرة من غير تكرار. */
begin;
with src (pos, en, ar, def, subject, area, status) as (
    values
${values}
)
insert into public.site_dict (pos, en, ar, def, subject, area, status)
select s.pos, s.en, s.ar, s.def, s.subject, s.area, s.status
  from src s
 where not exists (select 1 from public.site_dict d
                    where d.subject = s.subject and d.area = s.area and d.en = s.en);
select count(*) as dict_rows from public.site_dict;
commit;
`;
    writeFileSync(sqlOut, sql);
    console.log(`SQL → ${sqlOut} (${rows.length} صف)`);
}

/* ---------- فحص الانحراف ضد الجدول ---------- */
if (args.includes('--check')) {
    const url = process.env.SUPA_URL;
    const key = process.env.SUPA_KEY;
    if (!url || !key) { console.error('محتاج SUPA_URL و SUPA_KEY في البيئة'); process.exit(2); }
    /* PostgREST بيرجّع ١٠٠٠ صف بالكتير في الرد، فالقراءة بتتم على صفحات. */
    const table = [];
    for (let from = 0; ; from += 1000) {
        const res = await fetch(`${url}/rest/v1/site_dict?select=en,ar,def,subject,area&order=id.asc`, {
            headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` },
        });
        if (!res.ok) { console.error('قراءة الجدول فشلت:', res.status); process.exit(3); }
        const page = await res.json();
        table.push(...page);
        if (page.length < 1000) break;
    }
    const tableSig = sig(table.map((r) => ({ subject: r.subject, area: r.area, en: r.en, ar: r.ar, def: r.def })));
    const fileSet = new Set(rows.map((r) => [r.subject, r.area, r.en].join('|')));
    const tableSet = new Set(table.map((r) => [r.subject, r.area, r.en].join('|')));
    const missing = [...fileSet].filter((k) => !tableSet.has(k));
    const extra = [...tableSet].filter((k) => !fileSet.has(k));
    console.log(JSON.stringify({
        files: rows.length, table: table.length,
        sameContent: tableSig === sig(rows),
        missingInTable: missing.length, extraInTable: extra.length,
        missingSample: missing.slice(0, 5), extraSample: extra.slice(0, 5),
    }, null, 2));
    process.exit(missing.length === 0 && extra.length === 0 && tableSig === sig(rows) ? 0 : 1);
}
