import React from 'react';

import { applyTheme, readTheme, type ThemeMode } from '../../src/theme';

/* Colour mode: the saved one for this tab, or ?pal=old|mid|new on the URL (screenshots). */
{
    const _p = new URLSearchParams(location.search).get('pal') || '';
    const MAP: Record<string, ThemeMode> = { old: 'old', mid: 'mid', b: 'mid', new: 'new', c: 'new', a: 'mid' };
    applyTheme(MAP[_p] || readTheme());
}
import { createRoot } from 'react-dom/client';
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
