import React from 'react';
import { readLang } from './i18n';
import { buildTag } from './pwa';

/* A route chunk that survives a stale cached shell.
   If the import fails (an old cached index.html pointing at a chunk that no longer exists,
   or a dropped connection mid-load), reload once to pick up the current build. If it fails
   again the boundary below shows a plain message instead of a blank page. */
const RETRY_KEY = 'azu-chunk-retry-at';
const RETRY_WINDOW_MS = 20000;

export function lazyChunk<T extends React.ComponentType<any>>(
    load: () => Promise<{ default: T }>,
): React.LazyExoticComponent<T> {
    return React.lazy(async () => {
        /* ٢٧ ديسمبر: محاولة واحدة كانت بتخلي أي رعشة شبكة أو ملف لسه بيتنشر
           تسدّ الراوت كله. بقى فيه ٣ محاولات متتابعة قبل أي إعادة تحميل. */
        let lastErr: unknown = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
            try { return await load(); }
            catch (e) { lastErr = e; if (attempt < 3) await new Promise((r) => setTimeout(r, 300 * attempt)); }
        }
        return await load().catch((err: unknown) => {
        let last = 0;
        try { last = Number(sessionStorage.getItem(RETRY_KEY) || 0); } catch { /* storage blocked */ }
        if (!Number.isFinite(last) || Date.now() - last > RETRY_WINDOW_MS) {
            try { sessionStorage.setItem(RETRY_KEY, String(Date.now())); } catch { /* storage blocked */ }
            location.reload();
            return new Promise<{ default: T }>(() => { /* the reload replaces this page */ });
        }
        throw err;
        });
    });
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

type BoundaryState = { failed: boolean; stale: boolean; detail: string };

declare const __AZU_LANE__: string;
/* التفاصيل التقنية (اسم الملف، بصمة البناء، مكدّس المكوّنات) للتجريب بس.
   الطالب مش محتاجها، ووجودها على الحي بيسرّب تفاصيل داخلية وبيشوّش الرسالة. */
const SHOW_INTERNALS = (() => { try { return typeof __AZU_LANE__ === 'string' && __AZU_LANE__ === 'test'; } catch { return false; } })();

/* فشل تحميل حزمة (نسخة قديمة محفوظة على الجهاز) حاجة تانية خالص غير خطأ تشغيل في الكود:
   الأول بيتحل بتحديث الصفحة، والتاني التحديث مش حلّه — الرسالة لازم تفرّق بينهم،
   وإلا الطالب بيفضل يحدّث صفحة سليمة والعيب فيها. */
const STALE_RE = /dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError|Loading chunk \d+ failed/i;
const isStaleError = (err: unknown) => STALE_RE.test(err instanceof Error ? (err.message || err.name) : String(err || ''));

/* ٢٧ ديسمبر: الحاجز بقى بيعرض اسم الملف اللي فشل ونوع الخطأ، عشان أي حالة تانية
   تتشخّص من غير تخمين بدل ما نفضل ندور على السبب. */
function describe(err: unknown): string {
    const raw = err instanceof Error ? (err.message || err.name) : String(err || '');
    const url = (raw.match(/https?:\/\/\S+/) || [''])[0].replace(/[),»\s]+$/, '');
    const kind = isStaleError(err) ? 'فشل تحميل ملف' : (err instanceof Error ? err.name : 'خطأ');
    let tag = 'dev';
    try { tag = buildTag(); } catch { /* صامت */ }
    return [kind, 'build ' + tag, url || raw.slice(0, 160)].filter(Boolean).join(' · ').slice(0, 260);
}

export class ChunkBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
    state: BoundaryState = { failed: false, stale: false, detail: '' };

    static getDerivedStateFromError(error: unknown): BoundaryState { return { failed: true, stale: isStaleError(error), detail: describe(error) }; }

    /* ٢٧ ديسمبر: مكدّس المكوّنات بيقول اسم المكوّن اللي وقع بالظبط. */
    componentDidCatch(error: unknown, info: { componentStack?: string }): void {
        if (!SHOW_INTERNALS) return;
        const first = String(info?.componentStack || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3).join(' < ');
        const stack = (error instanceof Error ? String(error.stack || '') : '').split('\n').slice(0, 2).join(' | ');
        this.setState({ detail: [describe(error), first, stack].filter(Boolean).join(' · ').slice(0, 420) });
    }

    render() {
        if (!this.state.failed) return this.props.children;
        const ar = readLang() === 'ar';
        const stale = this.state.stale;
        return <div className="azu-chunk-fail" role="alert">
            <b>{stale
                ? (ar ? 'الصفحة محتاجة تحديث' : 'This page needs a refresh')
                : (ar ? 'حصل خطأ غير متوقع' : 'Something went wrong')}</b>
            <p>{stale
                ? (ar ? 'النسخة اللي على جهازك قديمة من آخر تحديث للموقع. اضغط الزر وهترجع الصفحة تشتغل.'
                    : 'The copy on your device is older than the site’s latest update. Press the button and the page will work again.')
                : (ar ? 'الصفحة دي ما كملتش. جرّب تحدّثها؛ ولو رجعت نفس الرسالة، ارجع للرئيسية وافتحها تاني، وابعتلنا التفاصيل من «مقترحات» عشان نصلّحها.'
                    : 'This page did not finish loading. Try again; if the same message comes back, go back home and open it again, and send us the details from “Suggestions” so we can fix it.')}</p>
            <button type="button" className="azu-btn azu-btn-primary" onClick={() => { void hardReload(); }}>
                {stale ? (ar ? 'تحديث الصفحة' : 'Reload the page') : (ar ? 'جرّب تاني' : 'Try again')}
            </button>
            {/* لو الزرار العادي ما نفعش: مسار الطوارئ في index.html بيمسح كل حاجة ويعيد التحميل.
                مسار التنضيف الكامل بيظهر في حالة النسخة القديمة بس — مش لما يكون العيب في الكود،
                عشان ما نمسحش بيانات محفوظة من غير سبب. */}
            <p style={{ marginTop: 10 }}>
                {stale ? <>
                    <a className="azu-link" href="?reset=1">{ar ? 'تنضيف كامل وإعادة تحميل' : 'Full reset and reload'}</a>
                    {' · '}
                    <a className="azu-link" href="?reset=2">{ar ? 'تنضيف كامل + مسح البيانات المحفوظة' : 'Full reset + clear saved data'}</a>
                    {' · '}
                </> : null}
                <a className="azu-link" href="./#/">{ar ? 'الرئيسية' : 'Home'}</a>
                {stale ? null : <>{' · '}<a className="azu-link" href="./#/suggestions">{ar ? 'مقترحات' : 'Suggestions'}</a></>}
            </p>
            {SHOW_INTERNALS && this.state.detail ? <small dir="ltr" style={{ display: 'block', marginTop: 8, opacity: 0.55, fontSize: 11 }}>
                {this.state.detail}
            </small> : null}
        </div>;
    }
}
