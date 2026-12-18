import React from 'react';
import { bylawTracksFor } from './bylaw';
import { DEPARTMENTS, programsFor, FACULTIES } from './data';
import { t, useLang } from './i18n';
import { pickLang, yearLabel, cityLabel } from './labels';

/* Shared academic-data picker: faculty, type, department/program, year, track.
   Used by sign-up and by the complete-your-data gate. Tracks come only from the bylaw. */

export interface Acad { faculty: string; category: 'basic' | 'special'; dept: string; year: string; track: string;
    /* A graduate is asked for the year they finished, not the year they are in. The study
       year stays 4 for them so the bylaw gives the track they graduated from. */
    gradYear?: string; }
export const EMPTY_ACAD: Acad = { faculty: '', category: 'basic', dept: '', year: '', track: '', gradYear: '' };

/* Graduation years offered to a graduate: this year back to 1950. */
const GRAD_YEARS: number[] = Array.from({ length: new Date().getFullYear() - 1949 }, (_, i) => new Date().getFullYear() - i);

export function acadTracks(a: Acad) {
    return a.category === 'basic' && a.dept && a.year ? bylawTracksFor(a.faculty, a.dept, Number(a.year)) : [];
}
/* Faculty, department and year are the rule for the data gate and for sign-up.
   The track is a choice inside the department and is never required. */
export function acadCoreError(a: Acad): string {
    if (!a.faculty) return t('gate.err.faculty');
    if (!a.dept) return t('gate.err.dept');
    if (!a.year) return t('gate.err.year');
    return '';
}
/* Returns an Arabic error for the first missing field, or '' when complete. */
export function acadError(a: Acad): string {
    if (!a.faculty) return t('gate.err.faculty');
    if (!a.dept) return t('gate.err.dept');
    if (!a.year) return t('gate.err.year');
    const tr = acadTracks(a);
    if (tr.length > 0 && !tr.some((x) => x.track === a.track)) return t('gate.err.track');
    return '';
}

export function AcademicFields({ v, set, kind = 'student' }: { v: Acad; set: (a: Acad) => void; kind?: 'student' | 'alumni' }) {
    useLang();
    const alumni = kind === 'alumni';
    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(v.faculty));
    const list = v.category === 'special' ? programsFor(v.faculty) : depts;
    const tr = acadTracks(v);
    return <>
        <label className="azu-field">{t('gate.field.faculty')}
            <select className="azu-input" value={v.faculty} onChange={(e) => set({ ...v, faculty: e.target.value, dept: '', track: '' })}>
                <option value="">{t('gate.choose')}</option>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} - {cityLabel(f.city)}</option>)}
            </select>
        </label>
        <label className="azu-field">{t('gate.field.type')}
            <select className="azu-input" value={v.category} onChange={(e) => set({ ...v, category: e.target.value as 'basic' | 'special', dept: '', track: '' })}>
                <option value="basic">{t('gate.core_department')}</option>
                <option value="special">{t('gate.special_programme')}</option>
            </select>
        </label>
        <label className="azu-field">{v.category === 'special' ? t('gate.field.programme') : t('gate.field.department')}
            <select className="azu-input" value={v.dept} disabled={!v.faculty} onChange={(e) => set({ ...v, dept: e.target.value, track: '' })}>
                <option value="">{v.faculty ? t('gate.choose') : t('gate.choose_faculty_first')}</option>
                {list.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
            </select>
        </label>
        {alumni
            ? <label className="azu-field">{t('gate.field.grad_year')}
                <select className="azu-input" value={v.gradYear || ''} onChange={(e) => set({ ...v, gradYear: e.target.value })}>
                    <option value="">{t('gate.choose')}</option>
                    {GRAD_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
            </label>
            : <label className="azu-field">{t('gate.field.year')}
                <select className="azu-input" value={v.year} onChange={(e) => set({ ...v, year: e.target.value, track: '' })}>
                    <option value="">{t('gate.choose')}</option>
                    {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
                </select>
            </label>}
        {tr.length > 0 && <label className="azu-field">{alumni ? t('gate.field.grad_track') : t('gate.field.track')}
            <select className="azu-input" value={v.track} onChange={(e) => set({ ...v, track: e.target.value })}>
                <option value="">{t('gate.choose')}</option>
                {tr.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
            </select>
        </label>}
    </>;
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

