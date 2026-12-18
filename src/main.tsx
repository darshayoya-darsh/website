import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from '@app/router';
import { App } from './Entry';
import './style.css';

(window as any).__AZU_FILE_ENV__ = true;

import { staleReload } from './reload';

window.addEventListener('vite:preloadError', (e) => { if (staleReload()) e.preventDefault(); });

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);

import './arValidation';
