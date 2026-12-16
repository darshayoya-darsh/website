// Splits one slide manifest into a small index plus one file per course, so the tools page
// never downloads the whole library to show a list.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'public/slides';
const src = process.argv[2] || 'slides-source/manifest.json';
const raw = JSON.parse(readFileSync(src, 'utf8'));
const slides = Array.isArray(raw) ? raw : (raw.slides || []);
const courses = Array.isArray(raw.courses) ? raw.courses : [];

/* Two slides can carry the same title ("Lymph node" x4), and a list where two rows read the
   same tells the student nothing. Where titles collide we add what actually separates them:
   the stain, else the magnification, else the source image id. The source manifest is left
   untouched; only the served labels change. */
const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const vagueStain = (t) => !t || /^(not stated|stain \(unspecified\)?|unspecified|unknown)$/i.test(String(t).trim());
/* Source data carries a few typos; the served label is the only place we correct them. */
const spelling = (t) => String(t || '').replace(/\bGimsa\b/gi, 'Giemsa');
function sourceTag(s) {
    const f = String(s.file || '');
    let m = f.match(/^phil[_-]?(\d+)/i);
    if (m) return `PHIL ${m[1]}`;
    m = f.match(/^bcc[_-]?(\d+)/i);
    if (m) return `BCC ${m[1]}`;
    m = f.match(/^r([45])-/i);
    if (m) return `R${m[1]}`;
    m = f.match(/^(\d+)\.jpg$/i);
    if (m) return `UDE ${m[1]}`;
    const t = String((s.credit && s.credit.title) || '').replace(/\.(jpg|jpeg|png)$/i, '');
    if (!t) return f.replace(/\.jpg$/i, '');
    return t.length > 26 ? `${t.slice(0, 26).trim()}…` : t;
}
/* What separates two slides that share a title, in the order the owner asked for: the stain,
   then the magnification, then the source image. Anything that just repeats the title is
   skipped, because it separates nothing. */
function pickTag(s, lang) {
    const title = norm(s.titleEn);
    const repeats = (t) => {
        const n = norm(t);
        return !n || n.includes(title) || title.includes(n);
    };
    const stain = spelling(lang === 'ar' ? (s.stainAr || s.stainEn) : s.stainEn);
    const mag = String(s.titleEn || '').match(/\b(\d{1,3})\s*[x×]\b/i);
    const author = String((s.credit && s.credit.author) || '').trim();
    const size = s.w && s.h ? `${s.w}×${s.h}` : '';
    const options = [stain, mag ? `${mag[1]}x` : '', sourceTag(s), author.length < 30 ? author : '', size];
    for (const o of options) {
        if (vagueStain(o) || repeats(o)) continue;
        return o;
    }
    return sourceTag(s) || size || 'copy';
}
const groups = new Map();
for (const s of slides) {
    const k = norm(s.titleEn);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
}
let renamed = 0;
for (const list of groups.values()) {
    if (list.length < 2) continue;
    const seen = new Map();
    for (const s of list) {
        let tag = pickTag(s, 'en');
        let tagAr = vagueStain(s.stainEn) ? tag : (s.stainAr || tag);
        let key = norm(tag);
        let n = seen.get(key) || 0;
        seen.set(key, n + 1);
        if (n) {
            const arDigit = '٠١٢٣٤٥٦٧٨٩';
            tag = `${tag} (${n + 1})`;
            tagAr = `${tagAr} (نسخة ${String(n + 1).split('').map((d) => arDigit[+d]).join('')})`;
        }
        s.titleEn = spelling(`${String(s.titleEn).trim()} — ${tag}`);
        s.titleAr = spelling(`${String(s.titleAr || s.titleEn).trim()} — ${tagAr}`);
        renamed += 1;
    }
}
console.log('disambiguated %d slides in %d repeated title groups', renamed, [...groups.values()].filter((l) => l.length > 1).length);

const byCourse = new Map();
for (const s of slides) {
    const c = s.course || 'other';
    if (!byCourse.has(c)) byCourse.set(c, []);
    byCourse.get(c).push(s);
}

const courseRows = [];
for (const [id, list] of byCourse) {
    const meta = courses.find((c) => c.id === id) || { id, en: id, ar: id };
    const file = `course-${id}.json`;
    writeFileSync(join(dir, file), JSON.stringify({ course: meta, slides: list }));
    courseRows.push({ id, en: meta.en, ar: meta.ar, count: list.length, file });
}

const index = {
    version: 2,
    total: slides.length,
    courses: courseRows,
    /* Only what the list, the search and the counter need. */
    slides: slides.map((s) => ({
        id: s.id,
        course: s.course || 'other',
        titleEn: s.titleEn || '',
        titleAr: s.titleAr || '',
        stainEn: s.stainEn || '',
        stainAr: s.stainAr || '',
        hasSpots: !!(s.spots && s.spots.length),
    })),
};
writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
console.log('index: %d slides, %d courses', slides.length, courseRows.length);
for (const c of courseRows) console.log('  %s: %d', c.id, c.count);
