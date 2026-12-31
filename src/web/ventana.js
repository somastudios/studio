// Lo que se abre encima de la página: un sistema funcionando, la pared con todos y el aviso de privacidad.
import { viste } from './boton.js'
import './ventana.css'
import { CONTACTO, MENSAJE, pon, T as TX, wa } from './textos.js'
import { cuenta, FUERA } from './servidor.js'

// un piso arriba de la página está Studio, con sus demos; una copia fuera de su dirección las busca en la de siempre
const STUDIO = FUERA ? 'https://somastudios.github.io/studio/' : '../'
/** La dirección de la demo de un sistema, con el giro y el nombre de quien visita. */
export const demo = ({ ruta, giro = 'general', negocio }) => `${STUDIO}#/demo/${ruta}?${new URLSearchParams({ n: giro, ...(negocio ? { b: negocio } : {}) })}`
let caja, regreso

export function ventana(clase, titulo, dentro) {
  if (!caja) {
    caja = document.createElement('dialog')
    document.body.append(caja)
    caja.addEventListener('click', (e) => (e.target === caja || e.target.closest('[data-cierra]')) && cierra())
    caja.addEventListener('cancel', (e) => (e.preventDefault(), cierra()))
  }
  regreso = document.activeElement
  caja.className = `ventana ${clase}`
  caja.setAttribute('aria-label', titulo)
  caja.innerHTML = `<div class="hoja">${dentro}</div>`
  document.documentElement.classList.add('con-ventana')
  caja.showModal()
  caja.classList.add('va')
  return caja
}
function cierra() {
  caja.classList.remove('va')
  caja.classList.add('sale')
  setTimeout(() => {
    caja.close()
    caja.innerHTML = ''
    document.documentElement.classList.remove('con-ventana')
    regreso?.focus?.({ preventScroll: true })
  }, 260)
}
export const barra = (t, mas = '') => `<header><h2>${t}</h2>${mas}<button type="button" class="cerrar" data-cierra aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>`
export const seguro = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Un sistema del catálogo de Studio, funcionando, con el giro y el nombre de quien visita. */
export function abreSistema({ ruta, giro = 'general', titulo, negocio }) {
  cuenta('demo')
  const va = demo({ ruta, giro, negocio })
  if (FUERA) return void ventana('ventana--texto', titulo, barra(seguro(titulo)) + `<div class="lee"><p>Esta es una copia de la página, para verla antes de publicarla. Los sistemas se prueban en la de siempre.</p><p><a class="boton" href="${seguro(va)}" target="_blank" rel="noopener"><i class="aro"></i><span>Abrir «${seguro(titulo)}»</span></a></p></div>`).querySelectorAll('.lee .boton').forEach((a) => viste(a))
  const m = negocio ? pon(MENSAJE.negocio, { negocio }) : pon(MENSAJE.sistema, { sistema: titulo })
  const v = ventana('ventana--sistema', titulo, `${barra(seguro(titulo), `<a class="boton" href="${wa(m)}" target="_blank" rel="noopener"><i class="aro"></i><span class="largo">Quiero algo así</span><span class="corto">Lo quiero</span></a>`)}<div class="marco"><i class="aro espera"></i><iframe title="${seguro(titulo)}" src="${seguro(va)}"></iframe></div>`)
  viste(v.querySelector('header .boton'))
  const f = v.querySelector('iframe')
  f.addEventListener('load', () => {
    setTimeout(() => v.classList.add('ya'), 350)
    // Escape también cierra cuando ya le picaron a la demo
    f.contentWindow.addEventListener('keydown', (e) => e.key === 'Escape' && !e.defaultPrevented && cierra())
  })
}

/** La pared: todos los sistemas prendidos al mismo tiempo, como teles en una tienda. */
export async function abrePared() {
  const P = await fetch(new URL('pantallas.json', document.baseURI)).then((r) => r.json()).catch(() => null)
  if (!P) return
  const atlas = new URL(matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700 ? 'pantallas-c.webp' : 'pantallas.webp', document.baseURI)
  const v = ventana('ventana--pared', 'Todos los sistemas', `${barra(`${P.length} sistemas`)}<ul class="pared" style="--atlas:url('${atlas}')">${P.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${seguro(s.t)}"><i style="background-position:${((i % 16) / 15) * 100}% ${(Math.floor(i / 16) / 3) * 100}%"></i><span>${seguro(s.t)}</span></button></li>`).join('')}</ul>`)
  v.querySelector('.pared').addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (b) caja.close(), abreSistema({ ruta: P[+b.dataset.i].ruta, titulo: P[+b.dataset.i].t })
  })
}

export function abrePrivacidad() {
  import('./privacidad.js').then((m) => ventana('ventana--texto', TX['pie.privacidad'], barra(TX['pie.privacidad']) + `<div class="lee">${m.aviso(CONTACTO)}</div>`))
}
