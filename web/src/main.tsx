import React from 'react';

import { applyTheme, readTheme, type ThemeMode } from '../../src/theme';

/* Colour mode: the saved one for this tab, or ?pal=old|mid|new on the URL (screenshots). */
{
    const _p = new URLSearchParams(location.search).get('pal') || '';
    const MAP: Record<string, ThemeMode> = { old: 'old', mid: 'mid', b: 'mid', new: 'new', c: 'new', a: 'mid' };
    applyTheme(MAP[_p] || readTheme());
}
import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from '../../src/pwa';
import { InstallPrompt, OfflineBanner } from '../../src/InstallPrompt';
import { HashRouter } from 'react-router-dom';
import '../../src/arValidation';
import { App } from '../../src/App';
import '../../src/style.css';
import './web.css';

createRoot(document.getElementById('root')!).render(
    <HashRouter>
        <App />
    </HashRouter>
);

/* بند PWA: service worker + دعوة التثبيت (جذر React منفصل عشان مانلمسش شجرة التطبيق). */
registerServiceWorker();
{
    const host = document.createElement('div');
    host.id = 'azu-install-host';
    document.body.appendChild(host);
    createRoot(host).render(<><OfflineBanner /><InstallPrompt /></>);
}
