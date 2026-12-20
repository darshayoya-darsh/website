import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { courseCatalog } from './scripts/courseCatalog.mjs';
import { guestStyles } from './scripts/guestStyles.mjs';

/* A short build id shown in the tools footer, so a report can name the build it came from. */
function buildId(): string {
    if (process.env.AZU_BUILD) return process.env.AZU_BUILD;
    try {
        return execSync('git rev-parse --short HEAD', { cwd: fileURLToPath(new URL('.', import.meta.url)) }).toString().trim();
    } catch {
        return 'dev';
    }
}

const testPath = (process.env.AZU_BASE || '').includes('/test/');
const lane = process.env.AZU_LANE || 'live';
if (testPath !== (lane === 'test')) throw new Error('The /test/ path must use the test lane, and only the test lane.');
if (testPath && (!process.env.AZU_SUPA_KEY || process.env.AZU_SUPA_URL !== 'https://jmasuuflxbpomzodiyqo.supabase.co' || process.env.VITE_SUPA_URL !== process.env.AZU_SUPA_URL)) {
    throw new Error('The test lane requires the trial project URL, trial public key and a matching CSP origin.');
}

const catalogInput = process.env.AZU_CATALOG_INPUT || '';
if (catalogInput && !testPath) throw new Error('The static course catalog pilot is trial only.');
const catalog = catalogInput ? await courseCatalog(catalogInput) : null;
const base = process.env.AZU_BASE || '/website/';

export default defineConfig({
    base,
    plugins: [guestStyles(), react(), ...(catalog ? [catalog.plugin] : [])],
    resolve: {
        alias: {
            '3dmol': fileURLToPath(new URL('./node_modules/3dmol/build/3Dmol-min.js', import.meta.url)),
            '@google/model-viewer': fileURLToPath(new URL('./node_modules/@google/model-viewer/dist/model-viewer.min.js', import.meta.url)),
            'pdf-lib': fileURLToPath(new URL('./node_modules/pdf-lib/es/index.js', import.meta.url)),
            'pptxgenjs': fileURLToPath(new URL('./node_modules/pptxgenjs/dist/pptxgen.es.js', import.meta.url)),
            'pdfjs-lib': fileURLToPath(new URL('./node_modules/pdfjs-dist/build/pdf.min.mjs', import.meta.url)),
            '@app/router': fileURLToPath(new URL('./src/router-shim.tsx', import.meta.url)),
        },
    },
    define: {
        __AZU_CATALOG_URL__: JSON.stringify(catalog ? base + catalog.fileName : ''),
        __AZU_LANE__: JSON.stringify(process.env.AZU_LANE || 'live'),
        __AZU_BUILD__: JSON.stringify(buildId()),
        __AZU_SUPA_URL__: JSON.stringify(process.env.AZU_SUPA_URL || ''),
        __AZU_SUPA_KEY__: JSON.stringify(process.env.AZU_SUPA_KEY || ''),
    },
    build: { outDir: 'dist', manifest: true },
});
