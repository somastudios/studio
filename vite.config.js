import { build, defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// El build produce un único dist/index.html (JS, CSS y fuentes incrustados)
// para poder abrir la presentación con doble clic, sin servidor ni internet.
// Una entrega aparte (`scripts/entrega.mjs --aparte`) corre desde otra carpeta y lee node_modules
// por un enlace: necesita permiso para salir de su carpeta y su propia caché.
const aparte = process.env.SOMA_APARTE

// La página del dueño se compila aparte, en dist/para, cada vez que se compila la app.
const paginaDelDueno = { name: 'pagina-del-dueno', apply: 'build', closeBundle: () => build({ configFile: 'vite.para.config.js', logLevel: 'warn' }) }

export default defineConfig({
  plugins: [tailwindcss(), viteSingleFile(), paginaDelDueno],
  server: { port: 5173, strictPort: true, ...(aparte ? { fs: { strict: false } } : {}) },
  ...(aparte ? { cacheDir: '/tmp/soma-aparte-vite' } : {}),
})
