import React from 'react';

/* Candidate palette: ?pal=a|b|c on the URL. Test lane only. */
{ const _p = new URLSearchParams(location.search).get('pal'); if (_p === 'old' || (_p && _p.length === 1 && 'abc'.includes(_p))) document.documentElement.classList.add('pal-' + _p); }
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
