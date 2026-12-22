import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Las páginas que abre el cliente con un enlace, aparte de la app: pesan una décima parte y abren en
// un momento con datos del celular. Son la del dueño (para), su propuesta y su recibo; lo que
// comparten queda en dist/para/a. No se corre a mano, sale solo con `npx vite build` (vite.config.js).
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
    rollupOptions: { input: { para: 'para/index.html', propuesta: 'propuesta/index.html', recibo: 'recibo/index.html' } },
  },
  ...(process.env.SOMA_APARTE ? { cacheDir: '/tmp/soma-aparte-vite' } : {}),
})
