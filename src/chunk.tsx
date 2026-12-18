import React from 'react';
import { readLang } from './i18n';

/* A route chunk that survives a stale cached shell.
   If the import fails (an old cached index.html pointing at a chunk that no longer exists,
   or a dropped connection mid-load), reload once to pick up the current build. If it fails
   again the boundary below shows a plain message instead of a blank page. */
const RETRY_KEY = 'azu-chunk-retry-at';
const RETRY_WINDOW_MS = 20000;

export function lazyChunk<T extends React.ComponentType<any>>(
    load: () => Promise<{ default: T }>,
): React.LazyExoticComponent<T> {
    return React.lazy(() => load().catch((err: unknown) => {
        let last = 0;
        try { last = Number(sessionStorage.getItem(RETRY_KEY) || 0); } catch { /* storage blocked */ }
        if (!Number.isFinite(last) || Date.now() - last > RETRY_WINDOW_MS) {
            try { sessionStorage.setItem(RETRY_KEY, String(Date.now())); } catch { /* storage blocked */ }
            location.reload();
            return new Promise<{ default: T }>(() => { /* the reload replaces this page */ });
        }
        throw err;
    }));
}

/* A plain reload can land on the same stale shell: the HTTP cache and the running
   service worker can both hand back the old index.html, so the page fails the same way.
   This clears both first, then reloads on a fresh URL, so the button really restores the
   page instead of asking the user to open a new tab. */
async function hardReload(): Promise<void> {
    try {
        if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
        }
    } catch { /* no service worker, or blocked */ }
    try {
        if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
        }
    } catch { /* storage blocked */ }
    try { sessionStorage.removeItem(RETRY_KEY); } catch { /* storage blocked */ }
    const u = new URL(location.href);
    u.searchParams.set('fresh', String(Date.now()));
    location.replace(u.toString());
}

type BoundaryState = { failed: boolean };

export class ChunkBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
    state: BoundaryState = { failed: false };

    static getDerivedStateFromError(): BoundaryState { return { failed: true }; }

    render() {
        if (!this.state.failed) return this.props.children;
        const ar = readLang() === 'ar';
        return <div className="azu-chunk-fail" role="alert">
            <b>{ar ? 'الصفحة محتاجة تحديث' : 'This page needs a refresh'}</b>
            <p>{ar
                ? 'النسخة اللي على جهازك قديمة من آخر تحديث للموقع. اضغط الزر وهترجع الصفحة تشتغل.'
                : 'The copy on your device is older than the site’s latest update. Press the button and the page will work again.'}</p>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => { void hardReload(); }}>
                {ar ? 'تحديث الصفحة' : 'Reload the page'}
            </button>
        </div>;
    }
}
