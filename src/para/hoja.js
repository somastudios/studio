import gsap from 'gsap'
import { createDot } from '../core/dot.js'
import { ringBtn } from '../icons/icons.js'
import { copiar, esc } from '../app/util.js'
import { PARA as T } from '../content/para.js'
import { montaEscenario } from './escenario.js'

// La hoja: el motor de las páginas que el dueño abre con un enlace, la de después de la visita
// (src/para/main.js) y su propuesta (src/propuesta/main.js). Arriba, o a un lado, está el escenario;
// abajo, el texto, un paso a la vez. Al deslizar, el escenario va detrás del texto.
//
// Cada paso dice en `data-escena` a dónde va el escenario; si no trae, usa su propio nombre.
// Nunca suena y no guarda nada.

export const raiz = document.getElementById('para')
export const dot = createDot(document.getElementById('dot'))
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export const $ = (s) => raiz.querySelector(s)
// abrir otro enlace en la misma pestaña solo cambia lo que va después del #
addEventListener('hashchange', () => location.reload())

export const paso = (id, dentro, escena = id) => `<section class="pa-paso" data-paso="${id}" data-escena="${escena}">${dentro}</section>`
export const titulo = (t, n = 2) => `<h${n} class="pa-t">${esc(t)}</h${n}>`
export const parrafo = (t) => `<p class="pa-p">${esc(t)}</p>`
/** Para que un renglón no se parta entre «jueves» y «24». */
export const junto = (t) => t.replace(/ /g, '\u00a0')

function armazon(pasos) {
  raiz.innerHTML = `
    <div class="pa-escena" aria-hidden="true">
      <div class="pa-calle"><div class="tv cine s0-intro cl-escena"></div></div>
      <div class="pa-dentro"><div class="vk-local"></div></div>
      <div class="cl-velo"></div>
      <i class="cl-ancla"></i><i class="pa-nudo"></i>
    </div>
    <main class="pa-texto" tabindex="0">${pasos}</main>
    <p class="pa-marca"><i class="pa-aro"><b></b></i>Soma</p>
    ${ringBtn(' ', { dir: 'down', cls: 'pa-sigue' })}`
  // el punto se mete en este botón cuando hay algo que soltar
  $('.pa-sigue .rbtn-ring').insertAdjacentHTML('beforeend', '<i class="pa-punto"></i>')
}

/**
 * Pone la página: `pasos` es su texto (de `paso`), `sigue` dice qué trae el botón en cada uno y
 * `escena`, lo que necesita el escenario. `toca(escena, sigue)` contesta a un toque en el dibujo y
 * `minimo` es lo menos que el dibujo ocupa del alto en vertical.
 * Devuelve { escena, secciones, acomoda }.
 */
export async function pon({ pasos, sigue: letras, escena: datos, toca, minimo = 0.4 }) {
  armazon(pasos)
  const texto = $('.pa-texto')
  const boton = $('.pa-sigue')
  const escena = montaEscenario(raiz, { dot, marca: $('.pa-aro b'), punto: $('.pa-punto'), reduced, ...datos })

  // ── Dónde acaba el dibujo y empieza el texto ──
  const secciones = [...raiz.querySelectorAll('.pa-paso')]
  let suelo = 0
  function acomoda() {
    const vertical = innerWidth < innerHeight
    // el texto más largo manda: el dibujo se queda con lo demás, entre `minimo` y poco más de la mitad
    raiz.style.setProperty('--suelo', '0px')
    const alto = Math.max(...secciones.map((s) => s.lastElementChild.getBoundingClientRect().bottom - s.firstElementChild.getBoundingClientRect().top))
    suelo = vertical ? Math.round(Math.max(innerHeight * minimo, Math.min(innerHeight * 0.54, innerHeight - alto - 112))) : 0
    raiz.style.setProperty('--suelo', `${suelo}px`)
    escena.encuadra(suelo, $('.pa-marca').getBoundingClientRect().bottom + 4)
  }
  // con cuál va: el que ya pasó de la mitad
  const cual = () => {
    const y = texto.scrollTop + (innerHeight - suelo) * 0.45
    return secciones.findLast((s) => s.offsetTop - suelo <= y) || secciones[0]
  }
  let destino = null // a dónde va por un toque: la escena se adelanta y no espera a que llegue el texto
  let pendiente = 0
  let en = null
  function muestra(s) {
    const id = s.dataset.paso
    if (id === en) return
    en = id
    raiz.dataset.paso = id
    escena.ve(s.dataset.escena)
    const otro = secciones[secciones.indexOf(s) + 1]
    boton.classList.toggle('no', !otro)
    raiz.classList.toggle('pa-final', !otro)
    boton.disabled = !otro
    if (otro) boton.querySelector('.rbtn-label').textContent = letras[id] || letras.sigue
  }
  function mira() {
    pendiente = 0
    const s = cual()
    if (destino && s !== destino) return
    destino = null
    muestra(s)
    // si el punto está junto a algo del texto, se mueve con él
    if (s.contains(dot.anchor)) dot.snap()
  }
  function sigue() {
    const s = secciones[secciones.indexOf(destino || cual()) + 1]
    if (!s) return
    destino = s
    muestra(s)
    texto.scrollTo({ top: s.offsetTop - suelo, behavior: reduced ? 'auto' : 'smooth' })
  }
  // si agarra el texto con el dedo o la rueda, manda el texto
  for (const e of ['touchstart', 'wheel', 'keydown']) texto.addEventListener(e, () => (destino = null), { passive: true })
  texto.addEventListener('scroll', () => (pendiente ||= requestAnimationFrame(mira)), { passive: true })
  boton.addEventListener('click', sigue)
  texto.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return
    if (innerWidth < innerHeight ? e.clientY > suelo : e.clientX < innerWidth * 0.46) return
    if (toca) toca(escena, sigue)
    else escena.toca()
  })

  let espera = 0
  addEventListener('resize', () => {
    clearTimeout(espera)
    espera = setTimeout(() => {
      const s = cual()
      acomoda()
      texto.scrollTo({ top: s.offsetTop - suelo, behavior: 'auto' })
    }, 60)
  })

  await document.fonts?.load?.('800 20px Archivo').catch(() => {})
  acomoda()
  texto.focus({ preventScroll: true })
  mira()
  if (!reduced) gsap.fromTo([...secciones[0].children], { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.09, delay: 0.25 })
  raiz.classList.add('ya')
  return { escena, secciones, acomoda }
}

/** La muestra de un sistema, encima de la página. La app entera se baja hasta que la pide. */
export function prueba(sol, { negocio, giro }, desde) {
  const capa = document.createElement('div')
  capa.className = 'pa-demo'
  capa.dataset.theme = 'ink'
  capa.setAttribute('role', 'dialog')
  capa.setAttribute('aria-modal', 'true')
  capa.setAttribute('aria-label', sol.nombre)
  const q = new URLSearchParams({ n: giro, b: negocio })
  capa.innerHTML = `
    <div class="pa-demo-cab"><button type="button" class="vd-v pa-btn" data-cierra>${T.resuelto.volver}</button><span>${esc(sol.nombre)}</span></div>
    <div class="pa-demo-zona"><p><i class="pa-espera"></i>${T.resuelto.abriendo}</p><iframe title="${esc(sol.nombre)}" src="../#/demo/${sol.demo.modulo}/${sol.demo.vista}?${esc(q)}"></iframe></div>`
  document.body.append(capa)
  document.body.classList.add('pa-tapado') // la animación de atrás descansa
  capa.querySelector('iframe').addEventListener('load', () => capa.classList.add('lista'))
  const boton = capa.querySelector('[data-cierra]')
  boton.focus()
  history.pushState({ demo: true }, '') // el botón de atrás del teléfono cierra la muestra, no la página
  const cierra = () => {
    removeEventListener('popstate', cierra)
    removeEventListener('keydown', tecla)
    document.body.classList.remove('pa-tapado')
    capa.remove()
    desde?.focus({ preventScroll: true })
  }
  const vuelve = () => {
    cierra()
    if (history.state?.demo) history.back()
  }
  const tecla = (e) => e.key === 'Escape' && vuelve()
  addEventListener('popstate', cierra)
  addEventListener('keydown', tecla)
  boton.addEventListener('click', vuelve)
}

/** El teléfono pregunta a quién mandárselo; donde no se puede, se copia. */
export async function comparte(b, titulo) {
  const url = location.href
  if (navigator.share) return navigator.share({ title: titulo, url }).catch(() => {})
  if (await copiar(url)) {
    const antes = b.textContent
    b.textContent = T.cita.copiado
    setTimeout(() => (b.textContent = antes), 2200)
  }
}
