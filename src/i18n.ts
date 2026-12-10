/* One translation layer for the whole site.
   - Every user-facing string comes from strings.ts through t().
   - The language lives on the device (localStorage) and, once signed in,
     on the account too, so it follows the student between phone and laptop.
   - Arabic switches the document to RTL; numbers, code and Latin terms keep
     their own direction through the [dir=ltr] islands in the CSS. */
import React from 'react';
import { STRINGS } from './strings';
import { setLabelLang, yearLabel, termLabel } from './labels';
export { yearLabel, termLabel };

export type Lang = 'en' | 'ar';
const KEY = 'azu-lang';
const listeners = new Set<() => void>();

let lang: Lang = 'en';
try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'ar') lang = v;
} catch { /* storage blocked */ }

export function readLang(): Lang { return lang; }

/* Dates and numbers follow the interface language, admin screens included.
   Arabic gets Arabic month and day names with Western digits, which is what
   the rest of the site already shows. */
export function dateLoc(): string { return readLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'; }
export function numLoc(): string { return readLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'; }

/* Put the stored choice on <html> before the first paint, so a returning
   Arabic reader never sees the page flash left-to-right. */
try {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === 'ar' ? 'rtl' : 'ltr';
    setLabelLang(lang);
} catch { /* no document */ }

export function applyLang(next: Lang): void {
    lang = next;
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked */ }
    const el = document.documentElement;
    el.lang = next;
    el.dir = next === 'ar' ? 'rtl' : 'ltr';
    setLabelLang(next);
    listeners.forEach((f) => f());
}

export function useLang(): Lang {
    return React.useSyncExternalStore(
        (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
        () => lang,
    );
}

/* Set the language without touching storage (used when the account value arrives). */
export function setLangSilent(next: Lang): void {
    if (next === lang) return;
    lang = next;
    setLabelLang(next);
    const el = document.documentElement;
    el.lang = next;
    el.dir = next === 'ar' ? 'rtl' : 'ltr';
    listeners.forEach((f) => f());
}


/* t() reads the language that is active right now; a component re-renders because it
   calls useLang(). {name} placeholders are filled from vars. */
export function t(key: string, vars?: Record<string, string | number>): string {
    const row = STRINGS[key];
    let out = row ? (row[lang] || row.en) : key;
    if (vars) for (const k of Object.keys(vars)) out = out.split(`{${k}}`).join(String(vars[k]));
    return out;
}

export function useT(): (key: string, vars?: Record<string, string | number>) => string {
    useLang();
    return t;
}
