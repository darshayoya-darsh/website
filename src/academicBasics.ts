import { t } from './i18n';

export interface Acad { faculty: string; category: 'basic' | 'special'; dept: string; year: string; track: string;
    /* A graduate is asked for the year they finished, not the year they are in. The study
       year stays 4 for them so the bylaw gives the track they graduated from. */
    gradYear?: string; }
export const EMPTY_ACAD: Acad = { faculty: '', category: 'basic', dept: '', year: '', track: '', gradYear: '' };

/* Faculty, department and year are the rule for the data gate and for sign-up.
   The track is a choice inside the department and is never required. */
export function acadCoreError(a: Acad): string {
    if (!a.faculty) return t('gate.err.faculty');
    if (!a.dept) return t('gate.err.dept');
    if (!a.year) return t('gate.err.year');
    return '';
}
/* True when a saved profile has everything the gate needs. */
export function profileComplete(u: { faculty?: string | null; department?: string | null; year?: number | null; track?: string | null }): boolean {
    /* Faculty, department and year are the gate. The track is a choice inside the
       department and stays optional, so a student who has not picked one is not shut out. */
    return !!(u.faculty && u.department && u.year);
}

export const PENDING_KEY = 'azu_pending_profile';

export function savePending(email: string, a: Acad) {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify({ email: email.toLowerCase(), a })); } catch { /* private mode */ }
}
export function takePending(email: string): Acad | null {
    try {
        const raw = localStorage.getItem(PENDING_KEY);
        if (!raw) return null;
        const p = JSON.parse(raw) as { email: string; a: Acad };
        return p.email === email.toLowerCase() ? p.a : null;
    } catch { return null; }
}
export function clearPending() { try { localStorage.removeItem(PENDING_KEY); } catch { /* ignore */ } }
