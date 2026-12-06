/* Colour modes.
   The owner asked for three modes the student can switch between at any moment:
   the palette that was live before tonight (old), the middle one (mid, the default),
   and the logo-only one (new). The choice is NOT stored across visits: a new visit
   starts at mid again. It lives in sessionStorage so it survives moving between pages
   inside the same tab and is gone when the tab closes. */
export type ThemeMode = 'old' | 'mid' | 'new';

const KEY = 'azu-theme';
const CLASSES: Record<ThemeMode, string> = { old: 'pal-old', mid: 'pal-mid', new: 'pal-new' };

export function readTheme(): ThemeMode {
    try {
        const v = sessionStorage.getItem(KEY);
        if (v === 'old' || v === 'mid' || v === 'new') return v;
    } catch { /* storage blocked */ }
    return 'mid';
}

export function applyTheme(mode: ThemeMode): void {
    const el = document.documentElement;
    Object.values(CLASSES).forEach((c) => el.classList.remove(c));
    el.classList.add(CLASSES[mode]);
    try { sessionStorage.setItem(KEY, mode); } catch { /* storage blocked */ }
}

export const THEME_LABELS: Record<ThemeMode, string> = { old: 'Light', mid: 'Mid', new: 'Dark' };
