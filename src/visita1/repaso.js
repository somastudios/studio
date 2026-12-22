import { $ } from '../core/fx.js'
import { sonido } from '../core/sonido.js'
import { linea } from './base.js'
import { montaLocal } from './local.js'

// El repaso: de un lado lo que contó, un renglón por cosa, y del otro su local completo, vivo.
// Cada renglón, al entrar, prende su cuarto y amarra su hilo: así se ve que cada cosa que dijo
// tiene un lugar. Al final el punto va a soltar los de `suelta`, uno por uno, y vuelve a su sitio.
//
// La usan «Esto entendimos» (suelta uno: por ahí empezamos) y «Lo que nos contó», en la segunda
// visita (suelta todos los que su sistema resuelve).

const ENTRE = 0.66 // de un nudo al siguiente; con muchos se apura para no pasar de…
const TODOS = 3.6
const VUELA = 0.64 // qué parte de ese tiempo va en el aire

/**
 * Monta el repaso en una lámina que ya trae `.vk-local` y sus renglones con `data-h="<problema>"`.
 * `cosas` es [{ id, r: 'si' | 'aveces' }] en el orden en que se leen, y `suelta`, los ids que el
 * punto desata. `ancla()` es el lugar del punto. Al soltar uno, su renglón queda con `data-suelto`.
 * Devuelve { tl, local, anchor, resize, leave } para la lámina.
 */
export function montaRepaso(el, { nicho, negocio, cosas, suelta = [], ancla, dot, deck, dir = 1, reduced = false }) {
  const fila = (id) => $(el, `[data-h="${CSS.escape(id)}"]`)
  const ids = cosas.map((x) => x.id)
  const ya = reduced || dir < 0 // al regresar no se vuelve a contar
  const local = montaLocal($(el, '.vk-local'), {
    giro: nicho.id,
    negocio,
    solo: ids.length ? ids : null,
    respuestas: ya ? Object.fromEntries(cosas.map((x) => [x.id, x.r])) : {},
    resueltas: true,
    principal: suelta[0],
    reduced,
  })
  if (import.meta.env.DEV) window.__local = local
  const zona = $(el, '.vk-zona')
  /** En vertical el local va arriba del texto: hay que decirle a qué altura empieza. */
  const mide = () => local.piso(zona.getBoundingClientRect().top - el.getBoundingClientRect().top)
  mide()
  local.general({ seco: true })
  const desata = suelta.filter((id) => local.tiene(id))
  const marca = (id) => fila(id)?.setAttribute('data-suelto', '')

  const tl = linea()
  // si avanzan a la mitad, el punto ya es de la lámina que sigue: lo que falte no lo jala
  let mia = null
  tl.call(() => (mia = deck.index), null, 0.01)
  const aqui = (f) => () => void (deck.index === mia && f())
  tl.fromTo($(el, '.vk-local'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 }, 0.1)
  const cada = ya ? 0.05 : Math.min(0.38, 2.1 / Math.max(1, cosas.length))
  let t = ya ? 0.2 : 0.55
  for (const x of cosas) {
    tl.fromTo(fila(x.id), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out' }, t)
    if (!ya) {
      tl.call(() => local.contesta(x.id, x.r), null, t + 0.08)
      sonido.al(tl, t + 0.24, x.r === 'aveces' ? 'flojo' : 'hilo', { vol: 0.4 })
    }
    t += cada
  }
  if (ya) {
    desata.forEach((id) => local.suelta(id, { seco: true }))
    suelta.forEach(marca)
  } else {
    t += 0.5
    // lo que él contó con sus palabras no tiene escena: su solución llega sola
    for (const id of suelta) if (!desata.includes(id)) tl.call(aqui(() => (dot.pulse(1.4), marca(id))), null, t)
    const entre = Math.min(ENTRE, TODOS / Math.max(1, desata.length))
    const vuela = entre * VUELA
    for (const id of desata) {
      tl.call(aqui(() => dot.to(local.sitio(id, { lejos: true }), { duration: vuela, ease: 'power3.in' })), null, t)
      tl.call(() => (local.suelta(id), marca(id)), null, t + vuela)
      tl.call(aqui(() => dot.pulse(1.6)), null, t + vuela)
      sonido.al(tl, t + vuela, 'golpe', { vol: 0.6 })
      sonido.al(tl, t + vuela + 0.04, 'suelta', { vol: 0.7 })
      t += entre
    }
    if (desata.length) tl.call(aqui(() => dot.to(ancla(), { duration: 0.75, ease: 'expo.inOut' })), null, t - entre + vuela + 0.3)
  }

  // al pasar por un renglón se enciende su hilo; al salir de la lista, todos
  for (const e of ['pointerover', 'focusin']) zona.addEventListener(e, (ev) => local.senala(ev.target.closest('[data-h]')?.dataset.h))
  zona.addEventListener('pointerleave', () => local.senala(null))

  return {
    tl,
    local,
    anchor: ancla,
    resize() {
      mide()
      local.encuadra()
      dot.snap(ancla())
    },
    leave: () => tl.kill(), // si se va a la mitad, el punto ya no es de esta lámina
  }
}
