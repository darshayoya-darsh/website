/* Counts that read properly in both languages.
 *
 * English needs one form for 1 and another for everything else; Arabic needs four
 * (1, 2, 3-10, 11+). A count glued to a fixed noun ("3 file(s)", "٣ ملف") reads
 * wrong in both, so every count on the site goes through here.
 *
 * Each form is a template: {n} is replaced with the number.
 */
import { currentLang } from './labels';

export type NumFmt = (n: number) => string;
export interface PluralEn { one: string; other: string }
export interface PluralAr { zero?: string; one: string; two: string; few: string; many: string }

export function plural(n: number, en: PluralEn, ar: PluralAr, fmt: NumFmt = (x) => String(x)): string {
    const fill = (t: string) => t.replace(/\{n\}/g, fmt(n));
    if (currentLang() !== 'ar') return fill(n === 1 ? en.one : en.other);
    if (n === 0 && ar.zero) return fill(ar.zero);
    if (n === 1) return fill(ar.one);
    if (n === 2) return fill(ar.two);
    if (n >= 3 && n <= 10) return fill(ar.few);
    return fill(ar.many);
}
