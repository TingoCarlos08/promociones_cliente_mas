import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rawBase = process.env.VITE_BASE_PATH || '/';
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const apiTarget = process.env.VITE_DEV_API_TARGET || 'http://127.0.0.1:3001';

// Portable para ejecución en raíz (/) o embebido bajo subruta en MIS (ej. /mis/promociones/)
export default defineConfig({
  base: normalizedBase,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      ...(normalizedBase !== '/'
        ? {
            [`${normalizedBase}api`]: {
              target: apiTarget,
              changeOrigin: true,
              rewrite: (path: string) =>
                path.replace(new RegExp(`^${normalizedBase}api`), '/api'),
            },
          }
        : {}),
    },
  },
});
