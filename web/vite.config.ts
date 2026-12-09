import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    base: process.env.AZU_BASE || '/website/',
    plugins: [react()],
    resolve: {
        alias: {
            '3dmol': fileURLToPath(new URL('./node_modules/3dmol/build/3Dmol-min.js', import.meta.url)),
            '@google/model-viewer': fileURLToPath(new URL('./node_modules/@google/model-viewer/dist/model-viewer.min.js', import.meta.url)),
            'pdf-lib': fileURLToPath(new URL('./node_modules/pdf-lib/es/index.js', import.meta.url)),
            'pdfjs-lib': fileURLToPath(new URL('./node_modules/pdfjs-dist/build/pdf.min.js', import.meta.url)),
            '@app/router': fileURLToPath(new URL('./src/router-shim.tsx', import.meta.url)),
        },
    },
    define: {
        __AZU_LANE__: JSON.stringify(process.env.AZU_LANE || 'live'),
        __AZU_SUPA_URL__: JSON.stringify(process.env.AZU_SUPA_URL || ''),
        __AZU_SUPA_KEY__: JSON.stringify(process.env.AZU_SUPA_KEY || ''),
    },
    build: { outDir: 'dist' },
});
