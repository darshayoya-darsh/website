import React from 'react';
import { bylawTracksFor } from './bylaw';
import { DEPARTMENTS, programsFor, FACULTIES, YEAR_NAMES } from './data';
import { t } from './i18n';

/* Shared academic-data picker: faculty, type, department/program, year, track.
   Used by sign-up and by the complete-your-data gate. Tracks come only from the bylaw. */

export interface Acad { faculty: string; category: 'basic' | 'special'; dept: string; year: string; track: string; }
export const EMPTY_ACAD: Acad = { faculty: '', category: 'basic', dept: '', year: '', track: '' };

export function acadTracks(a: Acad) {
    return a.category === 'basic' && a.dept && a.year ? bylawTracksFor(a.faculty, a.dept, Number(a.year)) : [];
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

export function AcademicFields({ v, set }: { v: Acad; set: (a: Acad) => void }) {
    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(v.faculty));
    const list = v.category === 'special' ? programsFor(v.faculty) : depts;
    const tr = acadTracks(v);
    return <>
        <label className="azu-field">{t('gate.field.faculty')}
            <select className="azu-input" value={v.faculty} onChange={(e) => set({ ...v, faculty: e.target.value, dept: '', track: '' })}>
                <option value="">{t('gate.choose')}</option>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} - {f.city}</option>)}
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
                {list.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
            </select>
        </label>
        <label className="azu-field">{t('gate.field.year')}
            <select className="azu-input" value={v.year} onChange={(e) => set({ ...v, year: e.target.value, track: '' })}>
                <option value="">{t('gate.choose')}</option>
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </select>
        </label>
        {tr.length > 0 && <label className="azu-field">{t('gate.field.track')}
            <select className="azu-input" value={v.track} onChange={(e) => set({ ...v, track: e.target.value })}>
                <option value="">{t('gate.choose')}</option>
                {tr.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
            </select>
        </label>}
    </>;
}

/* True when a saved profile has everything the gate needs. */
export function profileComplete(u: { faculty?: string | null; department?: string | null; year?: number | null; track?: string | null }): boolean {
    if (!u.faculty || !u.department || !u.year) return false;
    const isProg = programsFor(u.faculty).some((p) => p.id === u.department);
    const tr = isProg ? [] : bylawTracksFor(u.faculty, u.department, u.year);
    /* One track for the cohort means the profile is already complete: only a real choice needs picking. */
    return tr.length <= 1 || tr.some((t) => t.track === u.track);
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

