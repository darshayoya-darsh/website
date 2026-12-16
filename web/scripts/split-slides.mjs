// Splits one slide manifest into a small index plus one file per course, so the tools page
// never downloads the whole library to show a list.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'public/slides';
const src = process.argv[2] || 'slides-source/manifest.json';
const raw = JSON.parse(readFileSync(src, 'utf8'));
const slides = Array.isArray(raw) ? raw : (raw.slides || []);
const courses = Array.isArray(raw.courses) ? raw.courses : [];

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
