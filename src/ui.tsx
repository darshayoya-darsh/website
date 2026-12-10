import React from 'react';
import { Link } from '@app/router';

/* ---------- Viewport sync ----------
   Tracks the scroll position and window height and fires 'azu-vp'. */
export const vp = { top: 0, height: 900 };
if (typeof window !== 'undefined') {
    window.addEventListener('scroll', () => {
        vp.top = window.scrollY;
        vp.height = window.innerHeight;
        window.dispatchEvent(new CustomEvent('azu-vp'));
    }, { passive: true });
}

export function onVp(cb: () => void) {
    const h = () => cb();
    window.addEventListener('azu-vp', h);
    cb();
    return () => window.removeEventListener('azu-vp', h);
}

export function inView(el: HTMLElement, lead = 0.92) {
    const r = el.getBoundingClientRect();
    return r.top < vp.top + vp.height * lead && r.bottom > vp.top - 60;
}

/* ---------- Scroll reveal ---------- */

export function Reveal({ className = '', stagger = false, children }: { className?: string; stagger?: boolean; children: React.ReactNode }) {
    const ref = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const show = () => el.classList.add('is-in');
        const off = onVp(() => { if (inView(el)) show(); });
        const fallback = window.setTimeout(show, 8000);
        return () => { off(); window.clearTimeout(fallback); };
    }, []);
    return <div ref={ref} className={`azu-reveal${stagger ? ' azu-stagger' : ''}${className ? ' ' + className : ''}`}>{children}</div>;
}

/* ---------- Breadcrumb ---------- */

export function Crumb({ items }: { items: { label: string; to?: string }[] }) {
    /* On narrow screens only the last two levels stay; the rest collapse into "…" so the trail
       never breaks into three lines of leading slashes. The full trail stays in the DOM for screen readers. */
    const collapse = items.length > 3;
    return <nav className="azu-crumb" aria-label="Breadcrumb">
        {collapse && <span className="azu-crumb-more" aria-hidden="true">…</span>}
        {items.map((item, i) => <span key={i} className={collapse && i < items.length - 2 ? 'azu-crumb-item azu-crumb-old' : 'azu-crumb-item'}>
            {i > 0 && <span className="azu-crumb-sep">/</span>}
            {item.to ? <Link to={item.to}>{item.label}</Link> : <span className="azu-crumb-here">{item.label}</span>}
        </span>)}
    </nav>;
}
