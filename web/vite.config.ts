import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    base: '/website/',
    plugins: [react()],
    resolve: {
        alias: {
            'pdf-lib': fileURLToPath(new URL('./node_modules/pdf-lib/es/index.js', import.meta.url)),
            '@app/router': fileURLToPath(new URL('./src/router-shim.tsx', import.meta.url)),
        },
    },
    build: { outDir: 'dist' },
});
