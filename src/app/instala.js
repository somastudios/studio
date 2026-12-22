import { PUBLICO } from '../config.js'
import { aviso } from './capas.js'
import { sesion } from './sesion.js'
import { todoLo3D } from '../demos/escenas/set.js'

// Que Soma abra aunque no haya señal y se pueda instalar como app: los datos para el teléfono y la
// copia que se queda guardada (public/sw.js). Solo aplica en el sitio publicado; en una vista previa,
// o abierta con doble clic, no hace nada.

const publicado = () => {
  try {
    if (localStorage.getItem('soma.sw') === '1') return true // para probarlo en esta máquina
  } catch {}
  const p = new URL(PUBLICO)
  return location.host === p.host && location.pathname.startsWith(p.pathname)
}
const pon = (etq, attrs) => document.head.appendChild(Object.assign(document.createElement(etq), attrs))

let nueva = false
/** Avisa que hay versión nueva solo dentro del CRM: nunca encima de una visita con un cliente. */
const avisa = () => {
  if (!nueva || document.body.dataset.modo !== 'app' || !location.hash.startsWith('#/crm')) return
  nueva = false
  aviso('Hay una versión nueva de Soma.', { ms: 12000, boton: { texto: 'Actualizar', hace: () => location.reload() } })
}

/** La barra del teléfono toma el color de lo que hay en pantalla: papel en el CRM, tinta en la visita. */
function pintaBarra() {
  const meta = document.querySelector('meta[name="theme-color"]')
  const app = document.getElementById('app')
  if (!meta || !app) return
  const pone = () => {
    const c = document.body.dataset.modo === 'app' && app.dataset.theme !== 'ink' ? '#efece4' : '#050506'
    if (meta.content !== c) meta.content = c
  }
  new MutationObserver(pone).observe(document.body, { attributes: true, attributeFilter: ['data-modo'] })
  new MutationObserver(pone).observe(app, { attributes: true, attributeFilter: ['data-theme'] })
  pone()
}

/** Las demos en 3D del equipo se bajan de una vez, para que abran en un local sin señal. */
async function baja3D() {
  if (!sesion.dentro || !navigator.serviceWorker.controller || navigator.connection?.saveData) return
  for (const u of todoLo3D()) await fetch(u, { priority: 'low' }).catch(() => {})
}

export function preparaInstalacion() {
  pintaBarra()
  if (!publicado()) return
  pon('link', { rel: 'manifest', href: './app/manifest.webmanifest' })
  pon('link', { rel: 'apple-touch-icon', href: './app/icono-180.png' })
  pon('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
  pon('meta', { name: 'apple-mobile-web-app-title', content: 'Soma' })
  if (!navigator.serviceWorker) return
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.soma !== 'nueva') return
    nueva = true
    avisa()
  })
  addEventListener('hashchange', () => setTimeout(avisa, 700))
  // si el aviso llegó antes de que el CRM terminara de abrir, sale en cuanto abre
  new MutationObserver(() => setTimeout(avisa, 700)).observe(document.body, { attributes: true, attributeFilter: ['data-modo'] })
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => setTimeout(baja3D, 9000))
    .catch(() => {})
}
