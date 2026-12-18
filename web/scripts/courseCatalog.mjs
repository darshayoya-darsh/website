import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const PROJECT = 'jmasuuflxbpomzodiyqo';
const FACULTIES = new Set(['boys-cairo', 'girls-cairo', 'boys-assiut', 'girls-assiut']);
const DEPTS = new Set(['biology', 'chemistry', 'geology', 'physics-math']);
const textOk = (s, max, empty = false) => typeof s === 'string' && s.length <= max && (empty || s.trim()) && !/[\u0000-\u001f@]|https?:|\d{9}/i.test(s);
const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;

export async function courseCatalog(file) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    if (data.project !== PROJECT || !Array.isArray(data.pages) || !data.pages.length) throw new Error('catalog: trial export required');
    let total, offset = 0, previousId = 0;
    const rows = [], slots = new Set();
    for (const p of data.pages) {
        const range = /^(\d+)-(\d+)\/(\d+)$/.exec(p.range || '');
        if (![200, 206].includes(p.status) || !range || !Array.isArray(p.rows) || !p.rows.length || +range[1] !== offset || +range[2] !== offset + p.rows.length - 1) throw new Error('catalog: incomplete page at offset ' + offset);
        total ??= +range[3];
        if (total !== +range[3]) throw new Error('catalog: row count changed during export');
        offset += p.rows.length;
        for (const source of p.rows) {
            const { id, faculty, dept, year, track, track_pos, term, pos, code, name } = source;
            if (!int(id, previousId + 1, Number.MAX_SAFE_INTEGER) || !FACULTIES.has(faculty) || !DEPTS.has(dept) || !int(year, 1, 4) || !textOk(track, 120) || !int(track_pos, 0, 99) || !int(term, 1, 2) || !int(pos, 0, 199) || !textOk(code, 30, true) || !textOk(name, 200)) throw new Error('catalog: invalid public fields at sorted row ' + (rows.length + 1));
            previousId = id;
            const slot = [faculty, dept, year, track_pos, term, pos].join('|');
            if (slots.has(slot)) throw new Error('catalog: duplicate route slot');
            slots.add(slot);
            rows.push({ id, faculty, dept, year, track, track_pos, term, pos, code, name });
        }
    }
    if (rows.length !== total || rows.length < 100 || new Set(rows.map(r => r.faculty)).size !== FACULTIES.size) throw new Error('catalog: incomplete trial catalog');

    const bundle = buildSync({ stdin: { contents: "export { buildAcad } from './acadRows'; export { bylawTracksFor, bylawTracksFromCode, setAcad } from './bylaw';", resolveDir: fileURLToPath(new URL('../../src/', import.meta.url)), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false });
    const { buildAcad, bylawTracksFor, bylawTracksFromCode, setAcad } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
    const groups = buildAcad(rows);
    setAcad(groups);
    const differences = [];
    const display = tracks => tracks.map(({ track, t1, t2 }) => ({ track, t1, t2 }));
    for (const k of groups.keys()) {
        const [fac, dept, yr] = k.split('|');
        const baseline = display(bylawTracksFromCode(fac, dept, +yr));
        const fromDB = display(bylawTracksFor(fac, dept, +yr));
        if (JSON.stringify(baseline) !== JSON.stringify(fromDB)) {
            const emptied = baseline.filter(t => (t.t1.length || t.t2.length) && !fromDB.some(x => x.track === t.track && (x.t1.length || x.t2.length))).length;
            differences.push({ group: k, emptied });
        }
    }
    const approved = new Set(differences.map(x => x.group));
    // Do not change what an existing link opens in the pilot. Changed groups use
    // the current bundled bylaw until the source data and routes are reviewed.
    const included = [...groups].filter(([key]) => !approved.has(key));
    if (!included.length) throw new Error('catalog: no parity-safe groups');
    const content = JSON.stringify({ version: 1, groups: included, preserved: differences });
    const fileName = `assets/academic-catalog-${createHash('sha256').update(content).digest('hex').slice(0, 14)}.json`;
    console.log(`catalog trial: ${rows.length} scanned, ${included.length}/${groups.size} groups use the snapshot; preserved ${JSON.stringify(differences)}`);
    return { fileName, plugin: { name: 'azu-course-catalog-pilot', generateBundle() { this.emitFile({ type: 'asset', fileName, source: content }); } } };
}
