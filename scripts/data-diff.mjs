// Phase 2 step 4: run before every deploy. Checks the code against the database and fails loudly when
// the code holds something the database does not, so a deploy can never quietly drop content.
//
// The direction matters. Phase 2 step 1 made the database the source of truth, so rows that exist only
// in the database are normal (the panel adds them). A row that exists only in the code is the failure:
// it means the fallback and the code disagree with what students actually see.
//
// Counts are printed too, because they are the quickest way to see the shape of a dataset, but the
// verdict comes from the set comparison.
//
// Usage: SUPA_URL=... SUPA_KEY=... [SUPA_TOKEN=...] node scripts/data-diff.mjs
// Exit codes: 0 = the code adds nothing the database lacks, 1 = code-only rows found, 2 = could not check.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const URL = process.env.SUPA_URL;
const KEY = process.env.SUPA_KEY;
const PG = process.env.PG_URL;
const TOKEN = process.env.SUPA_TOKEN || KEY;
if (!PG && (!URL || !KEY)) { console.error('data-diff: set PG_URL, or SUPA_URL and SUPA_KEY'); process.exit(2); }

/* ---------- what the code holds ---------- */
function codeRows() {
    const entry = '/tmp/azu-diff-entry.ts';
    const out = '/tmp/azu-diff-entry.cjs';
    writeFileSync(entry, `
import { SCHOLARSHIPS } from '${process.cwd()}/src/scholarships.ts';
import { FAQ_AR } from '${process.cwd()}/src/ar3.ts';
import { STATIC_NEWS } from '${process.cwd()}/src/newsStatic.ts';
import { PROGRAMS } from '${process.cwd()}/src/data.ts';
console.log(JSON.stringify({
  scholarships: SCHOLARSHIPS.map((s) => String(s.id)),
  faq: FAQ_AR.map((f) => f.q),
  news: STATIC_NEWS.map((n) => n.title),
  programs: PROGRAMS.map((p) => p.id),
}));
`);
    execFileSync('./web/node_modules/.bin/esbuild', [entry, '--bundle', '--platform=node', '--format=cjs', `--outfile=${out}`, '--log-level=error', '--loader:.webp=empty'], { stdio: 'inherit' });
    return JSON.parse(execFileSync('node', [out], { encoding: 'utf8' }));
}

/* ---------- what the database holds ---------- */
const norm = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
async function dbRows(restPath) {
    const r = await fetch(`${URL}/rest/v1/${restPath}`, { headers: { apikey: KEY, Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error(`${restPath}: HTTP ${r.status}`);
    const v = await r.json();
    if (!Array.isArray(v)) throw new Error(`${restPath}: not a list`);
    return v;
}

const CHECKS = [
    {
        name: 'scholarships (published)',
        rest: 'scholarships?select=id&pub=eq.published&deleted_at=is.null&limit=1000',
        codeKey: (c) => c.scholarships.map(norm),
        dbKey: (rows) => rows.map((r) => norm(r.id)),
    },
    {
        name: 'news (live)',
        rest: 'news?select=title,lang&status=eq.live&limit=1000',
        codeKey: (c) => c.news.map(norm),
        dbKey: (rows) => rows.map((r) => norm(r.title)),
    },
    {
        name: 'site_faq (ar)',
        rest: 'site_faq?select=q&lang=eq.ar&limit=1000',
        codeKey: (c) => c.faq.map(norm),
        dbKey: (rows) => rows.map((r) => norm(r.q)),
    },
    {
        name: 'program_settings',
        rest: 'program_settings?select=program_id&limit=1000',
        codeKey: (c) => c.programs.map(norm),
        dbKey: (rows) => rows.map((r) => norm(r.program_id)),
    },
];

const code = codeRows();
const rows = [];
let missing = 0;
try {
    for (const c of CHECKS) {
        const want = c.codeKey(code);
        const got = c.dbKey(await dbRows(c.rest));
        const dbSet = new Set(got);
        const codeSet = new Set(want);
        const onlyCode = [...new Set(want.filter((x) => !dbSet.has(x)))];
        const onlyDb = [...new Set(got.filter((x) => !codeSet.has(x)))];
        if (onlyCode.length) missing += onlyCode.length;
        rows.push({
            name: c.name,
            code: want.length,
            db: got.length,
            onlyInCode: onlyCode.length,
            onlyInDatabase: onlyDb.length,
            sampleCodeOnly: onlyCode.slice(0, 3),
            result: onlyCode.length ? 'CODE-ONLY ROWS' : 'ok',
        });
    }
} catch (e) {
    console.error('data-diff: ' + e.message);
    process.exit(2);
}

console.log('check | code rows | database rows | only in code | only in database | result');
for (const r of rows) console.log(`${r.name} | ${r.code} | ${r.db} | ${r.onlyInCode} | ${r.onlyInDatabase} | ${r.result}`);
for (const r of rows) if (r.sampleCodeOnly.length) console.log(`  ${r.name}: code-only sample ${JSON.stringify(r.sampleCodeOnly)}`);

try {
    writeFileSync('/tmp/data-diff-report.json', JSON.stringify({ checked_at: new Date().toISOString(), target: PG ? 'psql' : URL, rows }, null, 2));
    console.log('report written to /tmp/data-diff-report.json');
} catch { /* best effort */ }

if (missing) { console.error(`data-diff: ${missing} row(s) exist in the code but not in the database`); process.exit(1); }
console.log('data-diff: the database carries everything the code has');
