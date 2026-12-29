import { defineConfig } from 'vite'
import { DE_CERCA, MURO, TRABAJOS } from './src/web/textos.js'

// La web de Soma (web/index.html), aparte de la app: sale en dist/web/. Lo pesado (nubes, pantallas y
// videos) vive en public/web/ y lo copia la app. No se corre a mano, sale solo con `npx vite build`.

// Quien no corre el programa (un buscador, o alguien sin señal a medias) también lee qué hace Soma: las
// partes que arma la página al abrir van ya escritas en el archivo, y la página las cambia por las vivas.
const limpio = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const yaEscrito = {
  name: 'ya-escrito',
  transformIndexHtml: (h) =>
    h
      .replace('<div class="fijo" id="cerca"></div>', `<div class="fijo" id="cerca">${DE_CERCA.map((s) => `<article><h2>${limpio(s.queja)}</h2><p>${limpio(s.d)}</p></article>`).join('')}</div>`)
      .replace('<div class="fijo" id="obras"></div>', `<div class="fijo" id="obras">${TRABAJOS.map((o) => `<article><h2>${limpio(o.t)}</h2><p>${limpio(`${o.q}. ${o.d}`)}</p><a href="${o.url}">${limpio(o.t)}</a></article>`).join('')}</div>`)
      .replace('<div class="giros oculto"></div>', `<div class="giros oculto">${MURO.flat().map(([, t]) => `<span>${limpio(t)}</span>`).join(', ')}</div>`),
}

export default defineConfig({
  plugins: [yaEscrito],
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsDir: 'web/a',
    assetsInlineLimit: 0,
    rollupOptions: { input: { web: 'web/index.html' } },
  },
  ...(process.env.SOMA_APARTE ? { cacheDir: '/tmp/soma-aparte-vite' } : {}),
})
