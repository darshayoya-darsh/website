/* Language-aware labels that must not drag React into modules the build
   bundles on their own (data.ts is imported by the SEO page generator).
   i18n.ts sets the language here whenever it changes. */
import { STRINGS } from './strings';

let lang: 'en' | 'ar' = 'en';

export function setLabelLang(next: 'en' | 'ar'): void { lang = next; }

/* The language the interface is in right now, for anything that has to format
   (dates, times) and cannot use pickLang on a fixed string. */
export function currentLang(): 'en' | 'ar' { return lang; }

function pick(key: string, fallback: string): string {
    const row = STRINGS[key];
    return row ? (row[lang] || row.en) : fallback;
}

export function yearLabel(n: number): string { return pick(`year.${n}`, String(n)); }
export function termLabel(n: number): string { return pick(`term.${n}`, String(n)); }

export function cityLabel(city: string): string {
    const key = city === 'Cairo' ? 'city.cairo' : city === 'Assiut' ? 'city.assiut' : '';
    return key ? pick(key, city) : city;
}

/* Pick the Arabic variant of a content string when the site is in Arabic and
   the Arabic text exists; otherwise the English source stands. */
export function pickLang(en: string, ar?: string | null): string {
    return lang === 'ar' && ar ? ar : en;
}

export function pickList(en: string[], ar?: string[] | null): string[] {
    return lang === 'ar' && ar && ar.length === en.length ? ar : en;
}

/* Programme facts come from the data as English strings ("138 credit hours",
   "English"). In Arabic they print as Arabic, with the number kept Latin so it
   reads as a number. */
export function hoursLabel(v?: string): string {
    if (!v) return '';
    if (lang !== 'ar') return v;
    const n = v.replace(/[^\d]/g, '');
    return n ? `${n} ساعة معتمدة` : v;
}
export function langLabel(v?: string): string {
    if (!v) return '';
    if (lang !== 'ar') return v;
    if (/english/i.test(v)) return 'الإنجليزية';
    if (/arabic/i.test(v)) return 'العربية';
    return v;
}
