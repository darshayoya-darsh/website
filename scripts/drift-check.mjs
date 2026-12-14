#!/usr/bin/env node
/* فحص الانحراف بين الريبو والقاعدة.
 *
 * The repo is only trustworthy if it can rebuild the platform. This compares the objects the
 * database actually has (functions with a hash of their body, triggers, policies, tables,
 * indexes) with the objects the repo's db/*.sql create.
 *
 * Usage:
 *   node scripts/drift-check.mjs --snapshot snapshot.json      # from scripts/drift-snapshot.sql
 *   node scripts/drift-check.mjs --snapshot s.json --json      # machine-readable
 *   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/drift-check.mjs --fetch
 *       (--fetch calls rpc/drift_snapshot; needs a service key or a super admin token)
 *
 * Exit code 1 when the database has something the repo does not (a rebuild would lose it).
 * Objects that exist in the repo but not in the database are reported separately: some are
 * deliberate (a dropped feature, a live-only migration) and a human has to say which.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const flag = (n) => args.includes('--' + n);
const dbDir = opt('dir') || 'db';

let snap = null;
if (flag('fetch')) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
    if (!url || !key) { console.error('--fetch needs SUPABASE_URL and SUPABASE_SERVICE_KEY'); process.exit(2); }
    const r = await fetch(url + '/rest/v1/rpc/drift_snapshot', {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: '{}',
    });
    if (!r.ok) { console.error('drift_snapshot failed: ' + r.status + ' ' + (await r.text()).slice(0, 300)); process.exit(2); }
    snap = await r.json();
} else {
    const file = opt('snapshot');
    if (!file) { console.error('usage: node scripts/drift-check.mjs --snapshot snapshot.json [--json]'); process.exit(2); }
    snap = JSON.parse(fs.readFileSync(file, 'utf8'));
}

/* ---- what the repo says it creates ---- */
const files = fs.readdirSync(dbDir).filter((f) => f.endsWith('.sql') && !/ROLLBACK/i.test(f)).sort();
const repo = { functions: new Map(), triggers: new Set(), policies: new Set(), tables: new Set(), indexes: new Set() };
const dropped = new Set();
for (const f of files) {
    const sql = fs.readFileSync(path.join(dbDir, f), 'utf8');
    const add = (set, name) => { if (!name) return; const k = String(name).toLowerCase(); if (set instanceof Map) set.set(k, {}); else set.add(k); };
    for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-z0-9_]+)\s*\(([^)]*)\)/gi)) {
        const name = m[1].toLowerCase(), a = m[2].replace(/\s+/g, ' ').trim().toLowerCase();
        repo.functions.set(name, { file: f, args: a });
    }
    for (const m of sql.matchAll(/create\s+trigger\s+\"?([a-z0-9_]+)\"?/gi)) add(repo.triggers, m[1]);
    for (const m of sql.matchAll(/create\s+policy\s+\"?([a-z0-9_]+)\"?/gi)) add(repo.policies, m[1]);
    for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z0-9_]+)/gi)) add(repo.tables, m[1]);
    for (const m of sql.matchAll(/create\s+(?:unique\s+)?index\s+(?:if\s+not\s+exists\s+)?\"?([a-z0-9_]+)\"?/gi)) add(repo.indexes, m[1]);
    for (const m of sql.matchAll(/drop\s+(?:function|table|trigger|policy|index)\s+(?:if\s+exists\s+)?(?:public\.)?([a-z0-9_]+)/gi)) dropped.add(m[1].toLowerCase());
}

const low = (s) => String(s).toLowerCase();
const dbFns = new Map((snap.functions || []).map((f) => [low(f.name), f]));
const dbTrg = new Set((snap.triggers || []).map((t) => low(t.name)));
const dbPol = new Set((snap.policies || []).map((p) => low(p.name)));
const dbTbl = new Set((snap.tables || []).map(low));
const constraintIdx = new Set((snap.constraint_indexes || []).map(low));
const dbIdx = new Set((snap.indexes || []).map((i) => low(i.name)).filter((n) => !constraintIdx.has(n)));

const missing = {
    functions: [...dbFns.keys()].filter((k) => !repo.functions.has(k) && k !== 'drift_snapshot').sort(),
    triggers: [...dbTrg].filter((k) => !repo.triggers.has(k)).sort(),
    policies: [...dbPol].filter((k) => !repo.policies.has(k)).sort(),
    tables: [...dbTbl].filter((k) => !repo.tables.has(k)).sort(),
    indexes: [...dbIdx].filter((k) => !repo.indexes.has(k) && !/_pkey$/.test(k)).sort(),
};
const extra = {
    functions: [...repo.functions.keys()].filter((k) => !dbFns.has(k) && !dropped.has(k)).sort(),
    triggers: [...repo.triggers].filter((k) => !dbTrg.has(k) && !dropped.has(k)).sort(),
    policies: [...repo.policies].filter((k) => !dbPol.has(k) && !dropped.has(k)).sort(),
    tables: [...repo.tables].filter((k) => !dbTbl.has(k) && !dropped.has(k)).sort(),
    indexes: [...repo.indexes].filter((k) => !dbIdx.has(k) && !dropped.has(k)).sort(),
};
const definer = [...dbFns.values()].filter((f) => f.security_definer && repo.functions.has(low(f.name))).length;

if (flag('json')) {
    console.log(JSON.stringify({ at: snap.at, missing, extra, counts: { db_functions: dbFns.size, repo_functions: repo.functions.size, security_definer: definer } }, null, 2));
} else {
    const line = (label, arr) => console.log(`${label}: ${arr.length ? '\n  - ' + arr.join('\n  - ') : 'none'}`);
    console.log(`drift-check  |  snapshot ${snap.at || '?'}  |  ${dbFns.size} functions in the database, ${repo.functions.size} in the repo\n`);
    console.log('== in the DATABASE but NOT in the repo (a rebuild would lose these) ==');
    line('functions', missing.functions); line('triggers', missing.triggers); line('policies', missing.policies);
    line('tables', missing.tables); line('indexes', missing.indexes);
    console.log('\n== in the REPO but NOT in the database (check: deliberate drop, or a migration never applied) ==');
    line('functions', extra.functions); line('triggers', extra.triggers); line('policies', extra.policies);
    line('tables', extra.tables); line('indexes', extra.indexes);
    console.log(`\n${definer} functions run as security definer.`);
}
process.exit(missing.functions.length || missing.triggers.length || missing.policies.length || missing.tables.length ? 1 : 0);
