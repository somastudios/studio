// Al decir «Me pasa», esa queja se imprime: sale en papel amarillo encima de donde se lee, a jalones, se corta y cae hacia
// el ticket que viene más abajo. El papel y las letras son los mismos del ticket (renglones.js), y ese mismo papelito
// encabeza el resultado del diagnóstico (resultado.js).
import { AMARILLO, traeLetras } from './cinetica.js'
import { CALMA } from './movimiento.js'
import { acomoda, pinta } from './renglones.js'

/** Un papelito ya cortado con `t`, en letras que llenan su ancho (`an`, en pixeles) y de ese `color`. `letra` es lo que trae traeLetras. */
export function papelito(t, an, letra, clase = 'renglon', color) {
  const d = Math.min(3, devicePixelRatio || 1), { filas, largo } = acomoda([{ t, c: color, tope: 0.3 }], letra, { arriba: 0.055, abajo: -0.015 }), al = largo * an, diente = an * 0.018
  const c = Object.assign(document.createElement('canvas'), { className: clase, width: Math.round(an * d), height: Math.round((al + diente) * d) }), x = c.getContext('2d')
  c.setAttribute('aria-hidden', 'true')
  Object.assign(c.style, { width: `${an}px`, height: `${al + diente}px` })
  x.scale(d, d)
  const g = x.createLinearGradient(0, 0, 0, al)
  g.addColorStop(0, '#ffd257')
  g.addColorStop(0.3, AMARILLO)
  g.addColorStop(1, '#fbbf20')
  x.fillStyle = g
  x.beginPath()
  x.moveTo(0, 0)
  x.lineTo(an, 0)
  x.lineTo(an, al)
  const n = 26
  for (let i = n; i > 0; i--) x.lineTo(((i - 0.5) / n) * an, al + diente), x.lineTo(((i - 1) / n) * an, al)
  x.closePath()
  x.fill()
  pinta(x, filas, 0, 0, an, 2)
  return { c, al }
}

/** Sale a jalones, como de cualquier impresora. */
export function aJalones(c, mas = {}) {
  const saltos = 5
  return c.animate(Array.from({ length: saltos + 1 }, (_, i) => ({ clipPath: `inset(-6% -6% ${100 - (i / saltos) * 106}% -6%)`, easing: 'cubic-bezier(.2,.9,.3,1)' })), { duration: 430, fill: 'both', ...mas })
}

/** `t`: lo que se imprime; `sobre`: el texto que tapa. */
export async function imprime(t, sobre, base) {
  if (CALMA) return
  const t0 = performance.now(), letra = await traeLetras(base), r = sobre.getBoundingClientRect()
  if (performance.now() - t0 > 900 || r.bottom < 0 || r.top > innerHeight) return // con mala señal las letras llegan tarde y ya se está viendo otra cosa
  const { c, al } = papelito(t, Math.min(innerWidth * 0.9, Math.max(r.width, innerWidth > innerHeight ? 380 : 260) + 34), letra)
  Object.assign(c.style, { left: `${(r.left - 17).toFixed(1)}px`, top: `${(r.top + r.height / 2 - al / 2).toFixed(1)}px` })
  document.body.append(c)
  await aJalones(c).finished.catch(() => {})
  // se corta, brinca tantito y cae
  const baja = innerHeight - r.top + al
  await c.animate(
    [
      { transform: 'none', easing: 'cubic-bezier(.3,0,.4,1)' },
      { transform: 'none', offset: 0.36, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: 'translate3d(0,-16px,0) rotate(-1.6deg)', offset: 0.5, easing: 'cubic-bezier(.5,0,.9,.55)' },
      { transform: `translate3d(${(innerWidth * 0.07).toFixed(0)}px,${baja.toFixed(0)}px,0) rotate(13deg)` },
    ],
    { duration: 1050, fill: 'forwards' },
  ).finished.catch(() => {})
  c.remove()
}
