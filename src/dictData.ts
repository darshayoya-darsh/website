/* Scientific dictionary data. Every definition was written from scratch for this site
   (no copied dictionary). Arabic terms follow common university usage; where Arabic
   textbooks differ, the more widespread term is used. First version: physics and chemistry. */

import { AREAS1, AREAS2 } from './dictH';

export type Subject = 'physics' | 'chemistry' | 'astromet' | 'botany' | 'micro' | 'math' | 'cs' | 'geology' | 'zoology';
export type Term = { en: string; ar: string; def: string; subject: Subject; area: string; rel?: string[]; ex?: string; lat?: string };

export const SUBJECTS: { id: Subject; ar: string; en: string }[] = [
    { id: 'physics', ar: 'الفيزياء', en: 'Physics' },
    { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry' },
    { id: 'astromet', ar: 'الفلك والأرصاد', en: 'Astronomy and meteorology' },
    { id: 'botany', ar: 'النبات', en: 'Botany' },
    { id: 'micro', ar: 'الميكروبيولوجي', en: 'Microbiology' },
    { id: 'math', ar: 'الرياضيات', en: 'Mathematics' },
    { id: 'cs', ar: 'علوم الحاسب', en: 'Computer science' },
    { id: 'geology', ar: 'الجيولوجيا', en: 'Geology' },
    { id: 'zoology', ar: 'الحيوان', en: 'Zoology' },
];

/* Reference sites where a reader can check a term. They are pointers for verification,
   not the source of the definitions (those were written for this site). */
export const VERIFY: { key: string; name: string; url: string }[] = [
    { key: 'chemistry', name: 'IUPAC Gold Book', url: 'https://goldbook.iupac.org/' },
    { key: 'astromet|الأرصاد الجوية', name: 'AMS Glossary of Meteorology', url: 'https://glossary.ametsoc.org/' },
    { key: 'math', name: 'Wolfram MathWorld', url: 'https://mathworld.wolfram.com/' },
    { key: 'cs|البرمجة وهياكل البيانات', name: 'NIST Dictionary of Algorithms and Data Structures', url: 'https://xlinux.nist.gov/dads/' },
    { key: 'botany', name: 'NCBI Bookshelf', url: 'https://www.ncbi.nlm.nih.gov/books/' },
    { key: 'micro', name: 'NCBI Bookshelf', url: 'https://www.ncbi.nlm.nih.gov/books/' },
    { key: 'zoology', name: 'NCBI Bookshelf', url: 'https://www.ncbi.nlm.nih.gov/books/' },
];
export const verifyFor = (t: Term) => VERIFY.find((v) => v.key === `${t.subject}|${t.area}`) || VERIFY.find((v) => v.key === t.subject);

export const AREAS = { ...AREAS1, ...AREAS2 } as Record<Subject, string[]>;

/* Each department is its own chunk, fetched on demand. Extra batches are appended here. */
type Mod = Promise<{ default: Term[] }>;
const LOADERS: Record<Subject, (() => Mod)[]> = {
    physics: [() => import('./dictS_physics'), () => import('./dictX_physics_1')],
    chemistry: [() => import('./dictS_chemistry'), () => import('./dictX_chemistry_1')],
    astromet: [() => import('./dictS_astromet'), () => import('./dictX_astromet_1'), () => import('./dictX_astromet_2')],
    botany: [() => import('./dictS_botany'), () => import('./dictX_botany_1'), () => import('./dictX_botany_2')],
    micro: [() => import('./dictS_micro'), () => import('./dictX_micro_1')],
    math: [() => import('./dictS_math'), () => import('./dictX_math_1')],
    cs: [() => import('./dictS_cs'), () => import('./dictX_cs_1'), () => import('./dictX_cs_2')],
    geology: [() => import('./dictS_geology'), () => import('./dictX_geology_1')],
    zoology: [() => import('./dictS_zoology'), () => import('./dictX_zoology_1')],
};
const cache = new Map<Subject, Promise<Term[]>>();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/* One chunk, up to 3 tries with a short pause. */
const loadChunk = async (f: () => Mod): Promise<Term[]> => {
    let last: unknown;
    for (let i = 0; i < 3; i++) {
        try { return (await f()).default; } catch (e) { last = e; await wait(400 * (i + 1)); }
    }
    throw last;
};
export const loadSubject = (s: Subject): Promise<Term[]> => {
    let p = cache.get(s);
    if (!p) {
        p = Promise.all(LOADERS[s].map(loadChunk)).then((ms) => ms.flat());
        /* A failure is never kept: the next call tries again. */
        p.catch(() => { if (cache.get(s) === p) cache.delete(s); });
        cache.set(s, p);
    }
    return p;
};
