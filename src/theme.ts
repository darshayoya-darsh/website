/* Colour modes.
   The owner asked for three modes the student can switch between at any moment:
   the palette that was live before tonight (old), the middle one (mid),
   and the logo-only one (new). Light (old) is the default for a new visitor,
   whatever the operating system prefers, and the student's own choice sticks
   across visits: it lives in localStorage. */
export type ThemeMode = 'old' | 'mid' | 'new';

const KEY = 'azu-theme';
const CLASSES: Record<ThemeMode, string> = { old: 'pal-old', mid: 'pal-mid', new: 'pal-new' };

export function readTheme(): ThemeMode {
    try {
        const v = localStorage.getItem(KEY);
        if (v === 'old' || v === 'mid' || v === 'new') return v;
    } catch { /* storage blocked */ }
    return 'old';
}

export function applyTheme(mode: ThemeMode): void {
    const el = document.documentElement;
    Object.values(CLASSES).forEach((c) => el.classList.remove(c));
    el.classList.add(CLASSES[mode]);
    try { localStorage.setItem(KEY, mode); } catch { /* storage blocked */ }
}

export const THEME_LABELS: Record<ThemeMode, string> = { old: 'Light', mid: 'Mid', new: 'Dark' };
