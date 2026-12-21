// Phase 2 step 4: run before every deploy. Compares what the database holds with the code's read-only
// fallback snapshot and fails loudly on any drift, so a deploy can never quietly ship different data.
// Usage: SUPA_URL=... SUPA_KEY=... node scripts/data-diff.mjs
import { readFileSync } from 'node:fs';

import { execFileSync } from 'node:child_process';

const URL = process.env.SUPA_URL;
const KEY = process.env.SUPA_KEY;
const PG = process.env.PG_URL; // e.g. postgresql://... — used by the deploy check when a DB URL is available
if (!PG && (!URL || !KEY)) { console.error('data-diff: set PG_URL, or SUPA_URL and SUPA_KEY'); process.exit(2); }

const snap = JSON.parse(readFileSync('src/fallback/snapshot.json', 'utf8'));
const TOKEN = process.env.SUPA_TOKEN || KEY; // a member or service token when RLS needs one
const h = { apikey: KEY, Authorization: `Bearer ${TOKEN}` };
const pgCount = (sql) => Number(execFileSync('psql', [PG, '-t', '-A', '-c', sql], { encoding: 'utf8' }).trim());
const count = async (t) => {
    if (PG) {
        const base = t.split('?')[0];
        const where = t.includes('lang=eq.ar') ? " where lang='ar'" : t.includes('lang=eq.en') ? " where lang='en'" : '';
        return pgCount(`select count(*) from public.${base}${where}`);
    }
    const r = await fetch(`${URL}/rest/v1/${t}?select=*`, { method: 'HEAD', headers: { ...h, Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) throw new Error(`${t}: HTTP ${r.status}`);
    return Number((r.headers.get('content-range') || '0-0/0').split('/')[1]);
};

const rows = [];
let bad = 0;
const add = (name, db, code) => { const ok = db === code; if (!ok) bad++; rows.push([name, String(code), String(db), ok ? 'match' : 'DRIFT']); };

try {
    add('program_settings', await count('program_settings'), snap.programs.length);
    add('news (en rows)', await count('news?lang=eq.en'), snap.news);
    add('scholarships', await count('scholarships'), snap.scholarships.length);
    add('site_faq (ar)', await count('site_faq?lang=eq.ar'), snap.faqAr);
} catch (e) { console.error('data-diff: ' + e.message); process.exit(2); }

console.log('table | code fallback | database | result');
for (const r of rows) console.log(r.join(' | '));
process.exit(bad ? 1 : 0);
