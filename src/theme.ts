/* Colour modes: Light (old) and Dark (new) only.
   The owner removed the middle mode on 30 Dec. Light stays the default for a new visitor
   whatever the operating system prefers, and the choice still lives in localStorage.
   A stored 'mid' from before the removal falls back to Light and the stored value is
   rewritten, so nobody is left holding a class that no longer exists. */
export type ThemeMode = 'old' | 'new';

const KEY = 'azu-theme';
const CLASSES: Record<ThemeMode, string> = { old: 'pal-old', new: 'pal-new' };
/* pal-mid is still in the stylesheet as dead weight; it has to be stripped explicitly,
   not just never added, or a visitor who already had it keeps the class and the two
   palettes fight over the same tokens. */
const ALL_CLASSES = ['pal-old', 'pal-mid', 'pal-new'];

export function readTheme(): ThemeMode {
    try {
        const v = localStorage.getItem(KEY);
        if (v === 'new') return v;
        if (v === 'mid') {
            try { localStorage.setItem(KEY, 'old'); } catch { /* storage blocked */ }
            return 'old';
        }
    } catch { /* storage blocked */ }
    return 'old';
}

export function applyTheme(mode: ThemeMode): void {
    const el = document.documentElement;
    ALL_CLASSES.forEach((c) => el.classList.remove(c));
    el.classList.add(CLASSES[mode]);
    try { localStorage.setItem(KEY, mode); } catch { /* storage blocked */ }
}

export const THEME_LABELS: Record<ThemeMode, string> = { old: 'Light', new: 'Dark' };
