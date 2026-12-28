import React from 'react';
import { fetchContent } from './contentUrl';
import { SUPA_URL, SUPA_KEY } from './auth';
import { CONTACT_EMAIL } from './data';
import type { Lang } from './i18n';
import { RESOURCES, RESEARCH_INDEX, KIND_LABEL, discAr, type Resource } from './research';
import { readCache, writeCache, clearCache } from './cache';

/* Site content edited from the admin panel (tables site_content, site_switches,
   program_settings, site_faq). Reads are public to signed-in members; anything the
   database does not have falls back to the built-in value below, so the site looks
   exactly the same until someone edits it. */

export type ProgCfg = {
    is_open: boolean | null; hours?: string; lang?: string; duration?: string;
    about?: string; hTitle?: string; hText?: string;
    why?: string[]; careers?: string[]; gains?: string[];
};
export type ResRow = {
    id: string; pos: number; name: string; ar: string; url: string;
    kind: Resource['kind']; access: Resource['access']; level: Resource['level'];
    disc: string[]; about: string; uses: string[]; note: string | null;
};
export type LabSim = {
    id: number; pos: number; section_id: string; sub_id: string; topic: string;
    kind: 'phet' | 'fendt' | 'ray' | 'link'; sim_id: string | null; label: string;
    url: string | null; source: string | null;
};
export type FaqItem = { q: string; a: string };
export type DictRow = { id: number; pos: number; en: string; ar: string; def: string; subject: string; area: string; linkable?: boolean };
export type SiteState = {
    text: Record<string, string>;
    off: Record<string, boolean>;
    prog: Record<string, ProgCfg>;
    faq: (FaqItem & { lang: string })[] | null;
    /* true when the site_faq read itself failed, so "no rows" and "could not read" stay apart */
    faqErr: boolean;
    lab: LabSim[];
    res: ResRow[];
    dict: DictRow[];
    eln: Record<number, string>;
    ready: boolean;
};

export type TextDef = { key: string; label: string; ar?: string; def: string; max: number; multi?: boolean; url?: boolean; hint?: string; hintAr?: string };

/* Editable site text. Keep these keys in sync with the panel and the DB regex
   ^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$ */
export const SITE_TEXT: TextDef[] = [
    { key: 'contact.email', label: 'Contact email', ar: 'إيميل التواصل', def: CONTACT_EMAIL, max: 120, hint: 'The address that messages from the Contact us page are sent to.', hintAr: 'العنوان اللي بتوصل عليه رسايل صفحة تواصل معنا.' },
    { key: 'contact.whatsapp', label: 'WhatsApp number', ar: 'رقم واتساب', def: '201225728551', max: 20, hint: 'Digits only in international format, for example 201225728551. Leave it empty to hide the line.', hintAr: 'أرقام بس بالصيغة الدولية، مثل 201225728551. سيبه فاضي عشان تخفي السطر.' },
    { key: 'contact.whatsapp_label', label: 'WhatsApp number as displayed', ar: 'رقم واتساب زي ما بيظهر', def: '+20 122 572 8551', max: 40 },
    { key: 'contact.facebook', label: 'Facebook page link', ar: 'لينك صفحة فيسبوك', def: 'https://www.facebook.com/da.r.sh.415963/', max: 300, url: true },
    { key: 'contact.facebook_label', label: 'Facebook link as displayed', ar: 'لينك فيسبوك زي ما بيظهر', def: 'facebook.com/da.r.sh.415963', max: 80 },
    { key: 'contact.note', label: 'Note at the bottom of the Contact page', ar: 'ملاحظة تحت صفحة التواصل', def: '', max: 500, multi: true, hint: 'Optional. It appears under the contact details, for example reply times.', hintAr: 'اختياري. بتظهر تحت بيانات التواصل، مثل مواعيد الرد.' },
    { key: 'footer.rights', label: 'Copyright line in the footer', ar: 'سطر حقوق النشر في الفوتر', def: '© 2026 AZU Science Team', max: 120 },
];

export type SwitchDef = { key: string; label: string; ar?: string; def: boolean; where: string; whereAr?: string };
export const SITE_SWITCHES: SwitchDef[] = [
    { key: 'community', label: 'Community', ar: 'المجتمع', def: true, where: 'the /community page and the Community link in the menu', whereAr: 'صفحة المجتمع ولينك المجتمع في القائمة' },
    { key: 'opportunities', label: 'Opportunities', ar: 'الفرص', def: true, where: 'the /opportunities page and the Opportunities link', whereAr: 'صفحة الفرص ولينك الفرص' },
    { key: 'experiences', label: 'Experiences', ar: 'التجارب', def: true, where: 'the /experiences page and the Experiences link', whereAr: 'صفحة التجارب ولينك التجارب' },
    { key: 'lab', label: 'Virtual lab', ar: 'المعمل الافتراضي', def: true, where: 'the /tools/lab page', whereAr: 'صفحة المعمل في الأدوات' },
    { key: 'activities', label: 'Activities', ar: 'الأنشطة', def: true, where: 'the /activities page and the Activities link', whereAr: 'صفحة الأنشطة ولينك الأنشطة' },
    { key: 'alumni', label: 'Alumni', ar: 'الخريجين', def: true, where: 'the /alumni page and the Alumni link', whereAr: 'صفحة الخريجين ولينك الخريجين' },
];

export const textDef = (key: string): TextDef => SITE_TEXT.find((t) => t.key === key) || { key, label: key, def: '', max: 4000 };

const EMPTY: SiteState = { text: {}, off: {}, prog: {}, faq: null, faqErr: false, lab: [], res: [], dict: [], eln: {}, ready: true };

let cache: SiteState = EMPTY;
let loaded = false;
let inflight: Promise<SiteState> | null = null;
const listeners = new Set<(s: SiteState) => void>();

function parse(rows: {
    text: { key: string; value: string }[];
    sw: { key: string; enabled: boolean }[];
    prog: {
        program_id: string; is_open: boolean | null; hours: string | null; lang: string | null; duration: string | null;
        about: string | null; highlight_title: string | null; highlight_text: string | null;
        why: string[] | null; careers: string[] | null; gains: string[] | null;
    }[];
    faq: { q: string; a: string; lang: string }[];
    faqErr?: boolean;
    lab: LabSim[];
    res: ResRow[];
    dict: DictRow[];
    eln: { z: number; ar: string }[];
}): SiteState {
    const text: Record<string, string> = {};
    for (const r of Array.isArray(rows.text) ? rows.text : []) if (r && typeof r.key === 'string') text[r.key] = r.value ?? '';
    const off: Record<string, boolean> = {};
    for (const r of Array.isArray(rows.sw) ? rows.sw : []) if (r && typeof r.key === 'string') off[r.key] = r.enabled !== false;
    const prog: Record<string, ProgCfg> = {};
    for (const r of Array.isArray(rows.prog) ? rows.prog : []) {
        if (!r || typeof r.program_id !== 'string') continue;
        const arr = (v: unknown) => (Array.isArray(v) && v.length ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : undefined);
        prog[r.program_id] = {
            is_open: typeof r.is_open === 'boolean' ? r.is_open : null,
            hours: r.hours || undefined, lang: r.lang || undefined, duration: r.duration || undefined,
            about: r.about || undefined, hTitle: r.highlight_title || undefined, hText: r.highlight_text || undefined,
            why: arr(r.why), careers: arr(r.careers), gains: arr(r.gains),
        };
    }
    const faqRows = Array.isArray(rows.faq) ? rows.faq.filter((f) => f && typeof f.q === 'string' && typeof f.a === 'string') : [];
    const faq = faqRows.length ? faqRows.map((f) => ({ q: f.q, a: f.a, lang: f.lang || 'ar' })) : null;
    const lab = (Array.isArray(rows.lab) ? rows.lab : []).filter((x) => x && typeof x.topic === 'string' && typeof x.label === 'string');
    const res = (Array.isArray(rows.res) ? rows.res : []).filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.disc) && x.disc.length > 0);
    /* research rows published from the panel join the built-in list, so every page that
       already reads RESOURCES (library, discipline pages, search) shows them. */
    for (const r of res) {
        if (RESOURCES.some((x) => x.id === r.id)) continue;
        RESOURCES.push({
            id: r.id, name: r.name, ar: r.ar, url: r.url, kind: r.kind, access: r.access, level: r.level,
            disc: r.disc, about: r.about, uses: Array.isArray(r.uses) ? r.uses : [], note: r.note || undefined,
        });
        RESEARCH_INDEX.push({
            id: `res-${r.id}`, title: r.name,
            sub: [r.ar, KIND_LABEL[r.kind]?.ar || '', r.disc.map(discAr).join(' · ')].filter(Boolean).join(' — '),
            to: `/research/discipline/${r.disc[0]}`, kind: 'Scientific resource',
        });
    }
    const dict = (Array.isArray(rows.dict) ? rows.dict : []).filter((x) => x && typeof x.en === 'string' && typeof x.def === 'string');
    const eln: Record<number, string> = {};
    for (const r of Array.isArray(rows.eln) ? rows.eln : []) if (r && typeof r.z === 'number' && typeof r.ar === 'string' && r.ar.trim()) eln[r.z] = r.ar;
    return { text, off, prog, faq, faqErr: !!rows.faqErr, lab, res, dict, eln, ready: true };
}

/* كاش ١٠ دقايق للجداول العامة (نصوص الموقع، المفاتيح، إعدادات البرامج، الأسئلة،
   المعمل، المصادر، القاموس، أسماء العناصر): نفس الرد لكل طالب، و٨ رحلات شبكة مع
   كل تحميل. الأدمن بيمسحه بعد أي تعديل (resetSite). */
const SITE_CACHE = 'site';
type RawSite = { text: unknown[]; sw: unknown[]; prog: unknown[]; faq: unknown[]; lab: unknown[]; res: unknown[]; dict: unknown[]; eln: unknown[] };

export function loadSite(): Promise<SiteState> {
    if (inflight) return inflight;
    const saved = readCache<RawSite>(SITE_CACHE);
    if (saved) {
        try {
            cache = parse(saved.v as Parameters<typeof parse>[0]);
            loaded = true;
            return Promise.resolve(cache);
        } catch { /* نسخة قديمة أو تالفة: بنقرأ من الشبكة */ }
    }
    inflight = fetchStaticBundle().then((s) => {
        if (s) { cache = s; loaded = true; listeners.forEach((fn) => fn(cache)); return s; }
        inflight = null;
        return fetchSite();
    });
    return inflight;
}

/* الحزمة الثابتة: نفس الثمانية جداول في ملف واحد على كاش الشبكة (content/site-bundle.json).
   بتتحمّل مرة واحدة وبتتخزن في المتصفح بنفس كاش العشر دقايق. لو الملف مش موجود أو تالف،
   بنرجع للطريقة القديمة (٨ طلبات على قاعدة البيانات) — يعني الفشل مش بيمنع المحتوى. */
async function fetchStaticBundle(): Promise<SiteState | null> {
    try {
        const j = await fetchContent<{ v: number; text?: unknown[]; sw?: unknown[]; prog?: unknown[]; faq?: unknown[]; lab?: unknown[]; res?: unknown[]; dict?: unknown[]; eln?: unknown[] }>('site-bundle');
        if (!j) return null;
        if (!j || j.v !== 1 || !Array.isArray(j.text) || !Array.isArray(j.prog)) return null;
        const parsed = parse({ text: j.text, sw: j.sw || [], prog: j.prog, faq: j.faq || [], faqErr: false, lab: j.lab || [], res: j.res || [], dict: j.dict || [], eln: j.eln || [] } as Parameters<typeof parse>[0]);
        writeCache<RawSite>(SITE_CACHE, { text: j.text, sw: j.sw || [], prog: j.prog, faq: j.faq || [], lab: j.lab || [], res: j.res || [], dict: j.dict || [], eln: j.eln || [] });
        return parsed;
    } catch { return null; }
}

function fetchSite(): Promise<SiteState> {
    const bad = new Set<string>();
    const get = (path: string) => fetch(`${SUPA_URL}/rest/v1/${path}`, { headers: { apikey: SUPA_KEY } })
        .then((r) => (r.ok ? r.json() : (bad.add(path.split('?')[0]), [])))
        .catch(() => (bad.add(path.split('?')[0]), []));
    inflight = Promise.all([
        get('site_content?select=key,value&limit=300'),
        get('site_switches?select=key,enabled&limit=50'),
        get('program_settings?select=program_id,is_open,hours,lang,duration,about,highlight_title,highlight_text,why,careers,gains&limit=300'),
        get('site_faq?select=q,a,lang&status=eq.live&order=pos.asc,id.asc&limit=200'),
        get('lab_sims?select=id,pos,section_id,sub_id,topic,kind,sim_id,label,url,source&status=eq.live&order=section_id.asc,pos.asc,id.asc&limit=300'),
        get('research_resources?select=id,pos,name,ar,url,kind,access,level,disc,about,uses,note&status=eq.live&order=pos.asc,id.asc&limit=300'),
        get('site_dict?select=id,pos,en,ar,def,subject,area,linkable&status=eq.live&order=pos.asc,id.asc&limit=600'),
        get('el_names?select=z,ar&status=eq.live&limit=200'),
    ]).then(([text, sw, prog, faq, lab, res, dict, eln]) => {
        cache = parse({ text, sw, prog, faq, faqErr: bad.has('site_faq'), lab, res, dict, eln });
        loaded = true;
        /* بنخزّن بس لو كل الجداول اتقرأت: قراءة فاشلة متتحفظش عشان ماتجمّدش الفراغ ١٠ دقايق. */
        if (!bad.size) writeCache<RawSite>(SITE_CACHE, { text, sw, prog, faq, lab, res, dict, eln });
        listeners.forEach((fn) => fn(cache));
        return cache;
    }).catch(() => { loaded = true; return cache; });
    return inflight;
}

/* Drop the cached copy so the panel (or a fresh page) reads the new values. */
export function resetSite(): void {
    cache = EMPTY; loaded = false; inflight = null;
    clearCache(SITE_CACHE);
    listeners.forEach((fn) => fn(cache));
}

export function useSite(): SiteState {
    const [s, setS] = React.useState<SiteState>(cache);
    React.useEffect(() => {
        let live = true;
        listeners.add(setS);
        if (!loaded) loadSite().then((v) => { if (live) setS(v); });
        else setS(cache);
        return () => { live = false; listeners.delete(setS); };
    }, []);
    return s;
}

/* Effective text: the published value when it exists, otherwise the built-in default. */
export const siteText = (s: SiteState, key: string, fallback?: string): string => {
    const v = s.text[key];
    return v === undefined ? (fallback !== undefined ? fallback : textDef(key).def) : v;
};

export const switchOn = (s: SiteState, key: string): boolean => {
    const v = s.off[key];
    return v === undefined ? (SITE_SWITCHES.find((x) => x.key === key)?.def ?? true) : v;
};

export const progCfg = (s: SiteState, id: string): ProgCfg | undefined => s.prog[id];

/* Per-language seed marker written by the migration that fills a table:
   seed.news.<lang> and seed.faq.<lang> hold the date that language was seeded.
   Before the marker exists the built-in content is the source; once it exists the
   table is the only source, so content withdrawn there never comes back from code. */
const seedMark = (s: SiteState, table: 'news' | 'faq', lang: string): boolean =>
    !!(s.text[`seed.${table}.${lang}`] || '').trim();

export const newsSeeded = (s: SiteState, lang: string): boolean => seedMark(s, 'news', lang);
export const faqSeeded = (s: SiteState, lang: string): boolean => seedMark(s, 'faq', lang);

export type FaqView = { items: FaqItem[]; state: 'builtin' | 'live' | 'empty' | 'error' };

/* FAQ list for one language.
   - not seeded yet: the built-in list for that language (panel rows for it, if any)
   - seeded: the panel rows are the only source; none published means the questions
     were withdrawn, and a failed read says so instead of showing withdrawn ones. */
export function faqView(s: SiteState, fixed: FaqItem[], lang: Lang = 'ar'): FaqView {
    const rows = (s.faq || []).filter((f) => (f.lang || 'ar') === lang).map(({ q, a }) => ({ q, a }));
    if (!faqSeeded(s, lang)) return { items: rows.length ? rows : fixed, state: 'builtin' };
    if (s.faqErr) return { items: [], state: 'error' };
    return rows.length ? { items: rows, state: 'live' } : { items: [], state: 'empty' };
}

export const faqList = (s: SiteState, fixed: FaqItem[], lang: Lang = 'ar'): FaqItem[] => faqView(s, fixed, lang).items;
