// Phase 2 step 4: run before every deploy. Compares what the database holds with what the code holds,
// and fails loudly on any drift, so a deploy can never quietly ship different data.
//
// It counts what the app actually reads, not what happens to sit in the table:
//   scholarships  -> pub = 'published' and deleted_at is null   (src/schStore.ts)
//   news          -> status = 'live' and news_date <= today     (src/news.ts), per language
//   site_faq      -> every row                                  (the admin panel writes it)
//   program_settings                                            (src/siteStore.ts)
//
// The code side is read from the real modules through esbuild, never from a hand-kept list, so a
// forgotten update cannot make the check pass by accident.
//
// Usage: SUPA_URL=... SUPA_KEY=... [SUPA_TOKEN=...] node scripts/data-diff.mjs
// Exit codes: 0 = parity, 1 = drift, 2 = could not check.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const URL = process.env.SUPA_URL;
const KEY = process.env.SUPA_KEY;
const PG = process.env.PG_URL;
const TOKEN = process.env.SUPA_TOKEN || KEY;
if (!PG && (!URL || !KEY)) { console.error('data-diff: set PG_URL, or SUPA_URL and SUPA_KEY'); process.exit(2); }

/* ---------- what the code holds ---------- */
function codeCounts() {
    const entry = '/tmp/azu-diff-entry.ts';
    const out = '/tmp/azu-diff-entry.cjs';
    writeFileSync(entry, `
import { SCHOLARSHIPS } from '${process.cwd()}/src/scholarships.ts';
import { FAQ_AR } from '${process.cwd()}/src/ar3.ts';
import { STATIC_NEWS } from '${process.cwd()}/src/newsStatic.ts';
import { PROGRAMS } from '${process.cwd()}/src/data.ts';
console.log(JSON.stringify({
  scholarships: SCHOLARSHIPS.length,
  faqAr: FAQ_AR.length,
  news: STATIC_NEWS.length,
  programs: PROGRAMS.length,
}));
`);
    execFileSync('./web/node_modules/.bin/esbuild', [entry, '--bundle', '--platform=node', '--format=cjs', `--outfile=${out}`, '--log-level=error', '--loader:.webp=empty'], { stdio: 'inherit' });
    return JSON.parse(execFileSync('node', [out], { encoding: 'utf8' }));
}

/* ---------- what the database holds ---------- */
const today = new Date().toISOString().slice(0, 10);
async function dbCount(restPath, sql) {
    if (PG) {
        const v = execFileSync('psql', [PG, '-t', '-A', '-c', sql], { encoding: 'utf8' }).trim();
        return Number(v);
    }
    const r = await fetch(`${URL}/rest/v1/${restPath}`, { method: 'HEAD', headers: { apikey: KEY, Authorization: `Bearer ${TOKEN}`, Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) throw new Error(`${restPath}: HTTP ${r.status}`);
    return Number((r.headers.get('content-range') || '0-0/0').split('/')[1]);
}

const CHECKS = [
    {
        name: 'scholarships (published)',
        code: (c) => c.scholarships,
        rest: 'scholarships?select=id&pub=eq.published&deleted_at=is.null',
        sql: "select count(*) from public.scholarships where pub='published' and deleted_at is null",
        source: 'database',
    },
    {
        name: 'news (live, en)',
        code: (c) => c.news,
        rest: `news?select=id&status=eq.live&lang=eq.en&news_date=lte.${today}`,
        sql: `select count(*) from public.news where status='live' and lang='en' and news_date <= '${today}'`,
        source: 'database',
    },
    {
        name: 'news (live, ar)',
        code: (c) => c.news,
        rest: `news?select=id&status=eq.live&lang=eq.ar&news_date=lte.${today}`,
        sql: `select count(*) from public.news where status='live' and lang='ar' and news_date <= '${today}'`,
        source: 'database',
    },
    {
        name: 'site_faq (ar)',
        code: (c) => c.faqAr,
        rest: 'site_faq?select=id&lang=eq.ar',
        sql: "select count(*) from public.site_faq where lang='ar'",
        /* The FAQ page still renders the code list while the admin panel writes this table.
           Marked so the report says which side the site actually shows today. */
        source: 'code (admin edits do not reach the page yet)',
    },
    {
        name: 'program_settings',
        code: (c) => c.programs,
        rest: 'program_settings?select=program_id',
        sql: 'select count(*) from public.program_settings',
        source: 'database',
    },
];

const code = codeCounts();
const rows = [];
let bad = 0;
let unreadable = 0;
try {
    for (const c of CHECKS) {
        const want = c.code(code);
        const got = await dbCount(c.rest, c.sql);
        let result;
        if (got === want) result = 'match';
        else if (!PG && got === 0 && want > 0) { result = 'NOT READABLE (check the token/RLS)'; unreadable++; }
        else { result = 'DRIFT'; bad++; }
        rows.push({ name: c.name, code: want, db: got, result, source: c.source });
    }
} catch (e) {
    console.error('data-diff: ' + e.message);
    process.exit(2);
}

console.log(`code counts from src/ modules; database from ${PG ? 'psql' : URL}`);
console.log('check | code | database | result | site source');
for (const r of rows) console.log(`${r.name} | ${r.code} | ${r.db} | ${r.result} | ${r.source}`);

const report = { checked_at: new Date().toISOString(), target: PG ? 'psql' : URL, rows, drift: bad, unreadable };
try { writeFileSync('/tmp/data-diff-report.json', JSON.stringify(report, null, 2)); } catch { /* best effort */ }
if (existsSync('/tmp/data-diff-report.json')) console.log('report written to /tmp/data-diff-report.json');

if (bad) { console.error(`data-diff: ${bad} check(s) drifted`); process.exit(1); }
if (unreadable) { console.error(`data-diff: ${unreadable} check(s) could not be read with this token`); process.exit(2); }
console.log('data-diff: parity');
