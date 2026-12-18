import React from 'react';
import { useLocation } from '@app/router';
import { useSite, siteText } from './siteStore';

export function RightsLine() {
    const site = useSite();
    return <span>{siteText(site, 'footer.rights')}</span>;
}

/* Each page gets its own tab title, taken from the page's h1 (R6). */
const SITE_TITLE = 'AZU Science';
export function useRouteTitle() {
    React.useEffect(() => {
        let t: number | undefined;
        const apply = () => {
            window.clearTimeout(t);
            t = window.setTimeout(() => {
                const h = document.querySelector('main h1, h1');
                const txt = h && (h.textContent || '').replace(/\s+/g, ' ').trim();
                if (document.title.includes('·') && /^\d/.test(document.title)) return; // Planner timer owns the title
                document.title = txt && txt !== SITE_TITLE ? `${txt} | ${SITE_TITLE}` : `${SITE_TITLE} | Student platform for the Faculty of Science, Al-Azhar University`;
            }, 120);
        };
        apply();
        window.addEventListener('hashchange', apply);
        window.addEventListener('popstate', apply);
        const mo = new MutationObserver(apply);
        mo.observe(document.body, { childList: true, subtree: true });
        return () => { window.clearTimeout(t); window.removeEventListener('hashchange', apply); window.removeEventListener('popstate', apply); mo.disconnect(); };
    }, []);
}

/* Every route change starts at the top of the page. Without this the previous
   page's scroll offset carries over, so opening a page from a scrolled position
   lands the user in the footer with an empty screen above. */
export function ScrollToTop() {
    const { pathname } = useLocation();
    React.useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return null;
}
