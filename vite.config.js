import { build, defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// El build produce un único dist/index.html (JS, CSS y fuentes incrustados)
// para poder abrir la presentación con doble clic, sin servidor ni internet.
// Una entrega aparte (`scripts/entrega.mjs --aparte`) corre desde otra carpeta y lee node_modules
// por un enlace: necesita permiso para salir de su carpeta y su propia caché.
const aparte = process.env.SOMA_APARTE

// Las páginas que abre el cliente (para, propuesta y recibo) y la web de Soma se compilan aparte, cada vez
// que se compila la app.
const lasDemas = {
  name: 'las-demas-paginas',
  apply: 'build',
  async closeBundle() {
    for (const configFile of ['vite.para.config.js', 'vite.web.config.js']) await build({ configFile, logLevel: 'warn' })
  },
}

export default defineConfig({
  plugins: [tailwindcss(), viteSingleFile(), lasDemas],
  server: { port: 5173, strictPort: true, ...(aparte ? { fs: { strict: false } } : {}) },
  ...(aparte ? { cacheDir: '/tmp/soma-aparte-vite' } : {}),
})
