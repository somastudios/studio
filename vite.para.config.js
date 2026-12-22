import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// La página del dueño (para/index.html), aparte de la app: pesa una décima parte y abre en un
// momento con datos del celular. No se corre a mano, sale sola con `npx vite build` (vite.config.js).
export default defineConfig({
  plugins: [tailwindcss()],
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsDir: 'para/a',
    // las fuentes, siempre en su archivo: se piden una vez y no estorban al texto
    assetsInlineLimit: 0,
    rollupOptions: { input: 'para/index.html' },
  },
  ...(process.env.SOMA_APARTE ? { cacheDir: '/tmp/soma-aparte-vite' } : {}),
})
