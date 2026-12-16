#!/usr/bin/env node
/* Fetch the microscope slide photographs from Wikimedia Commons and record the licence of each one.
 *
 * Run:  node scripts/fetch-slides.mjs
 *
 * Only files whose licence allows reuse (public domain, CC0, CC BY, CC BY-SA) are accepted;
 * anything else is skipped rather than guessed. Each downloaded photo keeps its title, author,
 * licence name and licence URL next to it in slides.json, and the microscope tool prints that
 * credit on screen — the licence has to travel with the picture.
 *
 * The pictures are committed under web/public/slides/ so the site never calls Wikimedia at runtime.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('web/public/slides');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'AZU-Science-Microscope/1.0 (https://darshayoya-darsh.github.io/website/; educational project)';

/* One entry per slide the tool shows. `file` is the exact Commons title. */
const SLIDES = [
    { id: 'onion', file: 'File:Onion Epidermis Cells W.M. 40x - 183.jpg', width: 2000 },
    { id: 'bacteria', file: 'File:Numerous Gram-Negative Bacteria in BAL Smear.jpg', width: 2000 },
    { id: 'blood', file: 'File:A blood smear with neutropenia in United States.jpg', width: 2000 },
    { id: 'epithelium', file: 'File:Under the microscope Esophagus.jpg', width: 2000 },
];

const OK = /^(public domain|pd|cc0|cc by(?!-nc)|cc by-sa(?!-nc))/i;

function stripHtml(s) {
    return String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

async function api(params) {
    const url = `${API}?${new URLSearchParams({ action: 'query', format: 'json', maxlag: '5', ...params })}`;
    for (let attempt = 1; attempt <= 4; attempt++) {
        await new Promise(res => setTimeout(res, 1200)); /* one request per second keeps us well inside the API limits */
        const r = await fetch(url, { headers: { 'User-Agent': UA } });
        if (r.status === 429) {
            await new Promise(res => setTimeout(res, attempt * 8000));
            continue;
        }
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        return r.json();
    }
    throw new Error('Commons rate-limited the request');
}

async function main() {
    await fs.mkdir(OUT, { recursive: true });
    const wanted = SLIDES.map(s => s.file);
    const data = await api({
        titles: wanted.join('|'),
        prop: 'imageinfo',
        iiprop: 'url|extmetadata|size',
        iiurlwidth: '2000',
    });
    const pages = Object.values(data.query?.pages || {});
    const out = [];
    for (const page of pages) {
        if (page.missing !== undefined) { console.error('missing on Commons:', page.title); continue; }
        const ii = (page.imageinfo || [])[0];
        if (!ii) continue;
        const em = ii.extmetadata || {};
        const licence = stripHtml(em.LicenseShortName?.value);
        const entry = SLIDES.find(s => s.file === page.title);
        if (!entry) continue;
        if (!OK.test(licence)) { console.error('licence not usable, skipping:', page.title, licence); continue; }
        const res = await fetch(ii.thumburl, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`download failed ${res.status} for ${page.title}`);
        const buf = Buffer.from(await res.arrayBuffer());
        await fs.writeFile(path.join(OUT, `${entry.id}.jpg`), buf);
        out.push({
            id: entry.id,
            file: `${entry.id}.jpg`,
            title: page.title.replace(/^File:/, ''),
            author: stripHtml(em.Artist?.value) || 'Unknown',
            licence,
            licenceUrl: stripHtml(em.LicenseUrl?.value),
            page: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
            width: ii.thumbwidth || ii.width,
            height: ii.thumbheight || ii.height,
            bytes: buf.length,
        });
        console.log('saved', entry.id, licence, buf.length, 'bytes');
    }
    await fs.writeFile(path.join(OUT, 'slides.json'), JSON.stringify(out, null, 2));
    console.log(`wrote ${out.length} slides`);
}

main().catch(e => { console.error(e); process.exit(1); });
